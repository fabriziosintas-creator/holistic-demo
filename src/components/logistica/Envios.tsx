"use client";

import { useEffect, useRef, useState } from "react";
import {
  DEPOSITO_CENTRAL, DESTINOS, PARADAS, PEDIDOS_HOY, cotizar, esAmba, kmRecorrido, ordenarRuta, precioLista, skuNombre, totalPedido,
  type Pedido,
} from "@/lib/data/logistica";
import { HOY, fechaCorta, fmt, horaAhora, money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Bloque } from "./Bloque";
import { BanderaEnvio } from "./MapaEnvios";
import s from "./logistica.module.css";

const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const aMin = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3, 5);
const CORTE = 13 * 60;

/* =========================================================================
   Envío en el día en AMBA
   ========================================================================= */

type DestinoDia = "CABA" | "GBA" | "Regional" | "Resto";

export function EnvioEnElDia() {
  const [min, setMin] = useState(11 * 60 + 30);
  const [dest, setDest] = useState<DestinoDia>("CABA");
  const antes = min < CORTE;

  const promesa =
    dest === "CABA" || dest === "GBA"
      ? antes
        ? { t: "Llega hoy", d: `Sale ${hhmm(Math.max(min + 60, 14 * 60))} con mensajería propia y llega entre las 16 y las 20 h.`, tono: "var(--verde)" }
        : { t: "Llega mañana", d: "Entró después de las 13 h: sale mañana a las 9 h y llega antes de las 14 h.", tono: "var(--warn)" }
      : dest === "Regional"
        ? { t: "Llega en 24 h", d: `Sale del mini depósito de Córdoba, Rosario o Mendoza ${antes ? "hoy" : "mañana temprano"}.`, tono: "var(--celeste)" }
        : { t: "24 a 72 h", d: `Sale ${antes ? "hoy" : "mañana"} con el correo más conveniente para ese destino.`, tono: "var(--violeta)" };

  const amba = PEDIDOS_HOY.filter((p) => esAmba(p.region) && p.correo !== "Retiro en local");
  const enElDia = amba.filter((p) => aMin(p.hora) < CORTE);
  const manana = amba.filter((p) => aMin(p.hora) >= CORTE);
  const pos = (m: number) => `${((m - 8 * 60) / (12 * 60)) * 100}%`;

  return (
    <Bloque idea="Envío en el día en AMBA" titulo="Envío en el día en AMBA" sub="Pedidos antes de las 13 h llegan el mismo día en AMBA. El resto del país, en 24 h desde el depósito más cercano.">
      <div className="grid g2" style={{ alignItems: "start" }}>
        <div>
          <label htmlFor="dia-hora">Hora del pedido: <b style={{ color: "var(--fg)" }}>{hhmm(min)}</b></label>
          <input id="dia-hora" type="range" min={8 * 60} max={20 * 60} step={5} value={min} onChange={(e) => setMin(+e.target.value)} />
          <div className="chips mt" role="group" aria-label="Destino">
            {(["CABA", "GBA", "Regional", "Resto"] as DestinoDia[]).map((d) => (
              <button key={d} type="button" className={`chip ${dest === d ? "on" : ""}`} onClick={() => setDest(d)}>
                {d === "Regional" ? "Interior con depósito" : d === "Resto" ? "Resto del país" : d}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className={s.promesa} style={{ color: promesa.tono }}>{promesa.t}</div>
          <p className="small muted" style={{ margin: "4px 0 0" }}>{promesa.d}</p>
        </div>
      </div>

      <div className={s.dia} aria-hidden>
        <div className={s.diaTrack}>
          <span style={{ width: pos(CORTE), background: "var(--verde-line)" }} />
          <span style={{ flex: 1, background: "var(--panel-3)" }} />
        </div>
        <div className={s.diaCorte} style={{ left: pos(CORTE) }}><em>Corte 13 h</em></div>
        {amba.map((p) => (
          <span key={p.id} title={`${p.id} ${p.hora}`} style={{ position: "absolute", top: 20, left: pos(aMin(p.hora)), width: 6, height: 6, marginLeft: -3, borderRadius: 3, background: aMin(p.hora) < CORTE ? "var(--verde)" : "var(--warn)" }} />
        ))}
        <span className={s.diaPin} style={{ left: pos(min), background: promesa.tono }} />
        {[8, 11, 13, 16, 20].map((h) => (
          <span key={h} className={s.diaLab} style={{ left: pos(h * 60) }}>{h} h</span>
        ))}
      </div>

      <div className="grid g2">
        <div className="alert ok">
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{enElDia.length} pedidos de AMBA salen hoy</b>
            <span>{enElDia.map((p) => `${p.id} (${p.destino})`).join(", ")}</span>
          </div>
        </div>
        <div className="alert">
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{manana.length} {manana.length === 1 ? "sale" : "salen"} mañana a las 9 h</b>
            <span>{manana.map((p) => `${p.id} (${p.destino}, ${p.hora})`).join(", ") || "Ninguno"}</span>
          </div>
        </div>
      </div>
    </Bloque>
  );
}

/* =========================================================================
   Integración con varios correos (cotizador)
   ========================================================================= */

export function Cotizador() {
  const { toast, addAudit } = useStore();
  const [destId, setDestId] = useState("cordoba");
  const [kg, setKg] = useState(3);
  const [criterio, setCriterio] = useState<"barato" | "rapido">("barato");
  const dest = DESTINOS.find((d) => d.id === destId)!;
  const cot = cotizar(dest, kg);
  const orden = [...cot].sort((a, b) => (criterio === "barato" ? a.precio - b.precio || a.horas - b.horas : a.horas - b.horas || a.precio - b.precio));
  const mejor = orden[0];

  const generar = () => {
    addAudit("Etiqueta de envío", `${mejor.correo} a ${dest.nombre}, ${kg} kg, ${money(mejor.precio)} (monto de ejemplo)`);
    toast(`Etiqueta de ${mejor.correo} generada para ${dest.nombre}: ${money(mejor.precio)}, ${mejor.plazo}`);
  };

  return (
    <Bloque idea="Integración con varios correos" titulo="Cotizador con varios correos" sub="Andreani, OCA, Correo Argentino y mensajería propia en una sola pantalla. El sistema elige el más barato o el más rápido para cada destino.">
      <div className="grid g2">
        <div>
          <label htmlFor="cot-dest">Destino</label>
          <select id="cot-dest" value={destId} onChange={(e) => setDestId(e.target.value)}>
            {DESTINOS.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="cot-kg">Peso del paquete: <b style={{ color: "var(--fg)" }}>{kg} kg</b></label>
          <input id="cot-kg" type="range" min={1} max={20} value={kg} onChange={(e) => setKg(+e.target.value)} />
        </div>
      </div>
      <div className="chips mt" role="group" aria-label="Criterio">
        <button type="button" className={`chip ${criterio === "barato" ? "on" : ""}`} onClick={() => setCriterio("barato")}>Elegir el más barato</button>
        <button type="button" className={`chip ${criterio === "rapido" ? "on" : ""}`} onClick={() => setCriterio("rapido")}>Elegir el más rápido</button>
      </div>
      <div className="tablewrap mt">
        <table>
          <thead><tr><th>Correo</th><th>Precio</th><th>Plazo</th><th /></tr></thead>
          <tbody>
            {orden.map((c) => (
              <tr key={c.correo} className={c === mejor ? "sel" : ""}>
                <td><b>{c.correo}</b></td>
                <td className="mono">{money(c.precio)}</td>
                <td>{c.plazo}</td>
                <td>{c === mejor && <span className="pill ok">Elegido</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row between mt">
        <span className="tiny muted">
          {dest.deposito ? `Sale del mini depósito de ${dest.deposito}. ` : ""}Montos y plazos de ejemplo.
        </span>
        <button type="button" className="btn green sm" onClick={generar}>Generar etiqueta con {mejor.correo}</button>
      </div>
    </Bloque>
  );
}

/* =========================================================================
   Ruteo inteligente
   ========================================================================= */

const COLOR_FRANJA: Record<string, string> = { "10 a 13 h": "#217fae", "14 a 18 h": "#7356d0" };

export function Ruteo() {
  const { toast } = useStore();
  const [ordenada, setOrdenada] = useState(false);
  const optima = ordenarRuta(PARADAS);
  const orden = ordenada ? optima : PARADAS;
  const kmOrig = kmRecorrido(PARADAS);
  const kmOpt = kmRecorrido(optima);
  const km = ordenada ? kmOpt : kmOrig;

  // Mapa: escala uniforme para que las distancias se vean reales
  const todos = [DEPOSITO_CENTRAL, ...PARADAS];
  const pad = 1.5;
  const x0 = Math.min(...todos.map((p) => p.x)) - pad;
  const x1 = Math.max(...todos.map((p) => p.x)) + pad + 4; // lugar para los nombres de barrio
  const y0 = Math.min(...todos.map((p) => p.y)) - pad;
  const y1 = Math.max(...todos.map((p) => p.y)) + pad;
  const k = 300 / (y1 - y0);
  const W = (x1 - x0) * k;
  const px = (x: number) => (x - x0) * k;
  const py = (y: number) => (y1 - y) * k;
  const camino = [DEPOSITO_CENTRAL, ...orden, DEPOSITO_CENTRAL].map((p) => `${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`).join(" ");

  return (
    <Bloque
      idea="Ruteo inteligente"
      titulo="Ruteo de las entregas propias"
      sub="Las paradas del día se ordenan solas por franja horaria y por cercanía, para hacer menos kilómetros."
      accion={
        <button type="button" className={`btn ${ordenada ? "ghost" : "green"} sm`} onClick={() => setOrdenada((v) => !v)}>
          {ordenada ? "Ver orden de carga" : "Ordenar ruta"}
        </button>
      }
    >
      <div className="grid g2" style={{ alignItems: "start" }}>
        <svg viewBox={`0 0 ${W.toFixed(0)} 300`} className={s.mapa} role="img" aria-label="Mapa de paradas de reparto" style={{ maxHeight: 340 }}>
          {Array.from({ length: Math.ceil(x1 - x0) }, (_, i) => (
            <line key={`v${i}`} x1={px(Math.ceil(x0) + i)} x2={px(Math.ceil(x0) + i)} y1={0} y2={300} stroke="var(--line)" strokeWidth={0.5} />
          ))}
          {Array.from({ length: Math.ceil(y1 - y0) }, (_, i) => (
            <line key={`h${i}`} y1={py(Math.ceil(y0) + i)} y2={py(Math.ceil(y0) + i)} x1={0} x2={W} stroke="var(--line)" strokeWidth={0.5} />
          ))}
          <polyline points={camino} fill="none" stroke={ordenada ? "var(--verde)" : "var(--crit)"} strokeWidth={ordenada ? 3 : 2} strokeDasharray={ordenada ? undefined : "5 4"} strokeLinejoin="round" />
          {/* Ruta ordenada: la línea del medio de la calle avanza, la camioneta ya salió */}
          {ordenada && <polyline points={camino} fill="none" stroke="var(--panel)" strokeWidth={0.9} strokeDasharray="3 2.4" strokeLinejoin="round" className={s.rutaOrden} />}
          <rect x={px(DEPOSITO_CENTRAL.x) - 7} y={py(DEPOSITO_CENTRAL.y) - 7} width={14} height={14} rx={2} fill="var(--fg)" />
          <text x={px(DEPOSITO_CENTRAL.x) + 10} y={py(DEPOSITO_CENTRAL.y) + 4} fontSize={10} fill="var(--fg)">Depósito</text>
          {orden.map((p, i) => (
            <g key={p.id}>
              <circle cx={px(p.x)} cy={py(p.y)} r={9} fill={COLOR_FRANJA[p.franja]} />
              <text x={px(p.x)} y={py(p.y) + 3.5} fontSize={10} fontWeight={700} textAnchor="middle" fill="#fff">{i + 1}</text>
              <text x={px(p.x) + 12} y={py(p.y) + 3.5} fontSize={9.5} fill="var(--muted)">{p.barrio}</text>
            </g>
          ))}
        </svg>
        <div>
          <div className="row" style={{ gap: 18, marginBottom: 10 }}>
            <div>
              <div className="small muted">Recorrido</div>
              <div className="numero" style={{ fontSize: 26, lineHeight: 1.2, color: ordenada ? "var(--verde)" : undefined }}>{fmt(km)} km</div>
            </div>
            <div>
              <div className="small muted">{ordenada ? "Ahorro" : "Si se ordena"}</div>
              <div className="numero" style={{ fontSize: 26, lineHeight: 1.2, color: "var(--verde)" }}>
                −{fmt(kmOrig - kmOpt)} km
              </div>
              <div className="tiny muted">{fmt(((kmOrig - kmOpt) / kmOrig) * 100)}% menos · unas {fmt((kmOrig - kmOpt) / 25, 1)} h de manejo</div>
            </div>
          </div>
          <ol className={s.paradas}>
            {orden.map((p, i) => (
              <li key={p.id}>
                <b style={{ background: COLOR_FRANJA[p.franja] }}>{i + 1}</b>
                <span style={{ minWidth: 0 }}>{p.barrio} <span className="muted">· {p.cliente}</span></span>
                <span className="tiny muted">{p.franja}</span>
              </li>
            ))}
          </ol>
          <div className="legend mt">
            <span><i style={{ background: COLOR_FRANJA["10 a 13 h"] }} />Franja 10 a 13 h</span>
            <span><i style={{ background: COLOR_FRANJA["14 a 18 h"] }} />Franja 14 a 18 h</span>
          </div>
          {ordenada && (
            <button type="button" className="btn green sm mt" onClick={() => toast("Ruta enviada al repartidor por WhatsApp con el orden de paradas")}>
              Enviar ruta al repartidor
            </button>
          )}
        </div>
      </div>
    </Bloque>
  );
}

/* =========================================================================
   Seguimiento en vivo por WhatsApp
   ========================================================================= */

const PASOS_ENVIO = ["Confirmado", "Embalado", "En camino", "Llegando", "Entregado"];

export function SeguimientoWhatsApp() {
  const [paso, setPaso] = useState(1);
  const cuerpo = useRef<HTMLDivElement>(null);
  // Cada mensaje nuevo queda a la vista, como en el celular
  useEffect(() => {
    const el = cuerpo.current;
    if (el && paso > 1) el.scrollTop = el.scrollHeight;
  }, [paso]);
  const p = PEDIDOS_HOY.find((x) => x.id === "W-58240")!;
  const nombre = p.cliente.split(" ")[0];
  const mensajes: { t: string; h: string; out?: boolean; link?: string }[] = [
    { t: `Hola ${nombre}, recibimos tu pedido ${p.id}: ${p.items.map((it) => `${it.u} × ${skuNombre(it.sku)}`).join(" y ")}. Ya lo estamos preparando.`, h: "12:56" },
    { t: "Tu pedido está embalado y sale hoy con nuestra mensajería. Llega entre las 16 y las 18 h.", h: "13:41" },
    { t: "Salió del depósito. Hora estimada de llegada: 16:35.", h: "15:52", link: "Ver el recorrido en vivo" },
    { t: "Está a 5 minutos. Si no vas a estar, respondé CAMBIAR y lo reprogramamos sin costo.", h: "16:29" },
    { t: "Entregado a las 16:36. ¿Cómo llegó todo? Respondé con un número del 1 al 5.", h: "16:37" },
  ];

  return (
    <Bloque idea="Seguimiento en vivo por WhatsApp" titulo="Seguimiento en vivo por WhatsApp" sub="El cliente recibe el estado del envío y la hora estimada sin tener que preguntar.">
      {/* El envío avanza por tramos a 15°: en camino lleva la bandera azul, entregado la de cuadros */}
      <div className={s.stepperB} role="list" aria-label="Estado del envío">
        {PASOS_ENVIO.map((x, i) => (
          <div key={x} role="listitem" className={i < paso ? s.done : ""} aria-current={i === paso - 1 ? "step" : undefined}>
            <i />
            <span>
              {i < paso && x === "En camino" && paso < 5 && <BanderaEnvio tipo="azul" size={14} />}
              {i < paso && x === "Entregado" && <BanderaEnvio tipo="cuadros" size={14} />}
              {x}
            </span>
          </div>
        ))}
      </div>
      <div className={s.phone}>
        <div className={s.phoneHead}>
          <span className={s.avatar}>H</span>
          <div><b>Holistic</b><span>Lo que ve {p.cliente} en su celular</span></div>
        </div>
        <div ref={cuerpo} className={s.phoneBody} style={{ minHeight: 260 }}>
          <div className="tiny" style={{ alignSelf: "center", background: "#fff", padding: "2px 10px", borderRadius: 6, color: "#54656f", boxShadow: "0 1px .5px rgba(11, 20, 26, .13)" }}>Hoy · {fechaCorta(HOY)}</div>
          {mensajes.slice(0, paso).map((m, i) => (
            <div key={i} className={`${s.wa} ${s.waIn}`}>
              {m.t}
              {m.link && (
                <>
                  <br />
                  <span className={s.waLink}>{m.link}</span>
                </>
              )}
              <span className={s.waTime}>{m.h}</span>
            </div>
          ))}
          {paso === 5 && (
            <div className={`${s.wa} ${s.waOut}`}>
              5, impecable
              <span className={s.waTime}>16:40 ✓✓</span>
            </div>
          )}
        </div>
        <div className={s.phoneFoot}>
          {paso < 5 ? (
            <button type="button" className="btn green sm" onClick={() => setPaso((x) => x + 1)}>Avanzar el envío: {PASOS_ENVIO[paso]}</button>
          ) : (
            <button type="button" className="btn ghost sm" onClick={() => setPaso(1)}>Repetir</button>
          )}
        </div>
      </div>
    </Bloque>
  );
}

/* =========================================================================
   Etiquetas y remitos automáticos
   ========================================================================= */

const PREFIJO: Record<string, string> = { Andreani: "AND", OCA: "OCA", "Correo Argentino": "CA", "Mensajería propia": "HOL", "Retiro en local": "RET" };

function codigoBarras(code: string) {
  const barras: { x: number; w: number }[] = [];
  let x = 0;
  for (const ch of code) {
    const v = ch.charCodeAt(0);
    for (let b = 0; b < 4; b++) {
      const w = 1 + ((v >> b) & 1) * 1.6;
      if (b % 2 === 0) barras.push({ x, w });
      x += w + 1;
    }
  }
  return { barras, ancho: x };
}

function Documentos({ p, hora }: { p: Pedido; hora: string }) {
  const n = p.id.slice(2);
  const tracking = `${PREFIJO[p.correo]}${n}0${p.items.length}AR`;
  const bc = codigoBarras(tracking);
  const total = totalPedido(p);
  return (
    <div className={s.docs}>
      <div className={s.doc}>
        <h4>Etiqueta <span>{p.correo === "Retiro en local" ? "Retiro" : p.correo}</span></h4>
        <svg viewBox={`0 0 ${bc.ancho} 40`} width="100%" height={44} preserveAspectRatio="none" aria-label={`Código ${tracking}`}>
          {bc.barras.map((b, i) => <rect key={i} x={b.x} y={0} width={b.w} height={40} fill="#141614" />)}
        </svg>
        <div className="mono" style={{ textAlign: "center", letterSpacing: ".1em" }}>{tracking}</div>
        <div style={{ marginTop: 8 }}>
          <b>Para:</b> {p.cliente}<br />
          {p.destino}, {p.region}<br />
          <b>Bultos:</b> 1 · <b>Peso:</b> {fmt(p.items.reduce((a, it) => a + it.u, 0) * 0.6, 1)} kg
        </div>
      </div>
      <div className={s.doc}>
        <h4>Remito <span className="mono">R 0001-{n.padStart(8, "0")}</span></h4>
        <table>
          <tbody>
            {p.items.map((it) => <tr key={it.sku}><td>{skuNombre(it.sku)}</td><td>{it.u} u.</td></tr>)}
          </tbody>
        </table>
        <div style={{ marginTop: 8 }}>Pedido <span className="mono">{p.id}</span> · {p.canal}<br />Emitido {fechaCorta(HOY)} {hora}</div>
        <span className={s.docSello}>Listo para despachar</span>
      </div>
      <div className={s.doc}>
        <h4>Factura B <span className="mono">0003-{n.padStart(8, "0")}</span></h4>
        <table>
          <tbody>
            {p.items.map((it) => <tr key={it.sku}><td>{it.u} × {skuNombre(it.sku)}</td><td>{money(precioLista(it.sku) * it.u)}</td></tr>)}
            {p.costoEnvio > 0 && <tr><td>Envío</td><td>{money(p.costoEnvio)}</td></tr>}
          </tbody>
        </table>
        <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between" }}><b>Total</b><b>{money(total + p.costoEnvio)}</b></div>
        <div style={{ marginTop: 4, color: "#5c605c" }}>Precios de ejemplo</div>
      </div>
    </div>
  );
}

export function EtiquetasRemitos() {
  const { toast, addAudit } = useStore();
  const porHacer = PEDIDOS_HOY.filter((p) => p.estado === "Pendiente" || p.estado === "Preparando");
  const [sel, setSel] = useState(porHacer[0].id);
  // El primero ya salió generado solo al confirmarse la venta
  const [hechos, setHechos] = useState<Record<string, string>>({ [porHacer[0].id]: "11:12" });
  const p = porHacer.find((x) => x.id === sel)!;
  const faltan = porHacer.filter((x) => !hechos[x.id]);

  const generar = (ids: string[]) => {
    const h = horaAhora();
    setHechos((x) => ({ ...x, ...Object.fromEntries(ids.map((id) => [id, h])) }));
    addAudit("Etiquetas y remitos", `Generados etiqueta, remito y factura de ${ids.join(", ")}`);
    toast(ids.length === 1 ? `Etiqueta, remito y factura de ${ids[0]} listos para imprimir` : `${ids.length} pedidos con etiqueta, remito y factura generados`);
  };

  return (
    <Bloque
      idea="Etiquetas y remitos automáticos"
      titulo="Etiquetas, remitos y facturas"
      sub="Cada venta genera la etiqueta del correo, el remito y la factura sin tipear nada."
      accion={<button type="button" className="btn ghost sm" disabled={!faltan.length} onClick={() => generar(faltan.map((x) => x.id))}>{faltan.length ? `Generar los ${faltan.length} pendientes` : "Todo generado"}</button>}
    >
      <div className="chips" role="group" aria-label="Pedidos por despachar">
        {porHacer.map((x) => (
          <button key={x.id} type="button" className={`chip ${sel === x.id ? "on" : ""}`} onClick={() => setSel(x.id)}>
            {x.id} · {x.destino} {hechos[x.id] ? "✓" : ""}
          </button>
        ))}
      </div>
      <div className="mt">
        {hechos[p.id] ? (
          <Documentos p={p} hora={hechos[p.id]} />
        ) : (
          <div className={s.docs}>
            {["Etiqueta del correo", "Remito", "Factura"].map((d) => (
              <div key={d} className={s.docVacio}>
                <div>
                  <b style={{ color: "var(--fg)" }}>{d}</b>
                  <br />Se arma sola con los datos del pedido {p.id}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {!hechos[p.id] && (
        <div className="row mt" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="btn green sm" onClick={() => generar([p.id])}>Generar los tres de {p.id}</button>
        </div>
      )}
    </Bloque>
  );
}
