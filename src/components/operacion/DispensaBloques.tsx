"use client";

// Bloques de la dispensa: pre-armado, turnos, stock mínimo, inventario cíclico,
// control de curado, punto offline y vista de vitrina.

import Link from "next/link";
import { useState } from "react";
import { GEN, GENETICAS_DISPONIBLES, PROYECCION, type GeneticaId } from "@/lib/data";
import {
  CURADO, INVENTARIO_CICLICO, PROXIMA_COSECHA, RESERVAS_HOY, TURNOS_HOY, UMBRAL_STOCK, estadoVitrina, type Reserva,
} from "@/lib/data/operacion";
import { HOY, dias, fechaDiaMes, fmt } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Bandera } from "@/components/carrera";
import { Icono } from "@/components/Icono";
import { BarraLiquida } from "@/components/marca2/Instrumentos";
import { IdeaTag, Spark, Toggle } from "@/components/ui";
import type { ItemCola } from "./RetiroExpress";
import s from "./operacion.module.css";

/* ---------- Pre-armado de pedidos ---------- */
export function PreArmado({ onCargar }: { onCargar: (r: Reserva) => void }) {
  const { socio, lotes, retiros, validarRetiro } = useStore();
  const [listos, setListos] = useState<Record<string, boolean>>({ RV1: true, RV2: true });

  const filas = RESERVAS_HOY.map((r) => {
    const so = socio(r.socio);
    const entregado = retiros.some((x) => x.fecha === HOY && x.socio === r.socio && !x.anulado && x.gen === r.gen);
    const falla = entregado ? undefined : validarRetiro(r.socio, r.gen, r.gramos).find((c) => !c.ok);
    const lote = lotes.filter((l) => l.gen === r.gen && l.estado === "Disponible" && l.stock > 0).sort((a, b) => (a.envasado ?? "").localeCompare(b.envasado ?? ""))[0];
    return { r, so, entregado, falla, lote };
  });
  const preparables = filas.filter((f) => !f.falla && !f.entregado);
  const hechos = preparables.filter((f) => listos[f.r.id]).length;

  return (
    <section className="card etq">
      <div className="card-head">
        <h2>Pre-armado de pedidos</h2>
        <IdeaTag>Pre-armado de pedidos</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>
        Las reservas del día arman la lista de preparación. {hechos} de {preparables.length} frascos listos antes de que llegue el socio.
      </p>
      {/* Los frascos listos llenan el tubo, como el líquido del bidón */}
      <div className={s.pickProg}>
        <BarraLiquida valor={preparables.length ? hechos / preparables.length : 1} titulo={`${hechos} de ${preparables.length} frascos listos`} alto={12} />
        <span className="mono">{hechos}/{preparables.length}</span>
      </div>
      <div>
        {filas.map(({ r, so, entregado, falla, lote }) => (
          <div key={r.id} className={`${s.pick} ${listos[r.id] || entregado ? s.done : ""}`}>
            <input
              type="checkbox"
              checked={entregado || !!listos[r.id]}
              disabled={entregado || !!falla}
              onChange={(e) => setListos({ ...listos, [r.id]: e.target.checked })}
              aria-label={`Preparado ${so?.nombre}`}
            />
            <span className={s.pickHora}>{r.franja}</span>
            <div className={s.pickTxt}>
              <div className="small">
                <b>{so?.nombre}</b> · <span className="swatch" style={{ background: GEN[r.gen].color }} />{GEN[r.gen].nombre} <span className="mono">{r.gramos} g</span>
              </div>
              <div className="tiny muted">
                {entregado ? "Entregado hoy" : falla ? <span className={s.pickNo}><Bandera tipo="roja" size={13} />No preparar: {falla.texto.toLowerCase()}</span> : <>Frasco de {r.gramos} g del lote <span className="mono">{lote?.id ?? "—"}</span></>}
                {r.nota && ` · ${r.nota}`}
              </div>
            </div>
            {entregado ? (
              <span className="pill ok">Entregado</span>
            ) : (
              <button type="button" className="btn ghost sm" onClick={() => onCargar(r)}>Atender</button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- Turnos ---------- */
export function Turnos() {
  const { socio } = useStore();
  const [sel, setSel] = useState("18:00");
  const t = TURNOS_HOY.find((x) => x.hora === sel)!;
  const reservas = RESERVAS_HOY.filter((r) => r.franja === sel);
  const otros = Math.max(0, t.ocupados - reservas.length);
  const total = TURNOS_HOY.reduce((a, x) => a + x.ocupados, 0);

  return (
    <section className="card etq">
      <div className="card-head">
        <h2>Turnos para evitar filas</h2>
        <IdeaTag>Turnos para evitar filas</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>Franjas de 30 minutos con 4 lugares. Hoy hay {total} turnos tomados. Cada socio recibe un recordatorio por WhatsApp una hora antes.</p>
      <div className={s.slots}>
        {TURNOS_HOY.map((x) => (
          <button key={x.hora} type="button" className={`${s.slot} ${sel === x.hora ? s.on : ""} ${x.ocupados >= x.cupo ? s.lleno : ""}`} aria-pressed={sel === x.hora} onClick={() => setSel(x.hora)}>
            <div className={s.slotHora}>{x.hora}</div>
            {/* Cuatro lugares por franja, como las luces de largada */}
            <div className={s.slotDots} aria-hidden="true">
              {Array.from({ length: x.cupo }, (_, i) => <i key={i} className={i < x.ocupados ? s.full : ""} />)}
            </div>
            <div className="tiny muted">{x.ocupados >= x.cupo ? "Completo" : `${x.cupo - x.ocupados} libres`}</div>
          </button>
        ))}
      </div>
      <div className="divider" />
      <div className="small">
        <b className="mono">{sel} h</b> · {t.ocupados} de {t.cupo} lugares
        <div className="stack tight" style={{ marginTop: 6 }}>
          {reservas.map((r) => (
            <div key={r.id} className="row between tiny">
              <span>{socio(r.socio)?.nombre} <span className="muted">#{r.socio}</span></span>
              <span><span className="swatch" style={{ background: GEN[r.gen].color }} />{GEN[r.gen].nombre} {r.gramos} g</span>
            </div>
          ))}
          {otros > 0 && <div className="tiny muted">Y {otros} {otros === 1 ? "socio" : "socios"} que reservaron sin pedido armado.</div>}
          {t.ocupados === 0 && <div className="tiny muted">Franja libre.</div>}
        </div>
      </div>
    </section>
  );
}

/* ---------- Alerta de stock mínimo ---------- */
export function StockMinimo() {
  const { stock, lotes, addAudit, toast } = useStore();
  const [avisados, setAvisados] = useState<Record<string, boolean>>({});
  const filas = GENETICAS_DISPONIBLES.map((g) => {
    const st = stock[g.id];
    const demanda = PROYECCION.find((p) => p.gen === g.id)?.demanda ?? 0;
    const cobertura = demanda ? Math.floor(st / (demanda / 30)) : 99;
    return { g, st, umbral: UMBRAL_STOCK[g.id], cobertura, prox: PROXIMA_COSECHA[g.id] };
  });
  const bajos = filas.filter((f) => f.st < f.umbral);
  const cuarentena = lotes.filter((l) => l.estado === "Cuarentena");

  const avisar = (gen: GeneticaId) => {
    setAvisados({ ...avisados, [gen]: true });
    addAudit("Alerta de stock", `${GEN[gen].nombre} bajo el mínimo (${stock[gen]} g de ${UMBRAL_STOCK[gen]} g). Aviso a cultivo por WhatsApp`);
    toast(`Aviso enviado a cultivo: ${GEN[gen].nombre} bajo el mínimo`);
  };

  return (
    <div className="card">
      <div className="card-head">
        <h2>Stock mínimo por genética</h2>
        <IdeaTag>Alerta de stock mínimo por genética</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>
        {bajos.length ? `${bajos.length} genéticas bajo el mínimo.` : "Todas sobre el mínimo."} La raya blanca es el umbral; la cobertura sale de la demanda de los socios.
      </p>
      <div className="stack">
        {filas.map(({ g, st, umbral, cobertura, prox }) => {
          const bajo = st < umbral;
          const max = Math.max(st, umbral * 2.2, 1);
          return (
            <div key={g.id}>
              <div className="row between small" style={{ marginBottom: 4 }}>
                <span><span className="swatch" style={{ background: g.color }} />{g.nombre}</span>
                <span className="mono">{fmt(st)} g <span className={bajo ? "crit-text" : "muted"}>· {cobertura} días</span></span>
              </div>
              <div className={s.umbral}>
                <i style={{ width: `${Math.min(100, (st / max) * 100)}%`, background: bajo ? "var(--crit)" : g.color }} />
                <b style={{ left: `${(umbral / max) * 100}%` }} />
              </div>
              <div className="row between tiny muted" style={{ marginTop: 4 }}>
                <span>Próxima: {fechaDiaMes(prox.fecha)} · {prox.detalle} (~{fmt(prox.gramos)} g)</span>
                {bajo && (avisados[g.id] ? <span className="ok-text">Cultivo avisado</span> : <button type="button" className="btn ghost sm" onClick={() => avisar(g.id)}>Avisar a cultivo</button>)}
              </div>
            </div>
          );
        })}
      </div>
      {cuarentena.length > 0 && (
        <p className="tiny muted" style={{ margin: "12px 0 0" }}>
          No cuenta {cuarentena.map((l) => `${l.stock} g del lote ${l.id} (${GEN[l.gen].nombre}, en cuarentena)`).join(", ")}.
        </p>
      )}
    </div>
  );
}

/* ---------- Inventario cíclico ---------- */
export function InventarioCiclico() {
  const { lotes, addAudit, toast } = useStore();
  const hoy = INVENTARIO_CICLICO.hoy;
  const lote = lotes.find((l) => l.id === hoy.lote);
  const [contado, setContado] = useState("");
  const [resultado, setResultado] = useState<{ dif: number; sistema: number } | null>(null);
  const sistema = lote?.stock ?? 0;

  const registrar = () => {
    const c = Math.round(+contado);
    if (!contado || Number.isNaN(c)) return;
    const dif = c - sistema;
    setResultado({ dif, sistema });
    addAudit("Inventario cíclico", `${hoy.ubicacion}, lote ${hoy.lote}: sistema ${sistema} g, contado ${c} g (${dif === 0 ? "sin diferencias" : `${dif > 0 ? "+" : ""}${dif} g`})`);
    toast(dif === 0 ? "Conteo registrado: sin diferencias" : `Conteo registrado con ${dif > 0 ? "+" : ""}${dif} g de diferencia. Queda para revisar.`);
  };

  return (
    <div className="card">
      <div className="card-head">
        <h2>Inventario cíclico</h2>
        <IdeaTag>Inventario cíclico</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>Un estante distinto por día, en vez de contar todo una vez por mes.</p>
      <div className="card flat" style={{ padding: 12 }}>
        <div className="tiny muted">Hoy toca contar</div>
        <div className="row between">
          <b>{hoy.ubicacion}</b>
          {lote && <span className="small"><span className="swatch" style={{ background: GEN[lote.gen].color }} />{hoy.lote}</span>}
        </div>
        <div className="small muted">{hoy.frascos} frascos · el sistema dice <span className="mono" style={{ color: "var(--fg)" }}>{sistema} g</span></div>
        <div className="row nowrap" style={{ marginTop: 10, gap: 8 }}>
          <input type="number" min={0} value={contado} onChange={(e) => setContado(e.target.value)} placeholder="Gramos contados" aria-label="Gramos contados" />
          <button type="button" className="btn sm" onClick={registrar} disabled={!contado}>Registrar</button>
          <button type="button" className="btn ghost sm" onClick={() => setContado(String(sistema))} title="Completa con lo que dice el sistema">Igual</button>
        </div>
        {resultado && (
          <p className={`small ${resultado.dif === 0 ? "ok-text" : "warn-text"}`} style={{ margin: "8px 0 0" }}>
            {resultado.dif === 0 ? <span className={s.coincide}><Icono nombre="check" size={14} />Coincide con el sistema.</span> : `Diferencia de ${resultado.dif > 0 ? "+" : ""}${resultado.dif} g contra ${resultado.sistema} g. Queda marcado para revisar.`}
          </p>
        )}
      </div>
      <div className="stack tight small" style={{ marginTop: 10 }}>
        {INVENTARIO_CICLICO.historial.map((h) => (
          <div key={h.fecha} className="row between nowrap tiny">
            <span className="muted mono">{fechaDiaMes(h.fecha)}</span>
            <span style={{ flex: 1, minWidth: 0 }}>{h.lote}: {h.nota}</span>
            <span className={h.diferencia === 0 ? s.coincide : "warn-text mono"}>{h.diferencia === 0 ? <Icono nombre="check" size={14} /> : `${h.diferencia} g`}</span>
          </div>
        ))}
        <div className="tiny muted">Próximos: {INVENTARIO_CICLICO.proximos.map((p) => `${fechaDiaMes(p.fecha)} ${p.lote}`).join(" · ")}</div>
      </div>
    </div>
  );
}

/* ---------- Control de curado ---------- */
export function ControlCurado() {
  const { lotes } = useStore();
  const lote = lotes.find((l) => l.id === CURADO.lote);
  const [lo, hi] = CURADO.objetivo;
  const enObjetivo = CURADO.frascos.filter((f) => f.h >= lo && f.h <= hi).length;
  const listo = lote?.estado === "En curado" ? "2026-12-10" : HOY;

  return (
    <div className="card">
      <div className="card-head">
        <h2>Control de curado</h2>
        <IdeaTag>Control de curado</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>
        Lote <span className="mono">{CURADO.lote}</span> ({lote ? GEN[lote.gen].nombre : "—"}). Sensores de humedad dentro de los frascos, objetivo {lo} a {hi}%.
      </p>
      <div className={s.frascos}>
        {CURADO.frascos.map((f) => {
          const ok = f.h >= lo && f.h <= hi;
          return (
            <div key={f.id} className={s.frasco} style={{ borderColor: ok ? "var(--verde-line)" : "var(--warn-line)" }}>
              <div className={`${s.v} ${ok ? "" : "warn-text"}`}>{f.h}%</div>
              <div className="tiny muted">{f.id}</div>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 10 }}>
        <div className="row between tiny muted"><span>Humedad promedio, últimos 10 días</span><span>{CURADO.tendencia[CURADO.tendencia.length - 1]}%</span></div>
        <Spark values={CURADO.tendencia} band={CURADO.objetivo} color="#217fae" height={36} />
      </div>
      <div className="row between small" style={{ marginTop: 8 }}>
        <span>{enObjetivo} de {CURADO.frascos.length} frascos en rango · listo para entregar en {Math.max(0, dias(listo))} días</span>
        <Link href="/calidad" className="btn ghost sm">Ver en Calidad</Link>
      </div>
    </div>
  );
}

/* ---------- Punto de dispensa offline ---------- */
export function PuntoOffline({ offline, setOffline, cola, sincronizando }: { offline: boolean; setOffline: (v: boolean) => void; cola: ItemCola[]; sincronizando: boolean }) {
  return (
    <div className="card">
      <div className="card-head">
        <h2>Punto de dispensa offline</h2>
        <IdeaTag>Punto de dispensa offline</IdeaTag>
      </div>
      <div className="toggle">
        <span className="small">Simular sin internet</span>
        <Toggle on={offline} onClick={() => setOffline(!offline)} label="Simular sin internet" />
      </div>
      <p className="small muted">
        Si se cae internet, la tablet sigue validando con la última copia del padrón y guarda los retiros. Al volver, sincroniza en orden y descuenta el stock.
      </p>
      <div className="row small">
        {/* Amarilla: se sigue con precaución. Verde: pista libre. */}
        <Bandera tipo={offline || sincronizando ? "amarilla" : "verde"} size={18} />
        <span className={`pill ${offline ? "warn" : "ok"}`}>{offline ? "Sin conexión" : sincronizando ? "Sincronizando…" : "En línea"}</span>
        <span className="muted">{cola.length} {cola.length === 1 ? "retiro" : "retiros"} en cola</span>
      </div>
    </div>
  );
}

/* ---------- Vista de vitrina ---------- */
export function VitrinaCard() {
  const { stock } = useStore();
  return (
    <div className="card">
      <div className="card-head">
        <h2>Vista de vitrina</h2>
        <IdeaTag>Vista de vitrina</IdeaTag>
      </div>
      <div className={`${s.miniTv} oscuro`}>
        <div className="tiny muted mono" style={{ marginBottom: 4 }}>HOY EN LA DISPENSA</div>
        {GENETICAS_DISPONIBLES.map((g) => {
          const e = estadoVitrina(g.id, stock[g.id]);
          return (
            <div key={g.id} className={s.gen}>
              <span className="swatch" style={{ background: g.color }} />
              <span style={{ flex: 1, color: g.color }}>{g.nombre}</span>
              <span className={`tiny ${e.tono}-text`} style={{ fontFamily: "var(--f-body)", textTransform: "none", fontWeight: 500 }}>{e.texto}</span>
            </div>
          );
        })}
      </div>
      <div className="row between" style={{ marginTop: 10 }}>
        <span className="tiny muted">La pantalla de la sede rota sola entre menú, novedades, talleres y avisos.</span>
        <a href="/vitrina" target="_blank" rel="noreferrer" className="btn ghost sm">Abrir vitrina ↗</a>
      </div>
    </div>
  );
}
