"use client";

// Fertilizantes · Comercialización: comparador 3D ★, ensayos lado a lado ★,
// plan gratis, suscripción por ciclo, precio por litro, growshops aliados,
// remarketing por etapa y el resto de las ideas como tarjetas.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { AlertBox, Bar, BarsH, IdeaTag, Pill, QR, Spark } from "@/components/ui";
import { GEN, PROD, planNutricion, presentacionesPara, totalPorProducto, vpd, type TipoCultivo } from "@/lib/data";
import {
  ALIADOS, DIAS_ENSAYO, ENSAYO, ETAPA_COLOR, LINEAS, LINEA_INFO, PEDIDOS_MAYORISTAS, REMARKETING, SEMANAS_ENSAYO, SIGUIENTE_ETAPA, SKUS_INICIALES, TRAMOS,
  nombreSocio, rendimientoG, tamTxt, tramoPara, type LineaNutri,
} from "@/lib/data/marca";
import { HOY, dias, fechaCorta, fechaDiaMes, fmt, money, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Suscripcion } from "./GrowshopBloques";
import { Tarjeta } from "./Tarjeta";
import { Lineas, Planta2D } from "./Visuales";
import s from "./marca.module.css";

const ComparadorHolistic = dynamic(() => import("./ComparadorHolistic"), {
  ssr: false,
  loading: () => (
    <div className={`${s.stage} oscuro`}>
      <div className={s.loading3d}>Cargando el comparador 3D…</div>
    </div>
  ),
});

const pctDif = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 100) : 0);

/* =========================================================================
   Comparador 3D ★ (versión "Comparador-3D-Holistic": raíces, tricomas, vistas)
   ========================================================================= */

function Comparador({ semana }: { semana: number; setSemana: (n: number | ((p: number) => number)) => void }) {
  // El ensayo trabaja en semanas; el comparador en días (60 del ciclo genérico).
  const irADia = Math.round((semana / SEMANAS_ENSAYO) * 60);
  return (
    <div className="card" id="comparador">
      <div className="card-head">
        <h2>Comparador 3D: Holistic contra genérico</h2>
        <div className="row">
          <IdeaTag>Comparador 3D en la web y el local</IdeaTag>
          <a className="btn ghost sm" href="/comparador" target="_blank" rel="noreferrer">Abrir en pantalla propia ↗</a>
        </div>
      </div>
      <ComparadorHolistic irADia={irADia} />
      <p className="note" style={{ marginTop: 12 }}>Se usa como gancho en la web, en ferias y en una tablet del mostrador. Los valores se editan abajo del comparador.</p>
    </div>
  );
}

/* =========================================================================
   Ensayos lado a lado documentados ★
   ========================================================================= */

