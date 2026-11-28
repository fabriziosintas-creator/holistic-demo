"use client";

import { useState } from "react";
import { Bar, QR } from "@/components/ui";
import { DEMANDA_MENSUAL, DEPOSITOS, LOTES_FERT, MESES_CORTOS, skuNombre } from "@/lib/data/logistica";
import { dias, fechaCorta, fmt, money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Bloque } from "./Bloque";
import s from "./logistica.module.css";

/* =========================================================================
   Previsión de demanda por temporada
   ========================================================================= */

type LineaPrev = "Todas" | "Pro" | "Elite" | "Race";
const PICO = [8, 9, 10]; // septiembre, octubre, noviembre
/** Meses flojos antes del pico (marzo a agosto) donde se produce de más para stockear. */
const PREVIOS = [2, 3, 4, 5, 6, 7];
const ALTO_BARRAS = 150;
const ALTO_ETIQUETA = 20;

export function PrevisionDemanda() {
  const [linea, setLinea] = useState<LineaPrev>("Todas");
  const [crec, setCrec] = useState(15);
  const base = linea === "Todas"
    ? MESES_CORTOS.map((_, i) => DEMANDA_MENSUAL.Pro[i] + DEMANDA_MENSUAL.Elite[i] + DEMANDA_MENSUAL.Race[i])
    : DEMANDA_MENSUAL[linea];
  const prev = base.map((v) => Math.round(v * (1 + crec / 100)));
  // Capacidad actual: 25% por encima del promedio mensual de 2026
  const capDefecto = Math.round(((base.reduce((a, b) => a + b, 0) / 12) * 1.25) / 50) * 50;
  const [capManual, setCapManual] = useState<Record<string, number>>({});
  const cap = capManual[linea] ?? capDefecto;

  const max = Math.max(...prev, 1);
  const exceso = prev.map((v) => Math.max(0, v - cap));
  const adelantar = exceso.reduce((a, b) => a + b, 0);
  const libres = PREVIOS.reduce((a, i) => a + Math.max(0, cap - prev[i]), 0);
  const pico = prev.indexOf(Math.max(...prev));
  const alcanza = libres >= adelantar;

  return (
    <Bloque
      idea="Previsión de demanda por temporada"
      titulo="Previsión de demanda para la temporada 2027"
      sub="El sistema anticipa el pico de primavera (siembra de exterior) y avisa cuánto producir y stockear antes."
    >
      <div className="grid g3">
        <div>
          <div className="small muted" style={{ marginBottom: 6 }}>Línea</div>
          <div className="chips" role="group" aria-label="Línea">
            {(["Todas", "Pro", "Elite", "Race"] as LineaPrev[]).map((l) => (
              <button key={l} type="button" className={`chip ${linea === l ? "on" : ""}`} onClick={() => setLinea(l)}>{l === "Todas" ? "Todas" : `Línea ${l}`}</button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="prev-crec">Crecimiento esperado: <b style={{ color: "var(--fg)" }}>{crec}%</b></label>
          <input id="prev-crec" type="range" min={0} max={40} value={crec} onChange={(e) => setCrec(+e.target.value)} />
        </div>
        <div>
          <label htmlFor="prev-cap">Capacidad de producción: <b style={{ color: "var(--fg)" }}>{fmt(cap)} u. por mes</b></label>
          <input id="prev-cap" type="range" min={Math.round(capDefecto * 0.6)} max={Math.round(capDefecto * 1.8)} step={50} value={cap} onChange={(e) => setCapManual((x) => ({ ...x, [linea]: +e.target.value }))} />
        </div>
      </div>

      <div className={`${s.chart} mt2`} role="img" aria-label="Unidades previstas por mes">
        {prev.map((v, i) => (
          <div key={i} className={s.colWrap} title={`${MESES_CORTOS[i]}: ${fmt(v)} u.`}>
            <span className={s.colVal}>{fmt(v)}</span>
            <i style={{ height: (v / max) * ALTO_BARRAS, background: v > cap ? "var(--crit)" : PICO.includes(i) ? "var(--verde)" : "var(--celeste)" }} />
            <span className={`${s.colLab} ${PICO.includes(i) ? s.pico : ""}`}>{MESES_CORTOS[i]}</span>
          </div>
        ))}
        {cap < max && (
          <div className={s.capLine} style={{ bottom: ALTO_ETIQUETA + (cap / max) * ALTO_BARRAS }} />
        )}
      </div>
      <div className="legend mt">
        <span><i style={{ background: "#5ec8e8" }} />Mes normal</span>
        <span><i style={{ background: "#5fd38d" }} />Pico de primavera</span>
        <span><i style={{ background: "#f26d5e" }} />Supera la capacidad</span>
        <span><i style={{ background: "none", borderTop: "2px dashed var(--fg)", borderRadius: 0, height: 0, width: 16 }} />Capacidad actual: {fmt(cap)} u. por mes</span>
      </div>

      <div className="grid g3 mt">
        <div className="card flat">
          <div className="small muted">Mes más fuerte</div>
          <div style={{ fontFamily: "var(--f-display)", fontWeight: 700, fontSize: 22 }}>{MESES_CORTOS[pico]} · {fmt(prev[pico])} u.</div>
          <div className="tiny muted">{fmt(prev[pico] / Math.min(...prev), 1)} veces el mes más flojo</div>
        </div>
        <div className="card flat">
          <div className="small muted">Hay que adelantar</div>
          <div style={{ fontFamily: "var(--f-display)", fontWeight: 700, fontSize: 22, color: adelantar ? "var(--warn)" : "var(--ok)" }}>{fmt(adelantar)} u.</div>
          <div className="tiny muted">Lo que pide la primavera por encima de la capacidad</div>
        </div>
        <div className={`alert ${adelantar === 0 ? "ok" : alcanza ? "info" : "crit"}`}>
          <div>
            <b>{adelantar === 0 ? "La capacidad alcanza todo el año" : alcanza ? "Producir de marzo a agosto y stockear" : "No alcanza: sumar un turno de producción"}</b>
            <span>
              {adelantar === 0
                ? "No hace falta adelantar producción con este crecimiento."
                : alcanza
                  ? `Producir ${fmt(Math.ceil(adelantar / PREVIOS.length))} u. extra por mes entre marzo y agosto y mandar el 30% a los depósitos regionales antes del 1 de septiembre.`
                  : `Faltan ${fmt(adelantar - libres)} u.: entre marzo y agosto solo quedan ${fmt(libres)} u. de capacidad libre.`}
            </span>
          </div>
        </div>
      </div>
      <p className="tiny muted" style={{ margin: "10px 0 0" }}>Base: venta real de 2026 en unidades de ejemplo, diciembre estimado.</p>
    </Bloque>
  );
}

/* =========================================================================
   Mini depósitos regionales
   ========================================================================= */

export function MiniDepositos() {
  const [con, setCon] = useState(true);
  return (
    <Bloque
      idea="Mini depósitos regionales"
      titulo="Mini depósitos regionales"
      sub="Stock en Córdoba, Rosario y Mendoza para bajar costos y tiempos de envío."
      accion={
        <div className="chips" role="group" aria-label="Comparar">
          <button type="button" className={`chip ${con ? "on" : ""}`} onClick={() => setCon(true)}>Con depósitos</button>
          <button type="button" className={`chip ${!con ? "on" : ""}`} onClick={() => setCon(false)}>Solo central</button>
        </div>
      }
    >
      <div className={s.depos}>
        {DEPOSITOS.map((d) => {
          const regional = d.id !== "central";
          const off = regional && !con;
          return (
            <div key={d.id} className={`${s.depo} ${off ? s.off : ""}`}>
              <div className="row between">
                <h3>{d.ciudad}</h3>
                <span className={`pill ${off ? "" : "ok"}`}>{off ? "Sin depósito" : `${fmt(d.stock)} u.`}</span>
              </div>
              <div className="row between small" style={{ marginTop: 4 }}>
                <span className="muted">Entrega</span>
                <span>{con ? (regional ? <><span className={s.antes}>{d.plazoAntes}</span><b>{d.plazoAhora}</b></> : <b>{d.plazoAhora}</b>) : <b>{d.plazoAntes}</b>}</span>
              </div>
              <div className="row between small">
                <span className="muted">Envío promedio</span>
                <span className="mono">{con && regional ? <><span className={s.antes}>{money(d.costoAntes)}</span><b className="ok-text">{money(d.costoAhora)}</b></> : money(con ? d.costoAhora : d.costoAntes)}</span>
              </div>
              {!off && (
                <div className="row nowrap small" style={{ marginTop: 6 }}>
                  <span className="muted" style={{ whiteSpace: "nowrap" }}>Cobertura</span>
                  <Bar value={d.cobertura} max={45} color={d.cobertura < 28 ? "var(--warn)" : "var(--verde)"} />
                  <span className="mono">{d.cobertura} d</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="tiny muted" style={{ margin: "10px 0 0" }}>Plazos y costos de ejemplo. Cada depósito se repone solo desde el central cuando baja de 3 semanas de stock.</p>
    </Bloque>
  );
}

/* =========================================================================
   Control de vencimientos FIFO
   ========================================================================= */

export function VencimientosFifo() {
  const { toast, addAudit } = useStore();
  const [promos, setPromos] = useState<string[]>([]);
  const lotes = [...LOTES_FERT].sort((a, b) => a.vence.localeCompare(b.vence));

  const promocionar = (id: string, sku: string) => {
    setPromos((x) => [...x, id]);
    addAudit("Promo por vencimiento", `Lote ${id} (${skuNombre(sku)}): 20% de descuento en la web y aviso a los locales aliados`);
    toast(`Promo del 20% para el lote ${id} publicada en la web y avisada a los aliados`);
  };

  return (
    <Bloque idea="Control de vencimientos FIFO" titulo="Vencimientos: sale primero lo que vence antes" sub="El depósito despacha por orden de vencimiento y avisa qué lotes conviene promocionar.">
      <div className="tablewrap">
        <table>
          <thead><tr><th>Sale</th><th>Lote y producto</th><th>Vence</th><th /></tr></thead>
          <tbody>
            {lotes.map((l, i) => {
              const d = dias(l.vence);
              return (
                <tr key={l.id}>
                  <td className="mono">{i + 1}°</td>
                  <td>
                    {skuNombre(l.sku)}
                    <div className="tiny muted"><span className="mono">{l.id}</span> · {l.unidades} u. · {l.deposito}</div>
                  </td>
                  <td>
                    {fechaCorta(l.vence)}
                    <div className={`tiny ${d < 90 ? "crit-text" : d < 180 ? "warn-text" : "muted"}`}>en {fmt(d)} días</div>
                  </td>
                  <td>
                    {d < 90 ? (
                      promos.includes(l.id) ? <span className="pill ok">En promo</span> : <button type="button" className="btn danger sm" onClick={() => promocionar(l.id, l.sku)}>Promocionar</button>
                    ) : d < 180 ? (
                      <span className="pill warn">Despachar primero</span>
                    ) : (
                      <span className="pill">En orden</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Bloque>
  );
}

/* =========================================================================
   Packaging que protege y vende
   ========================================================================= */

export function Packaging() {
  const botellas = [
    { c: "#5fd38d", h: 62, n: "Race 1" },
    { c: "#5ec8e8", h: 62, n: "Race 2" },
    { c: "#a98bf0", h: 70, n: "Race 3A" },
    { c: "#f28ab8", h: 70, n: "Race 4" },
  ];
  return (
    <Bloque idea="Packaging que protege y vende" titulo="Packaging que protege y vende" sub="Caja con la estética de la marca, separadores para que no se rompan los envases y un QR al plan de cultivo.">
      <div className={s.caja} aria-label="Caja con separadores y QR">
        {botellas.map((b) => (
          <div key={b.n} className={s.celda} title={b.n}>
            <span className={s.botella} style={{ background: b.c, height: b.h }} />
          </div>
        ))}
        <div style={{ textAlign: "center" }}>
          <QR value="Holistic · Tu plan de cultivo semana a semana · caja de suscripción" size={64} />
          <div className="tiny muted">Tu plan</div>
        </div>
      </div>
      <div className="grid g2 mt">
        <div>
          <div className="small muted">Envases rotos por envío</div>
          <div style={{ fontFamily: "var(--f-display)", fontWeight: 700, fontSize: 20 }}><span className={s.antes}>2,4%</span><span className="ok-text">0,4%</span></div>
        </div>
        <div>
          <div className="small muted">Clientes que escanean el QR</div>
          <div style={{ fontFamily: "var(--f-display)", fontWeight: 700, fontSize: 20 }}>38%</div>
        </div>
      </div>
      <p className="tiny muted" style={{ margin: "6px 0 0" }}>Así funcionaría: datos de ejemplo de una prueba con 200 cajas.</p>
    </Bloque>
  );
}
