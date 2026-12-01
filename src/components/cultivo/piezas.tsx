"use client";

// Piezas chicas compartidas por los módulos de cultivo, calidad y trazabilidad.

import type { ReactNode } from "react";
import { IdeaTag } from "@/components/ui";
import type { EventoLote } from "@/lib/data";
import { fechaCorta, fmt } from "@/lib/format";
import css from "./cultivo.module.css";

export { css };

/** Tarjeta compacta "así funcionaría" para las ideas que se muestran con un ejemplo. */
export function IdeaCard({ idea, titulo, desc, children, className }: { idea: string; titulo?: string; desc: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={`card ${css.concept} ${className ?? ""}`}>
      <div className={css.conceptHead}>
        <div>
          <div className={css.conceptKicker}>Así funcionaría</div>
          <h2>{titulo ?? idea}</h2>
        </div>
        <IdeaTag>{idea}</IdeaTag>
      </div>
      <p className="muted small" style={{ margin: 0 }}>{desc}</p>
      {children}
    </div>
  );
}

/** Cabecera de bloque con título e IdeaTag. */
export function BlockHead({ titulo, idea, children }: { titulo: ReactNode; idea?: string; children?: ReactNode }) {
  return (
    <div className="card-head">
      <h2>{titulo}</h2>
      <div className="row" style={{ gap: 6 }}>
        {children}
        {idea && <IdeaTag>{idea}</IdeaTag>}
      </div>
    </div>
  );
}

const colorPaso = (paso: string) =>
  /cuarentena|recall/i.test(paso) ? "var(--crit)" : /liberado|disponible/i.test(paso) ? "var(--ok)" : /análisis/i.test(paso) ? "var(--violeta)" : /cosecha|secado|envasado/i.test(paso) ? "var(--celeste)" : /dispens/i.test(paso) ? "var(--rosa)" : "var(--verde)";

/** Línea de tiempo de un lote, de la semilla al socio. */
export function LoteTimeline({ eventos, extra }: { eventos: EventoLote[]; extra?: EventoLote[] }) {
  const todos = [...eventos, ...(extra ?? [])].sort((a, b) => a.fecha.localeCompare(b.fecha));
  return (
    <ol className={css.timeline}>
      {todos.map((e, i) => (
        <li key={i}>
          <span className={css.tlDot} style={{ background: colorPaso(e.paso) }} />
          <div className="row between" style={{ gap: 6 }}>
            <b>{e.paso}</b>
            <span className="mono tiny muted">{fechaCorta(e.fecha)}</span>
          </div>
          <div className="small muted">{e.detalle}</div>
          <div className="tiny muted">Responsable: {e.responsable}</div>
        </li>
      ))}
    </ol>
  );
}

/** Las cuatro franjas de la Línea Race (verde, celeste, violeta, rosa). */
export function Franjas({ height = 6 }: { height?: number }) {
  return (
    <div className={css.franjas} style={{ height }}>
      <i style={{ background: "var(--verde)" }} />
      <i style={{ background: "var(--celeste)" }} />
      <i style={{ background: "var(--violeta)" }} />
      <i style={{ background: "var(--rosa)" }} />
    </div>
  );
}

/** Color de texto legible sobre un relleno: tinta oscura sobre ámbar o amarillo, blanco sobre el resto. */
export function tintaSobre(fondo: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(fondo);
  if (!m) return "#fff";
  const lin = (i: number) => {
    const v = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const lum = 0.2126 * lin(0) + 0.7152 * lin(2) + 0.0722 * lin(4);
  return lum > 0.28 ? "#1d1600" : "#fff";
}

/** Sello de calidad Holistic: un círculo de etiqueta verde con las franjas Race. Si el lote no lo cumple, se ve apagado. */
export function Sello({ ok, size = 96 }: { ok: boolean; size?: number }) {
  const c = size / 2;
  const R = size / 2 - 6;
  const C = 2 * Math.PI * R;
  const colores = ["var(--verde)", "var(--celeste)", "var(--violeta)", "var(--rosa)"];
  // Texto sobre la etiqueta verde: crema para la marca, verde claro si está verificado
  const sub = ok ? "#7fd39a" : "rgba(243, 241, 234, .6)";
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={ok ? "Sello de calidad Holistic" : "Sello de calidad pendiente"} style={{ opacity: ok ? 1 : 0.35, flex: "none" }}>
      {colores.map((col, i) => (
        <circle key={col} r={R} cx={c} cy={c} fill="none" stroke={ok ? col : "var(--muted)"} strokeWidth="5" strokeDasharray={`${C / 4 - 4} ${C - C / 4 + 4}`} strokeDashoffset={-(C / 4) * i} transform={`rotate(-90 ${c} ${c})`} />
      ))}
      <circle r={R - 9} cx={c} cy={c} fill="var(--etiqueta)" />
      <text x={c} y={c - size * 0.08} textAnchor="middle" fill="var(--etiqueta-fg)" fontSize={size * 0.135} fontWeight="900" fontStyle="italic" letterSpacing="-.01em" style={{ fontFamily: "var(--f-display)" }}>HOLISTIC</text>
      <text x={c} y={c + size * 0.07} textAnchor="middle" fill={sub} fontSize={size * 0.1} fontWeight="700">{ok ? "CALIDAD" : "EN"}</text>
      <text x={c} y={c + size * 0.2} textAnchor="middle" fill={sub} fontSize={size * 0.1} fontWeight="700">{ok ? "VERIFICADA" : "REVISIÓN"}</text>
    </svg>
  );
}

