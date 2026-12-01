"use client";

import { useEffect, useRef, useState } from "react";
import { Bandera } from "@/components/carrera";
import { Bar, Spark } from "@/components/ui";
import {
  ALIADOS, BULTO, SKU, cobertura, distancia, esAmba, precioMayorista, skuNombre, sugerido,
  type Aliado,
} from "@/lib/data/logistica";
import { PROD } from "@/lib/data";
import { fechaCorta, fechaDiaMes, fmt, horaAhora, money, sumarDias, HOY } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Bloque } from "./Bloque";
import s from "./logistica.module.css";

const tonoCobertura = (d: number) => (d < 7 ? "crit" : d < 14 ? "warn" : "ok");
const colorCobertura = (d: number) => (d < 7 ? "var(--crit)" : d < 14 ? "var(--warn)" : "var(--verde)");
const minCobertura = (a: Aliado) => Math.min(...a.skus.map(cobertura));

/* =========================================================================
   Reposición automática a growshops ★
   ========================================================================= */

interface Confirmacion {
  hora: string;
  total: number;
  unidades: number;
  numero: string;
}

export function Reposicion() {
  const { toast, addAudit } = useStore();
  const ordenados = [...ALIADOS].sort((a, b) => minCobertura(a) - minCobertura(b));
  const [sel, setSel] = useState(ordenados[0].id);
  const [ajustes, setAjustes] = useState<Record<string, Record<string, number>>>({});
  const [enviados, setEnviados] = useState<Record<string, string>>({});
  const [confirmados, setConfirmados] = useState<Record<string, Confirmacion>>({});

  const cantidad = (a: Aliado, sku: string) => {
    const x = a.skus.find((k) => k.sku === sku)!;
    return ajustes[a.id]?.[sku] ?? sugerido(x, a.demora);
  };
  const totalDe = (a: Aliado) => a.skus.reduce((t, k) => t + cantidad(a, k.sku) * precioMayorista(k.sku), 0);
  const unidadesDe = (a: Aliado) => a.skus.reduce((t, k) => t + cantidad(a, k.sku), 0);

  const aliado = ALIADOS.find((a) => a.id === sel)!;
  const conf = confirmados[aliado.id];
  const necesitan = ALIADOS.filter((a) => minCobertura(a) < 14 && !enviados[a.id] && !confirmados[a.id]);

  const mover = (sku: string, delta: number) => {
    if (conf) return;
    const v = Math.max(0, cantidad(aliado, sku) + delta);
    setAjustes((x) => ({ ...x, [aliado.id]: { ...x[aliado.id], [sku]: v } }));
  };

  const enviar = (a: Aliado) => {
    setEnviados((x) => ({ ...x, [a.id]: horaAhora() }));
  };

  const enviarTodos = () => {
    const h = horaAhora();
    setEnviados((x) => ({ ...x, ...Object.fromEntries(necesitan.map((a) => [a.id, h])) }));
    toast(`Propuesta de reposición enviada por WhatsApp a ${necesitan.length} locales`);
  };

  const confirmar = () => {
    const unidades = unidadesDe(aliado);
    if (!unidades) return;
    const total = totalDe(aliado);
    const numero = `RP-${2611 + Object.keys(confirmados).length}`;
    setConfirmados((x) => ({ ...x, [aliado.id]: { hora: horaAhora(), total, unidades, numero } }));
    addAudit("Reposición confirmada", `${aliado.nombre} confirmó el pedido ${numero}: ${unidades} unidades, ${money(total)} (precio mayorista de ejemplo)`);
    toast(`${aliado.nombre} confirmó la reposición: ${unidades} unidades. Queda registrada y sale ${aliado.demora === 1 ? "mañana" : "hoy al depósito regional"}.`);
  };

  return (
    <Bloque
      etq
      idea="Reposición automática a growshops"
      titulo="Reposición automática a los locales aliados"
      sub="El sistema mira la venta de cada local, calcula cuántos días le dura el stock y le propone el pedido antes de que se quede sin Holistic. El local solo confirma."
      accion={
        <button type="button" className="btn green" disabled={!necesitan.length} onClick={enviarTodos}>
          {necesitan.length ? `Proponer a los ${necesitan.length} que lo necesitan` : "Propuestas enviadas"}
        </button>
      }
    >
      <div className={s.repo}>
        <div className={s.locales} role="list" aria-label="Locales aliados">
          {ordenados.map((a) => {
            const d = minCobertura(a);
            const c = confirmados[a.id];
            return (
              <button key={a.id} type="button" role="listitem" className={`${s.local} ${sel === a.id ? s.on : ""}`} onClick={() => setSel(a.id)}>
                <span style={{ minWidth: 0 }}>
                  <span className={s.nom}>{a.nombre}</span>
                  <span className={s.sub} style={{ display: "block" }}>{a.region} · entrega en {a.demora === 1 ? "24 h" : `${a.demora} días`}</span>
                </span>
                {c ? (
                  <span className="pill ok">Confirmado</span>
                ) : enviados[a.id] ? (
                  <span className="pill info">Propuesta enviada</span>
                ) : (
                  <span className={`pill ${tonoCobertura(d)}`}>{d < 14 ? `Se queda en ${Math.max(1, Math.floor(d))} días` : "Stock OK"}</span>
                )}
                <span className={s.cov}>
                  <span>Lo más justo</span>
                  <Bar value={Math.min(d, 42)} max={42} color={colorCobertura(d)} />
                  <span className="mono">{Math.floor(d)} d</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className={`card flat ${s.detalle}`} style={{ minWidth: 0 }}>
          <div className="card-head">
            <div>
              <h2 style={{ marginBottom: 2 }}>{aliado.nombre}</h2>
              <span className="small muted">{aliado.barrio}, {aliado.region} · venta de las últimas 8 semanas</span>
            </div>
            <span className="small muted">Objetivo: 4 semanas de stock + {aliado.demora} {aliado.demora === 1 ? "día" : "días"} de entrega</span>
          </div>
          <div className="tablewrap">
            <table className={s.repoTabla}>
              <thead>
                <tr><th>Producto</th><th className={s.hideSm}>Venta</th><th className={s.hideSm}>Por semana</th><th>Stock</th><th>Pedido</th></tr>
              </thead>
              <tbody>
                {aliado.skus.map((k) => {
                  const d = cobertura(k);
                  const prom = k.ventas.slice(-4).reduce((x, y) => x + y, 0) / 4;
                  const q = cantidad(aliado, k.sku);
                  return (
                    <tr key={k.sku}>
                      <td className={s.wrapCell}><span className="swatch" style={{ background: PROD[SKU[k.sku].prodId].color }} />{skuNombre(k.sku)}</td>
                      <td className={s.hideSm} style={{ width: 90 }}><Spark values={k.ventas} width={80} height={24} color="#217fae" /></td>
                      <td className={`mono ${s.hideSm}`}>{fmt(prom, 1)} u.</td>
                      <td>
                        <span className={`pill ${tonoCobertura(d)}`}>{Math.floor(d)} días</span>
                        <div className="tiny muted mono" style={{ marginTop: 2 }}>{k.stock} u.</div>
                      </td>
                      <td>
                        <span className={s.qty}>
                          <button type="button" onClick={() => mover(k.sku, -BULTO)} disabled={!!conf || q === 0} aria-label={`Restar un bulto de ${skuNombre(k.sku)}`}>−</button>
                          <b className={q ? "" : "muted"}>{q}</b>
                          <button type="button" onClick={() => mover(k.sku, BULTO)} disabled={!!conf} aria-label={`Sumar un bulto de ${skuNombre(k.sku)}`}>+</button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="row between mt">
            <div>
              <div className="small muted">Pedido sugerido · {unidadesDe(aliado)} unidades en bultos de {BULTO}</div>
              <div className="numero" style={{ fontSize: 24, lineHeight: 1.2 }}>{money(totalDe(aliado))}</div>
              <div className="tiny muted">Precio mayorista de ejemplo</div>
            </div>
            {!conf && (
              <div className="row">
                <button type="button" className="btn ghost" disabled={!!enviados[aliado.id] || !unidadesDe(aliado)} onClick={() => { enviar(aliado); toast(`Propuesta enviada por WhatsApp a ${aliado.nombre}`); }}>
                  {enviados[aliado.id] ? `Enviada ${enviados[aliado.id]}` : "Enviar por WhatsApp"}
                </button>
                <button type="button" className="btn green" disabled={!unidadesDe(aliado)} onClick={confirmar}>Confirmar como el local</button>
              </div>
            )}
          </div>
          {conf && (
            <div className={`${s.confirmado} mt`}>
              <Bandera tipo="cuadros" size={18} />
              <span className="pill ok">Registrado</span>
              <span className="small">
                <b className="mono">{conf.numero}</b> confirmado por el local a las {conf.hora}: {conf.unidades} unidades, {money(conf.total)}. Sale {aliado.demora === 1 ? `mañana (${fechaDiaMes(sumarDias(HOY, 1))})` : "hoy hacia el depósito regional"} con remito y factura automáticos.
              </span>
            </div>
          )}
          {!unidadesDe(aliado) && !conf && <p className="small muted mt" style={{ marginBottom: 0 }}>Este local tiene stock para más de 3 semanas en todo. El sistema vuelve a revisar mañana.</p>}
        </div>
      </div>
      {Object.keys(confirmados).length > 0 && (
        <p className="small mt" style={{ marginBottom: 0 }}>
          <b>Confirmados hoy:</b>{" "}
          {Object.entries(confirmados).map(([id, c]) => `${ALIADOS.find((a) => a.id === id)?.nombre} (${c.numero}, ${c.hora})`).join(" · ")}
        </p>
      )}
    </Bloque>
  );
}

/* =========================================================================
   Pedidos mayoristas por WhatsApp
   ========================================================================= */

interface Mensaje {
  de: "local" | "holistic";
  texto: string;
  hora: string;
  pedido?: { sku: string; u: number }[];
}

export function PedidosWhatsApp() {
  const { toast, addAudit } = useStore();
  const [sel, setSel] = useState("caballito");
  const [paso, setPaso] = useState(0);
  const [extra, setExtra] = useState(false);
  const [horas, setHoras] = useState<string[]>([]);
  const cuerpo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = cuerpo.current;
    if (el && paso > 0) el.scrollTop = el.scrollHeight;
  }, [paso, extra]);
  const a = ALIADOS.find((x) => x.id === sel)!;

  const items = a.ultimoPedido.items.map((it) => (extra && it.sku === "pf100" ? { ...it, u: it.u + BULTO } : it));
  const total = items.reduce((t, it) => t + it.u * precioMayorista(it.sku), 0);
  const unidades = items.reduce((t, it) => t + it.u, 0);

  const h = (i: number, fallback: string) => horas[i] ?? fallback;
  const msgs: Mensaje[] = [{ de: "local", texto: "Hola! ¿Me mandás lo mismo que el mes pasado?", hora: "10:14" }];
  if (paso >= 1) {
    msgs.push({ de: "holistic", texto: `Hola, ${a.nombre}. Armé el pedido igual al del ${fechaCorta(a.ultimoPedido.fecha)}:`, hora: h(0, "10:14"), pedido: a.ultimoPedido.items });
    msgs.push({ de: "holistic", texto: `Total ${money(a.ultimoPedido.items.reduce((t, it) => t + it.u * precioMayorista(it.sku), 0))} (precio mayorista de ejemplo). Ojo: Pro Flora se te terminó 6 días antes el mes pasado. ¿Lo confirmo así o te sumo un bulto?`, hora: h(0, "10:14") });
  }
  if (paso >= 2 && extra) {
    msgs.push({ de: "local", texto: "Sumame un bulto de Pro Flora", hora: h(1, "10:16") });
    msgs.push({ de: "holistic", texto: `Listo, quedan ${items.find((i) => i.sku === "pf100")?.u} Pro Flora. Total nuevo: ${money(total)}. ¿Confirmo?`, hora: h(1, "10:16") });
  }
  if (paso >= 3) {
    msgs.push({ de: "local", texto: "Sí, dale", hora: h(2, "10:17") });
    msgs.push({ de: "holistic", texto: `Pedido confirmado: ${unidades} unidades, ${money(total)}. Sale ${a.demora === 1 ? "mañana" : `en ${a.demora} días`} y te aviso por acá cuando esté en camino. La factura y el remito te llegan por mail.`, hora: h(2, "10:17") });
  }

  const cambiar = (id: string) => {
    setSel(id);
    setPaso(0);
    setExtra(false);
    setHoras([]);
  };

  const avanzar = (sumar: boolean) => {
    const ahora = horaAhora();
    if (paso === 0) {
      setHoras([ahora]);
      setPaso(1);
      return;
    }
    if (sumar) {
      setExtra(true);
      setHoras((x) => [x[0], ahora]);
      setPaso(2);
      return;
    }
    setHoras((x) => [x[0], x[1] ?? ahora, ahora]);
    setPaso(3);
    addAudit("Pedido mayorista por WhatsApp", `${a.nombre}: ${unidades} unidades, ${money(total)}, armado por el asistente`);
    toast(`Pedido mayorista de ${a.nombre} confirmado por WhatsApp`);
  };

  return (
    <Bloque idea="Pedidos mayoristas por WhatsApp" titulo="Pedidos mayoristas por WhatsApp" sub='Un local manda "lo mismo que el mes pasado" y el asistente arma el pedido con la lista de precios y el historial.'>
      <div className="row" style={{ marginBottom: 12 }}>
        <label htmlFor="wa-local" style={{ margin: 0 }}>Local</label>
        <select id="wa-local" value={sel} onChange={(e) => cambiar(e.target.value)} style={{ width: "auto", flex: 1 }}>
          {ALIADOS.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
        </select>
      </div>
      <div className={s.phone}>
        <div className={s.phoneHead}>
          <span className={s.avatar}>H</span>
          <div><b>Holistic Mayoristas</b><span>Asistente · responde al instante</span></div>
        </div>
        <div ref={cuerpo} className={s.phoneBody}>
          {msgs.map((m, i) => (
            <div key={i} className={`${s.wa} ${m.de === "local" ? s.waIn : s.waOut}`}>
              {m.de === "local" && <b className="tiny" style={{ display: "block", color: "#027eb5" }}>{a.nombre}</b>}
              {m.texto}
              {m.pedido && (
                <table className={s.waTable}>
                  <tbody>
                    {m.pedido.map((it) => (
                      <tr key={it.sku}><td>{it.u} × {skuNombre(it.sku)}</td><td>{money(it.u * precioMayorista(it.sku))}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
              <span className={s.waTime}>{m.hora}</span>
            </div>
          ))}
        </div>
        <div className={s.phoneFoot}>
          {paso === 0 && <button type="button" className="btn green sm" onClick={() => avanzar(false)}>Que responda el asistente</button>}
          {paso >= 1 && paso < 3 && (
            <>
              {!extra && <button type="button" className="btn ghost sm" onClick={() => avanzar(true)}>Sumar un bulto de Pro Flora</button>}
              <button type="button" className="btn green sm" onClick={() => avanzar(false)}>Confirmar como el local</button>
            </>
          )}
          {paso === 3 && <button type="button" className="btn ghost sm" onClick={() => cambiar(sel)}>Repetir la demo</button>}
        </div>
      </div>
    </Bloque>
  );
}

/* =========================================================================
   Puntos de retiro en growshops aliados
   ========================================================================= */

const BARRIOS: { nombre: string; x: number; y: number; envio: number }[] = [
  { nombre: "Villa Crespo", x: -4.5, y: 2.5, envio: 3900 },
  { nombre: "Núñez", x: -6, y: 10.5, envio: 3900 },
  { nombre: "Flores", x: -7.5, y: -1.5, envio: 3900 },
  { nombre: "Olivos", x: -8, y: 15, envio: 5200 },
  { nombre: "Haedo", x: -16, y: -2.5, envio: 5200 },
  { nombre: "Bernal", x: 6, y: -12, envio: 5200 },
];

export function PuntosRetiro() {
  const { toast } = useStore();
  const [barrio, setBarrio] = useState(BARRIOS[0].nombre);
  const [extra, setExtra] = useState<Record<string, number>>({});
  const b = BARRIOS.find((x) => x.nombre === barrio)!;
  const puntos = ALIADOS.filter((a) => a.puntoRetiro && esAmba(a.region))
    .map((a) => ({ a, km: distancia(b, a) }))
    .sort((x, y) => x.km - y.km);
  const interior = ALIADOS.filter((a) => a.puntoRetiro && !esAmba(a.region));
  const paquetes = (a: Aliado) => a.paquetes + (extra[a.id] ?? 0);

  const elegir = (a: Aliado) => {
    setExtra((x) => ({ ...x, [a.id]: (x[a.id] ?? 0) + 1 }));
    toast(`El cliente retira en ${a.nombre}. Le avisamos por WhatsApp cuando llega, sin costo de envío.`);
  };

  return (
    <Bloque idea="Puntos de retiro" titulo="Puntos de retiro en growshops aliados" sub="Quien compra online puede retirar en un local aliado: no paga envío y el local suma una visita.">
      <div className="small muted" style={{ marginBottom: 6 }}>El cliente vive en</div>
      <div className="chips" role="group" aria-label="Barrio del cliente">
        {BARRIOS.map((x) => (
          <button key={x.nombre} type="button" className={`chip ${barrio === x.nombre ? "on" : ""}`} onClick={() => setBarrio(x.nombre)}>{x.nombre}</button>
        ))}
      </div>
      <div className="stack tight mt">
        {puntos.slice(0, 3).map(({ a, km }, i) => (
          <div key={a.id} className={`alert ${i === 0 ? "ok" : "info"}`}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <b>{a.nombre} · a {fmt(km, 1)} km {i === 0 && <span className="pill ok" style={{ marginLeft: 6 }}>Más cerca</span>}</b>
              <span>{a.horario} · {paquetes(a)} paquetes esperando retiro · ahorra {money(b.envio)} de envío</span>
            </div>
            <button type="button" className="btn ghost sm" onClick={() => elegir(a)}>Elegir</button>
          </div>
        ))}
      </div>
      <p className="tiny muted" style={{ margin: "10px 0 0" }}>
        También retiran en el interior: {interior.map((a) => `${a.nombre} (${paquetes(a)})`).join(", ")}. Envío a domicilio de ejemplo.
      </p>
    </Bloque>
  );
}