function Ensayo({ onVer3D }: { onVer3D: (semana: number) => void }) {
  const { toast } = useStore();
  const [dia, setDia] = useState(70);
  const d = DIAS_ENSAYO[dia - 1];
  const w = dia / 7;
  const finA = rendimientoG("holistic", SEMANAS_ENSAYO);
  const finB = rendimientoG("generica", SEMANAS_ENSAYO);
  const hito = [14, 28, 42, 56, 70, 84, 98, 112];

  const descargar = () => {
    const filas = ["Día;Fecha;Altura A (cm);Altura B (cm);Temperatura (°C);Humedad (%);pH A;pH B;EC A;EC B;Riego por planta (L)"];
    for (const x of DIAS_ENSAYO) filas.push([x.dia, fechaCorta(x.fecha), x.altA, x.altB, x.t, x.h, x.phA, x.phB, x.ecA, x.ecB, x.riego].join(";").replace(/\./g, ","));
    const url = URL.createObjectURL(new Blob(["﻿" + filas.join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `ensayo-${ENSAYO.id}-datos-de-ejemplo.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast(`Datos del ensayo ${ENSAYO.id} descargados (${DIAS_ENSAYO.length} días)`);
  };

  return (
    <div className="card mt">
      <div className="card-head">
        <div>
          <h2>Ensayo {ENSAYO.id}: carpa A contra carpa B</h2>
          <div className="muted small">{GEN[ENSAYO.genetica].nombre} · {ENSAYO.carpas} · {ENSAYO.plantas} plantas por carpa · mismo clima · desde el {fechaDiaMes(ENSAYO.inicio)}</div>
        </div>
        <div className="row">
          <Pill tone="warn">Datos de ejemplo</Pill>
          <IdeaTag>Ensayos lado a lado documentados</IdeaTag>
        </div>
      </div>
      <div className={s.cmpGrid}>
        <div className="stack">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {(["holistic", "generica"] as const).map((v) => (
              <div key={v} className={s.photo}>
                <Planta2D variante={v} semana={w} ancho={22} />
                <span className={s.photoTag} style={{ color: v === "holistic" ? "var(--verde)" : "var(--muted)" }}>Carpa {v === "holistic" ? "A · Holistic" : "B · genérica"}</span>
                <span className={s.photoStamp}>Día {dia} · {fmt(v === "holistic" ? d.altA : d.altB, 1)} cm</span>
              </div>
            ))}
          </div>
          <div>
            <label htmlFor="dia-ens">Foto diaria: día <b style={{ color: "var(--fg)" }}>{dia}</b> de {ENSAYO.dias} · {fechaDiaMes(d.fecha)}</label>
            <input id="dia-ens" type="range" min={1} max={ENSAYO.dias} value={dia} onChange={(e) => setDia(+e.target.value)} />
          </div>
          <div className={s.strip}>
            {hito.map((h) => (
              <button key={h} type="button" className={dia === h ? s.on : ""} onClick={() => setDia(h)} aria-label={`Ver el día ${h}`}>
                <Planta2D variante="holistic" semana={h / 7} />
                Sem {h / 7}
              </button>
            ))}
          </div>
        </div>
        <div className="stack">
          <div>
            <div className="row between small"><b>Altura promedio (cm)</b><span className="legend"><span><i style={{ background: "var(--verde)" }} />Carpa A</span><span><i style={{ background: "#8a8f8b" }} />Carpa B</span></span></div>
            <Lineas
              series={[{ nombre: "Carpa A", color: "#258a4e", valores: DIAS_ENSAYO.map((x) => x.altA) }, { nombre: "Carpa B", color: "#8a8f8b", valores: DIAS_ENSAYO.map((x) => x.altB) }]}
              marcador={dia - 1}
              alto={140}
              etiquetasX={[0, 4, 8, 12, 16].map((k) => ({ i: Math.max(0, k * 7 - 1), t: `S${k}` }))}
            />
          </div>
          <div className="tablewrap">
            <table>
              <thead><tr><th>Sensores · día {dia}</th><th>Carpa A</th><th>Carpa B</th></tr></thead>
              <tbody>
                <tr><td>Temperatura</td><td className="mono" colSpan={2} style={{ textAlign: "center" }}>{fmt(d.t, 1)} °C en las dos</td></tr>
                <tr><td>Humedad · VPD</td><td className="mono" colSpan={2} style={{ textAlign: "center" }}>{d.h}% · {fmt(vpd(d.t, d.h), 2)} kPa</td></tr>
                <tr><td>pH</td><td className="mono">{fmt(d.phA, 2)}</td><td className="mono">{fmt(d.phB, 2)}</td></tr>
                <tr><td>EC</td><td className="mono">{fmt(d.ecA, 2)}</td><td className="mono">{fmt(d.ecB, 2)}</td></tr>
                <tr><td>Altura</td><td className="mono ok-text">{fmt(d.altA, 1)} cm</td><td className="mono">{fmt(d.altB, 1)} cm</td></tr>
              </tbody>
            </table>
          </div>
          <div className="card flat">
            <div className="row between small"><b>Pesaje final en seco</b><span className="muted">día {ENSAYO.dias}</span></div>
            <div className="row between small" style={{ marginTop: 6 }}><span>Carpa A · Holistic</span><b className="mono">{finA} g por planta</b></div>
            <Bar value={finA} max={finA} />
            <div className="row between small" style={{ marginTop: 6 }}><span>Carpa B · genérica</span><b className="mono">{finB} g por planta</b></div>
            <Bar value={finB} max={finA} color="#8a8f8b" />
            <div className="tiny ok-text" style={{ marginTop: 6 }}>+{pctDif(finA, finB)}% de rendimiento en este ensayo de ejemplo</div>
          </div>
          <div className="row">
            <button type="button" className="btn sm" onClick={() => { onVer3D(Math.max(1, Math.min(SEMANAS_ENSAYO, Math.round(w)))); document.getElementById("comparador")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Ver la semana {Math.max(1, Math.round(w))} en 3D</button>
            <button type="button" className="btn ghost sm" onClick={descargar}>Descargar datos</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   Precio por litro de solución
   ========================================================================= */

const REFERENCIA: Record<LineaNutri, string> = { Pro: "pro-flora", Elite: "elite-a", Race: "race-3a" };

function PrecioLitro() {
  const [envase, setEnvase] = useState<"vendido" | "grande">("vendido");
  const [litrosPlanta, setLP] = useState(3);
  const precioU = (id: string) => {
    const pr = PROD[id].presentaciones;
    const p = envase === "grande" ? pr[pr.length - 1] : pr[Math.min(1, pr.length - 1)];
    return { p, u: p.precio / p.tam };
  };
  const filas = LINEAS.map((l) => {
    const plan = planNutricion(l, "fotoperiodica");
    const porLitro = plan.reduce((a, w) => a + w.productos.reduce((b, x) => b + x.dosis * precioU(x.id).u, 0), 0) / plan.length;
    const ref = REFERENCIA[l];
    const { p } = precioU(ref);
    const dosisRef = plan.flatMap((w) => w.productos.filter((x) => x.id === ref).map((x) => x.dosis));
    const prom = dosisRef.reduce((a, b) => a + b, 0) / Math.max(1, dosisRef.length);
    return { l, porLitro, ref, p, rinde: p.tam / prom };
  });
  const max = Math.max(...filas.map((f) => f.porLitro));
  return (
    <div className="card">
      <div className="card-head">
        <h2>Precio por litro de solución</h2>
        <IdeaTag>Precio por litro de solución</IdeaTag>
      </div>
      <p className="muted small">En vez del precio del envase, cuánto cuesta nutrir un litro o una planta por semana con cada línea, sumando todos los productos del plan.</p>
      <div className="stack">
        <div className={`grid g2 ${s.fit}`}>
          <div>
            <label>Envase</label>
            <div className="chips">
              <button type="button" className={`chip ${envase === "vendido" ? "on" : ""}`} onClick={() => setEnvase("vendido")}>El más vendido</button>
              <button type="button" className={`chip ${envase === "grande" ? "on" : ""}`} onClick={() => setEnvase("grande")}>El más grande</button>
            </div>
          </div>
          <div>
            <label htmlFor="lpp">Riego por planta por semana: <b style={{ color: "var(--fg)" }}>{litrosPlanta} L</b></label>
            <input id="lpp" type="range" min={1} max={10} value={litrosPlanta} onChange={(e) => setLP(+e.target.value)} />
          </div>
        </div>
        {filas.map((f) => (
          <div key={f.l} className="card flat" style={{ padding: 12 }}>
            <div className="row between">
              <b><span className={s.dot} style={{ background: LINEA_INFO[f.l].color, marginRight: 6 }} />Línea {f.l}</b>
              <span className="small muted">{PROD[f.ref].nombre} {tamTxt(f.ref, f.p.tam)} a {money(f.p.precio)} rinde <b style={{ color: "var(--fg)" }}>{fmt(f.rinde)} L</b></span>
            </div>
            <div className="row between" style={{ marginTop: 6, alignItems: "flex-end" }}>
              <div>
                <div className={s.bigNum}>{money(f.porLitro)}</div>
                <div className="tiny muted">por litro de solución</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="mono" style={{ fontSize: 18 }}>{money(f.porLitro * litrosPlanta)}</div>
                <div className="tiny muted">por planta por semana</div>
              </div>
            </div>
            <Bar value={f.porLitro} max={max} color={LINEA_INFO[f.l].color} />
          </div>
        ))}
        <p className="muted tiny">Un envase de {PROD[filas[0].ref].nombre} {tamTxt(filas[0].ref, filas[0].p.tam)} de {money(filas[0].p.precio)} nutre {fmt(filas[0].rinde)} L de solución. Precios y dosis de ejemplo: con la lista oficial queda el número real.</p>
      </div>
    </div>
  );
}

/* =========================================================================
   Programa de growshops aliados
   ========================================================================= */

function Aliados() {
  const { toast } = useStore();
  const productos = SKUS_INICIALES.filter((x) => x.prodId && x.linea !== "Complementos");
  const [sku, setSku] = useState(productos.find((x) => x.prodId === "pro-flora" && x.tam === 100)!.id);
  const [unidades, setUnidades] = useState(48);
  const [local, setLocal] = useState(ALIADOS[2].id);
  const [aliados, setAliados] = useState(ALIADOS);
  const [pedidos, setPedidos] = useState(PEDIDOS_MAYORISTAS.length);
  const p = productos.find((x) => x.id === sku)!;
  const tramo = tramoPara(unidades);
  const sig = TRAMOS.find((t) => t.min > unidades);
  const unit = Math.round(p.precio * (1 - tramo.desc));
  const total = unit * unidades;
  const ranking = [...aliados].sort((a, b) => b.unidades - a.unidades);

  const enviar = () => {
    const a = aliados.find((x) => x.id === local)!;
    setAliados((l) => l.map((x) => (x.id === local ? { ...x, unidades: x.unidades + unidades } : x)));
    setPedidos((n) => n + 1);
    toast(`Pedido PM-${3322 + pedidos - PEDIDOS_MAYORISTAS.length} de ${a.nombre}: ${unidades} × ${p.nombre} por ${money(total)}`);
  };

  return (
    <div className="card mt">
      <div className="card-head">
        <h2>Programa de growshops aliados</h2>
        <IdeaTag>Programa de growshops aliados</IdeaTag>
      </div>
      <div className={`grid g2 ${s.fit}`}>
        <div className="stack">
          <b className="small">Portal mayorista · precios por volumen</b>
          <div className={`grid g2 ${s.fit}`}>
            <div>
              <label htmlFor="al-loc">Local</label>
              <select id="al-loc" value={local} onChange={(e) => setLocal(e.target.value)}>
                {aliados.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="al-prod">Producto</label>
              <select id="al-prod" value={sku} onChange={(e) => setSku(e.target.value)}>
                {productos.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="al-u">Unidades: <b style={{ color: "var(--fg)" }}>{unidades}</b> · tramo <b style={{ color: "var(--verde)" }}>{tramo.nombre}</b></label>
            <input id="al-u" type="range" min={1} max={200} value={unidades} onChange={(e) => setUnidades(+e.target.value)} />
          </div>
          <div className="tablewrap">
            <table>
              <thead><tr><th>Tramo</th><th>Desde</th><th>Descuento</th><th style={{ textAlign: "right" }}>Precio unitario</th></tr></thead>
              <tbody>
                {TRAMOS.map((t) => (
                  <tr key={t.nombre} className={t.nombre === tramo.nombre ? "sel" : undefined}>
                    <td>{t.nombre}</td><td>{t.min} u.</td><td>{t.desc ? `${Math.round(t.desc * 100)}%` : "—"}</td><td className="mono" style={{ textAlign: "right" }}>{money(p.precio * (1 - t.desc))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="row between">
            <div>
              <div className={s.bigNum}>{money(total)}</div>
              <div className="tiny muted">{unidades} × {money(unit)} · precios de ejemplo{sig ? ` · con ${sig.min - unidades} u. más pasás a ${sig.nombre}` : ""}</div>
            </div>
            <button type="button" className="btn green" onClick={enviar}>Enviar pedido</button>
          </div>
        </div>
        <div className="stack">
          <b className="small">Ranking de locales que más venden · noviembre</b>
          <BarsH rows={ranking.map((a, i) => ({ label: <span>{i + 1}. {a.nombre} <span className="muted tiny">· {a.ciudad}</span></span>, value: a.unidades, color: i === 0 ? "var(--verde)" : i < 3 ? "var(--celeste)" : "var(--line-2)" }))} unit=" u." />
          <div className={`grid g2 ${s.fit}`}>
            <div className={s.ideaVis}>
              <b>Material de punto de venta</b>
              <div className="tiny muted">{aliados.filter((a) => a.pop).length} de {aliados.length} locales con exhibidor y comparador en tablet</div>
              <button type="button" className="btn ghost sm mt" onClick={() => toast("Kit de góndola enviado a los locales que no lo tienen")}>Enviar kit de góndola</button>
            </div>
            <div className={s.ideaVis}>
              <b>Capacitación</b>
              <div className="tiny muted">{aliados.filter((a) => a.capacitado).length} locales capacitados por el equipo de agrónomos</div>
              <button type="button" className="btn ghost sm mt" onClick={() => toast("Capacitación agendada: jueves 10 h por videollamada")}>Agendar capacitación</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   Plan de cultivo personalizado gratis
   ========================================================================= */

type TipoPlan = TipoCultivo | "hidro";

function PlanGratis() {
  const { agregarAlCarrito, toast } = useStore();
  const [tipo, setTipo] = useState<TipoPlan>("automatica");
  const [linea, setLinea] = useState<LineaNutri>("Race");
  const lin: LineaNutri = tipo === "hidro" ? "Elite" : linea;
  const t: TipoCultivo = tipo === "hidro" ? "fotoperiodica" : tipo;
  const plan = planNutricion(lin, t);
  const tot = totalPorProducto(plan, 20);
  const items = Object.entries(tot).flatMap(([id, q]) => presentacionesPara(id, q).map((p) => ({ prodId: id, tam: p.tam, precio: p.precio, unidades: p.unidades })));
  const total = items.reduce((a, i) => a + i.precio * i.unidades, 0);
  return (
    <div className="card">
      <div className="card-head">
        <h2>Plan de cultivo gratis</h2>
        <IdeaTag>Plan de cultivo personalizado gratis</IdeaTag>
      </div>
      <div className="stack">
        <div>
          <label>¿Qué cultivás?</label>
          <div className="chips">
            {([["automatica", "Auto"], ["fotoperiodica", "Fotoperiódica"], ["exterior", "Exterior"], ["hidro", "Hidro"]] as [TipoPlan, string][]).map(([id, n]) => (
              <button key={id} type="button" className={`chip ${tipo === id ? "on" : ""}`} onClick={() => setTipo(id)}>{n}</button>
            ))}
          </div>
        </div>
        {tipo !== "hidro" && (
          <div className="chips">
            {LINEAS.map((l) => <button key={l} type="button" className={`chip ${linea === l ? "on" : ""}`} onClick={() => setLinea(l)}>Línea {l}</button>)}
          </div>
        )}
        <div>
          <div className="row between small" style={{ marginBottom: 4 }}><b>{plan.length} semanas con Línea {lin}</b><span className="muted">20 L por semana</span></div>
          <div style={{ display: "flex", gap: 2 }}>
            {plan.map((w) => <i key={w.semana} title={`Semana ${w.semana}: ${w.etapa}`} style={{ flex: 1, height: 16, borderRadius: 3, background: ETAPA_COLOR[w.etapa] }} />)}
          </div>
          <div className="stack tight small" style={{ marginTop: 8 }}>
            {plan.slice(0, 3).map((w) => (
              <div key={w.semana} className="row between nowrap"><span>Semana {w.semana} · {w.etapa}</span><span className="mono muted">{w.productos.map((x) => `${PROD[x.id].nombre} ${fmt(x.dosis, 2)} ${PROD[x.id].unidad}/L`).join(" + ")}</span></div>
            ))}
            <div className="muted tiny">y {plan.length - 3} semanas más…</div>
          </div>
        </div>
        <div className="row">
          <button type="button" className="btn green sm" onClick={() => { agregarAlCarrito(items); toast(`Carrito armado con el plan completo: ${money(total)}`); }}>Armar el carrito ({money(total)})</button>
          <button type="button" className="btn ghost sm" onClick={() => toast("Plan enviado por WhatsApp con la dosis de cada lunes")}>Recibir por WhatsApp</button>
          <Link href="/growshop#calculadora" className="small">Abrir la calculadora completa →</Link>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   Remarketing por etapa
   ========================================================================= */

function Remarketing() {
  const { toast } = useStore();
  const [enviados, setEnviados] = useState<Record<number, boolean>>({});
  const filas = REMARKETING.map((r) => {
    const oferta = sumarDias(r.compra, 28);
    const d = dias(oferta);
    const estado = r.compro ? "Compró" : enviados[r.socio] || d < 0 ? "Enviada" : d === 0 ? "Hoy" : "Programada";
    return { ...r, oferta, estado };
  });
  const hoy = filas.filter((f) => f.estado === "Hoy");
  const ej = hoy[0] ?? filas[0];
  const sig = SIGUIENTE_ETAPA[ej.prodId] ?? [];
  return (
    <div className="card">
      <div className="card-head">
        <h2>Remarketing por etapa</h2>
        <IdeaTag>Remarketing por etapa</IdeaTag>
      </div>
      <p className="muted small">Si alguien compró Vegetativo, a las 4 semanas le llega la oferta de la etapa siguiente, justo cuando la necesita.</p>
      <div className="tablewrap">
        <table>
          <thead><tr><th>Cliente</th><th>Compró</th><th>Oferta a las 4 semanas</th><th>Estado</th></tr></thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.socio}>
                <td>{nombreSocio(f.socio)}</td>
                <td className="small">{PROD[f.prodId].nombre}<div className="tiny muted">{fechaDiaMes(f.compra)}</div></td>
                <td className="small">{(SIGUIENTE_ETAPA[f.prodId] ?? []).map((x) => PROD[x].nombre.replace(/^(Pro|Race|Elite) /, "")).join(" + ")}<div className="tiny muted">{fechaDiaMes(f.oferta)}</div></td>
                <td><Pill tone={f.estado === "Compró" ? "ok" : f.estado === "Hoy" ? "warn" : f.estado === "Enviada" ? "info" : undefined}>{f.estado}</Pill></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={s.phone} style={{ marginTop: 10 }}>
        <div className={s.bubble}>{`Hola ${nombreSocio(ej.socio).split(" ")[0]}, hace 4 semanas arrancaste con ${PROD[ej.prodId].nombre}. Ya viene la etapa siguiente: ${sig.map((x) => PROD[x].nombre).join(" y ")} con 10% off hasta el domingo.`}<small>{fechaDiaMes(HOY)} · 10:00</small></div>
      </div>
      <div className="row mt">
        <button type="button" className="btn green sm" disabled={!hoy.length} onClick={() => { setEnviados((e) => ({ ...e, ...Object.fromEntries(hoy.map((h) => [h.socio, true])) })); toast(`${hoy.length} ofertas de la etapa siguiente enviadas por WhatsApp`); }}>
          {hoy.length ? `Enviar las ${hoy.length} de hoy` : "Las de hoy ya salieron"}
        </button>
        <span className="small muted">Conversión de ejemplo: 31% compra la etapa siguiente</span>
      </div>
    </div>
  );
}

/* =========================================================================
   Resto de las ideas de comercialización (tarjetas)
   ========================================================================= */

function Tarjetas() {
  const { toast, retiros, socios, salas, historial } = useStore();
  const mes = retiros.filter((r) => r.fecha.startsWith(HOY.slice(0, 7)) && !r.anulado);
  const cultivan = new Set(socios.filter((x) => x.cultivaEnCasa).map((x) => x.n));
  const conSobre = new Set(mes.filter((r) => cultivan.has(r.socio)).map((r) => r.socio));
  const hoyRet = retiros.filter((r) => r.fecha === HOY && !r.anulado).length;
  const vivo = salas.find((x) => x.id === "s2") ?? salas[0];

  return (
    <div className={s.ideaGrid}>
      <Tarjeta titulo="Kits de inicio" idea="Kits de inicio por perfil" texto="Cajas con la línea completa, guía impresa y QR al plan digital.">
        <div className="stack tight">
          {[["Primer cultivo", "Pro 25 g × 4 + guía", 29900, "#258a4e"], ["Indoor pro", "Race completa 250 ml", 49900, "#7356d0"], ["Exterior", "Pro 100 g × 4 + Bio", 89900, "#c98a0e"]].map(([n, c, p, col]) => (
            <div key={n as string} className="row between nowrap" style={{ borderLeft: `3px solid ${col}`, paddingLeft: 8 }}>
              <span><b>{n}</b><div className="tiny muted">{c}</div></span>
              <span className="mono">{money(p as number)}</span>
            </div>
          ))}
        </div>
      </Tarjeta>

      <Tarjeta titulo="Embajadores" idea="Embajadores cultivadores" texto="Cultivadores reconocidos documentan un ciclo completo con Holistic y ganan comisión por su código." accion={<button type="button" className="btn ghost sm" onClick={() => toast("Invitación enviada al nuevo embajador")}>Sumar embajador</button>}>
        <table>
          <tbody>
            {[["Embajador Córdoba", "HOLI-CBA", 84], ["Embajadora Rosario", "HOLI-ROS", 61], ["Embajador Mendoza", "HOLI-MZA", 37]].map(([n, c, v]) => (
              <tr key={c as string}><td style={{ padding: "5px 4px" }}>{n}<div className="tiny muted mono">{c}</div></td><td className="mono" style={{ padding: "5px 4px", textAlign: "right" }}>{v} ventas<div className="tiny ok-text">{money((v as number) * 2100)}</div></td></tr>
            ))}
          </tbody>
        </table>
      </Tarjeta>

      <Tarjeta titulo="Garantía de resultado" idea="Garantía de resultado" texto="Si seguís el plan y no ves diferencia, te devolvemos el dinero, con condiciones claras.">
        <ul className="small" style={{ margin: 0, paddingLeft: 16 }}>
          <li>Plan seguido en la app con fotos semanales</li>
          <li>Ciclo completo con una sola línea</li>
          <li>Reclamo hasta 30 días después de cosechar</li>
        </ul>
        <div className="row between small" style={{ marginTop: 8 }}><span className="muted">Pedidos que la usan</span><b className="mono">1,2%</b></div>
      </Tarjeta>

      <Tarjeta titulo="Copa Holistic" idea="Copa Holistic" texto="Competencia anual de cultivo con categorías por línea y premios en productos y equipamiento.">
        <BarsH rows={[{ label: "Categoría Pro", value: 64, color: LINEA_INFO.Pro.color }, { label: "Categoría Race", value: 48, color: LINEA_INFO.Race.color }, { label: "Categoría Elite", value: 27, color: LINEA_INFO.Elite.color }]} unit=" inscriptos" height={7} />
        <div className="tiny muted" style={{ marginTop: 6 }}>Cierre de inscripción: 15 de marzo · jurado con datos de sensores</div>
      </Tarjeta>

      <Tarjeta titulo="Muestras en cada retiro" idea="Muestras en cada compra del club" texto="Los socios del club que cultivan en casa reciben un sobre de 25 g de Línea Pro para probar.">
        <div className="row between"><span className="small muted">Sobres entregados en noviembre</span><span className={s.bigNum}>{conSobre.size}</span></div>
        <div className="row between small"><span className="muted">Retiros de hoy en el club</span><b className="mono">{hoyRet}</b></div>
        <div className="row between small"><span className="muted">Después compraron Pro (ejemplo)</span><b className="mono ok-text">38%</b></div>
      </Tarjeta>

      <Tarjeta titulo="Un ciclo en vivo" idea="Contenido de “un ciclo en vivo”" texto="Una carpa transmitida en redes de semilla a cosecha, con los datos de sensores a la vista.">
        <div className="row between"><span className={s.live}>EN VIVO</span><span className="small muted">{vivo.nombre} · {vivo.plan}</span></div>
        <div className="row between small" style={{ margin: "6px 0" }}><span>{fmt(vivo.t, 1)} °C</span><span>{vivo.h}% HR</span><span>pH {fmt(vivo.ph, 1)}</span><span>EC {fmt(vivo.ec, 1)}</span></div>
        <Spark values={historial[vivo.id]?.t ?? []} color="#217fae" height={34} />
      </Tarjeta>

      <Tarjeta titulo="Venta B2B a clubes" idea="Venta B2B a clubes y cultivadores solidarios" texto="Paquetes por volumen para otras ONG, con plan de nutrición y seguimiento agronómico incluido.">
        <div className="stack tight small">
          {[["Hasta 30 plantas", 420000], ["Hasta 100 plantas", 1190000], ["Más de 100", 0]].map(([n, p]) => (
            <div key={n as string} className="row between nowrap"><span>{n} · por ciclo</span><b className="mono">{p ? money(p as number) : "A medida"}</b></div>
          ))}
        </div>
        <div className="tiny muted" style={{ marginTop: 6 }}>Incluye plan por sala, visita del agrónomo y reportes. Precios de ejemplo.</div>
      </Tarjeta>

      <Tarjeta titulo="Etiqueta con QR" idea="Etiqueta con QR a la guía" texto="Cada envase lleva un QR a la guía de dosis, el plan de cultivo y el asistente por WhatsApp.">
        <div className="row nowrap" style={{ gap: 12 }}>
          <QR value="https://holistic.example/guia/pro-flora?lote=HF-2611-07" size={84} />
          <div className="small">
            <b>Pro Flora 100 g</b>
            <div className="tiny muted">Lote HF-2611-07</div>
            <div className="tiny">Guía de dosis · plan · WhatsApp</div>
            <div className="tiny muted">QR de ejemplo</div>
          </div>
        </div>
      </Tarjeta>
    </div>
  );
}

/* =========================================================================
   Pestaña completa
   ========================================================================= */

export default function Comercializacion() {
  const [semana, setSemana] = useState(10);
  return (
    <>
      <AlertBox title="Publicidad comparativa solo con datos" tone="warn">
        Promesas como &quot;la mitad del tiempo de cultivo&quot; se publican solo con los datos de los ensayos que las respalden: la publicidad comparativa sin pruebas puede traer reclamos de otras marcas. Todo lo que ves acá es una simulación con datos de ejemplo.
      </AlertBox>
      <div className="mt">
        <Comparador semana={semana} setSemana={setSemana} />
      </div>
      <Ensayo onVer3D={setSemana} />
      <div className="grid g2 mt">
        <PrecioLitro />
        <Suscripcion modo="marca" />
      </div>
      <Aliados />
      <div className="grid g2 mt">
        <PlanGratis />
        <Remarketing />
      </div>
      <div className="mt">
        <Tarjetas />
      </div>
    </>
  );
}