/** Indicador de valor actual contra la franja objetivo. */
export function Gauge({ value, rango, min, max, color }: { value: number; rango: [number, number]; min: number; max: number; color?: string }) {
  const n = (v: number) => Math.round(Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100)) * 100) / 100;
  const p = (v: number) => `${n(v)}%`;
  const ok = value >= rango[0] && value <= rango[1];
  return (
    <div className={css.gauge} aria-hidden>
      <div className={css.gaugeBand} style={{ left: p(rango[0]), width: `${Math.round((n(rango[1]) - n(rango[0])) * 100) / 100}%` }} />
      <div className={css.gaugeMark} style={{ left: p(value), background: color ?? (ok ? "var(--ok)" : "var(--warn)") }} />
    </div>
  );
}

/** Línea con ejes, franja objetivo y etiquetas (curado, aprendizaje, timelapse). */
export function LineaChart({ values, labels, band, color = "var(--celeste)", height = 170, unit = "", min, max, marcar }: { values: number[]; labels: string[]; band?: [number, number]; color?: string; height?: number; unit?: string; min?: number; max?: number; marcar?: number }) {
  const W = 320;
  const H = height;
  const padL = 30;
  const padB = 20;
  const lo = min ?? Math.floor(Math.min(...values, band?.[0] ?? Infinity) - 1);
  const hi = max ?? Math.ceil(Math.max(...values, band?.[1] ?? -Infinity) + 1);
  const x = (i: number) => padL + (i / Math.max(1, values.length - 1)) * (W - padL - 8);
  const y = (v: number) => 8 + (1 - (v - lo) / (hi - lo || 1)) * (H - padB - 8);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const ticks = [lo, (lo + hi) / 2, hi];
  const paso = Math.max(1, Math.ceil(labels.length / 7));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label="Gráfico de línea">
      {band && <rect x={padL} y={y(band[1])} width={W - padL - 8} height={Math.max(0, y(band[0]) - y(band[1]))} fill="var(--verde)" opacity=".1" />}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={padL} x2={W - 8} y1={y(t)} y2={y(t)} stroke="var(--line)" />
          <text x={padL - 4} y={y(t)} fill="var(--muted)" fontSize="9" textAnchor="end" dominantBaseline="middle">{fmt(t, t % 1 ? 1 : 0)}{unit}</text>
        </g>
      ))}
      <path d={d} fill="none" stroke={color} strokeWidth="2" />
      {values.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r={i === marcar ? 4.5 : 2.2} fill={i === marcar ? "var(--fg)" : color} />
      ))}
      {labels.map((l, i) => (i % paso === 0 || i === labels.length - 1 ? <text key={i} x={x(i)} y={H - 5} fill="var(--muted)" fontSize="9" textAnchor="middle">{l}</text> : null))}
    </svg>
  );
}

/** Barras agrupadas (por ejemplo cosecha proyectada contra demanda). */
export function BarrasDobles({ data, series, height = 200, unit = " g" }: { data: { label: string; a: number; b: number; color: string }[]; series: [string, string]; height?: number; unit?: string }) {
  const W = 360;
  const padB = 34;
  const m = Math.max(...data.flatMap((d) => [d.a, d.b]), 1) * 1.12;
  const w = (W - 10) / data.length;
  const y = (v: number) => (height - padB) * (1 - v / m) + 4;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} role="img" aria-label="Gráfico de barras agrupadas">
        {data.map((d, i) => {
          const x0 = 5 + i * w;
          const bw = w * 0.32;
          const falta = d.a < d.b;
          return (
            <g key={d.label}>
              <rect x={x0 + w * 0.15} y={y(d.a)} width={bw} height={height - padB + 4 - y(d.a)} rx="2" fill={d.color} />
              <rect x={x0 + w * 0.15 + bw + 3} y={y(d.b)} width={bw} height={height - padB + 4 - y(d.b)} rx="2" fill="none" stroke={falta ? "var(--crit)" : "var(--muted)"} strokeWidth="1.5" strokeDasharray="4 3" />
              <text x={x0 + w * 0.15 + bw / 2} y={y(d.a) - 4} fill="var(--fg)" fontSize="9.5" textAnchor="middle">{fmt(d.a)}</text>
              <text x={x0 + w * 0.15 + bw * 1.5 + 3} y={y(d.b) - 4} fill={falta ? "var(--crit)" : "var(--muted)"} fontSize="9.5" textAnchor="middle">{fmt(d.b)}</text>
              <text x={x0 + w / 2} y={height - 18} fill="var(--fg)" fontSize="10" textAnchor="middle">{d.label}</text>
              <text x={x0 + w / 2} y={height - 5} fill={falta ? "var(--crit)" : "var(--ok)"} fontSize="9.5" textAnchor="middle">{falta ? `faltan ${fmt(d.b - d.a)}${unit}` : `sobran ${fmt(d.a - d.b)}${unit}`}</text>
            </g>
          );
        })}
      </svg>
      <div className={css.legendRow}>
        <span><i style={{ background: "var(--verde)" }} />{series[0]} (color de la genética)</span>
        <span><i style={{ border: "1.5px dashed var(--muted)", background: "transparent" }} />{series[1]}</span>
      </div>
    </div>
  );
}
