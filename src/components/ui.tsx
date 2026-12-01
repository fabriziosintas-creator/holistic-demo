"use client";

// Piezas de interfaz compartidas. Gráficos en SVG propio (sin librerías).

import { QRCodeSVG } from "qrcode.react";
import { useEffect, type ReactNode } from "react";
import { GEN, type GeneticaId } from "@/lib/data";
import { fmt } from "@/lib/format";

export type Tono = "ok" | "warn" | "crit" | "info" | "violeta" | "rosa" | undefined;

export function PageHead({ fase, titulo, lead, children }: { fase: string; titulo: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="row between" style={{ alignItems: "flex-end", marginBottom: 4 }}>
      <div style={{ minWidth: 0, flex: "1 1 420px" }}>
        <span className="demo-flag">Datos de ejemplo</span>
        <div className="phase">{fase}</div>
        {/* Arranque de largada: el título entra a 15° y se endereza; las luces pasan de rojo a verde */}
        <h1 className="titulo-largada" key={titulo}>{titulo}</h1>
        <Semaforo />
        {lead && <p className="lead">{lead}</p>}
      </div>
      {children && <div className="row" style={{ marginBottom: 20 }}>{children}</div>}
    </header>
  );
}

/** Cinco luces de largada que se prenden en rojo y pasan a verde; después sale la línea. */
export function Semaforo({ className }: { className?: string }) {
  return (
    <div className={`semaforo ${className ?? ""}`} aria-hidden="true">
      <i /><i /><i /><i /><i /><b />
    </div>
  );
}

export function Kpi({ lab, val, sub, tone }: { lab: ReactNode; val: ReactNode; sub?: ReactNode; tone?: Tono }) {
  const color = tone === "ok" ? "var(--ok)" : tone === "warn" ? "var(--warn)" : tone === "crit" ? "var(--crit)" : tone === "info" ? "var(--info)" : undefined;
  return (
    <div className="card kpi">
      <div className="lab">{lab}</div>
      <div className="val" style={{ color }}>{val}</div>
      {sub && <div className="sub">{sub}</div>}
    </div>
  );
}

export function Pill({ tone, children }: { tone?: Tono; children: ReactNode }) {
  return <span className={`pill ${tone ?? ""}`}>{children}</span>;
}

export function AlertBox({ tone, title, children, action }: { tone?: "ok" | "warn" | "crit" | "info"; title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className={`alert ${tone === "warn" ? "" : tone ?? ""}`}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <b>{title}</b>
        {children && <span>{children}</span>}
      </div>
      {action}
    </div>
  );
}

export function Bar({ value, max = 100, color, width }: { value: number; max?: number; color?: string; width?: number | string }) {
  // Redondeado: los decimales largos en style causan diferencias de hidratación.
  const p = Math.round(Math.max(0, Math.min(100, (value / (max || 1)) * 100)) * 10) / 10;
  return (
    <div className="bar" style={{ width }}>
      <i style={{ width: `${p}%`, background: color }} />
    </div>
  );
}

export function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return <button type="button" className={`sw ${on ? "on" : ""}`} aria-pressed={on} aria-label={label} onClick={onClick} />;
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} className={`tab ${value === t.id ? "on" : ""}`} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" style={wide ? { width: "min(900px, 100%)" } : undefined} onClick={(e) => e.stopPropagation()}>
        <div className="card-head">
          <h2>{title}</h2>
          <button type="button" className="btn ghost sm" onClick={onClose}>Cerrar</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Código QR real y escaneable (fondo blanco para que lo lea cualquier celular). */
export function QR({ value, size = 140 }: { value: string; size?: number }) {
  return (
    <div style={{ background: "#fff", padding: 8, borderRadius: 8, display: "inline-block", lineHeight: 0 }}>
      <QRCodeSVG value={value} size={size} bgColor="#ffffff" fgColor="#0b0c0b" level="M" />
    </div>
  );
}

export function GenTag({ gen }: { gen: GeneticaId }) {
  const g = GEN[gen];
  // Muestra de color + nombre en tinta: se lee bien sobre claro con cualquier genética.
  return <span className="tag"><i style={{ background: g.color }} />{g.nombre}</span>;
}

export function GenDot({ gen }: { gen: GeneticaId }) {
  return <span className="swatch" style={{ background: GEN[gen].color }} />;
}

/** Gráfico de radar (huella de terpenos, perfiles). */
export function Radar({ axes, color = "#258a4e", size = 240, compare }: { axes: { label: string; value: number; max: number }[]; color?: string; size?: number; compare?: { values: number[]; color: string } }) {
  const c = size / 2;
  const R = size / 2 - 42;
  const n = axes.length;
  const pt = (i: number, f: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [c + Math.cos(a) * R * f, c + Math.sin(a) * R * f];
  };
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, Math.min(1, v / (axes[i].max || 1))).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label="Gráfico de radar">
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon key={f} points={axes.map((_, i) => pt(i, f).join(",")).join(" ")} fill="none" stroke="var(--line-2)" strokeWidth="1" />
      ))}
      {axes.map((a, i) => {
        const [x, y] = pt(i, 1);
        const [lx, ly] = pt(i, 1.22);
        return (
          <g key={a.label}>
            <line x1={c} y1={c} x2={x} y2={y} stroke="var(--line)" />
            <text x={lx} y={ly} fill="var(--muted)" fontSize="10.5" textAnchor="middle" dominantBaseline="middle">{a.label}</text>
          </g>
        );
      })}
      {compare && <polygon points={poly(compare.values)} fill={compare.color} fillOpacity=".12" stroke={compare.color} strokeDasharray="4 3" strokeWidth="1.5" />}
      <polygon points={poly(axes.map((a) => a.value))} fill={color} fillOpacity=".25" stroke={color} strokeWidth="2" />
    </svg>
  );
}

/** Barras horizontales con etiqueta y valor. */
export function BarsH({ rows, max, unit = "", height = 10 }: { rows: { label: ReactNode; value: number; color?: string; note?: ReactNode }[]; max?: number; unit?: string; height?: number }) {
  const m = max ?? Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="stack tight">
      {rows.map((r, i) => (
        <div key={i}>
          <div className="row between small" style={{ marginBottom: 3 }}>
            <span>{r.label}</span>
            <span className="mono">{fmt(r.value)}{unit}{r.note && <span className="muted"> · {r.note}</span>}</span>
          </div>
          <div className="bar" style={{ height }}>
            <i style={{ width: `${Math.round(Math.max(0, Math.min(100, (r.value / m) * 100)) * 10) / 10}%`, background: r.color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Línea simple para series cortas (sensores, tendencias). */
export function Spark({ values, color = "#258a4e", width = 160, height = 40, min, max, band }: { values: number[]; color?: string; width?: number; height?: number; min?: number; max?: number; band?: [number, number] }) {
  if (values.length < 2) return null;
  const lo = min ?? Math.min(...values, band?.[0] ?? Infinity);
  const hi = max ?? Math.max(...values, band?.[1] ?? -Infinity);
  const span = hi - lo || 1;
  const x = (i: number) => (i / (values.length - 1)) * width;
  const y = (v: number) => height - 2 - ((v - lo) / span) * (height - 4);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} preserveAspectRatio="none" role="img" aria-label="Tendencia">
      {band && <rect x="0" y={y(band[1])} width={width} height={Math.max(0, y(band[0]) - y(band[1]))} fill="var(--verde)" opacity=".08" />}
      <path d={d} fill="none" stroke={color} strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Columnas verticales (series por mes). */
export function Columns({ data, height = 160, unit = "", color = "#217fae", format }: { data: { label: string; value: number; color?: string }[]; height?: number; unit?: string; color?: string; format?: (v: number) => string }) {
  const m = Math.max(...data.map((d) => d.value), 1);
  // En HTML (no SVG estirado) para que el texto no se deforme en contenedores anchos.
  return (
    <div role="img" aria-label="Gráfico de columnas" style={{ display: "flex", alignItems: "flex-end", gap: 6, height }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, minWidth: 0, height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", gap: 4 }}>
          <span className="mono" style={{ fontSize: 10.5, whiteSpace: "nowrap" }}>{format ? format(d.value) : fmt(d.value) + unit}</span>
          <div style={{ width: "64%", height: Math.max(2, (d.value / m) * (height - 44)), background: d.color ?? color, opacity: 0.85, borderRadius: "3px 3px 0 0" }} />
          <span className="muted" style={{ fontSize: 11, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Dona para distribuciones. */
export function Donut({ data, size = 140, center, sub }: { data: { label: string; value: number; color: string }[]; size?: number; center?: ReactNode; sub?: ReactNode }) {
  const tot = data.reduce((a, d) => a + d.value, 0) || 1;
  const R = size / 2 - 16;
  const C = 2 * Math.PI * R;
  const lens = data.map((d) => (d.value / tot) * C);
  const offsets = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <div className="row" style={{ gap: 18, alignItems: "center" }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label="Distribución">
        {data.map((d, i) => (
          <circle key={d.label} r={R} cx={size / 2} cy={size / 2} fill="none" stroke={d.color} strokeWidth="18" strokeDasharray={`${Math.max(0, lens[i] - 2)} ${C - lens[i] + 2}`} strokeDashoffset={-offsets[i]} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        ))}
        {center && <text x={size / 2} y={size / 2 - 3} textAnchor="middle" fill="var(--fg)" fontSize="17" fontWeight="700">{center}</text>}
        {sub && <text x={size / 2} y={size / 2 + 15} textAnchor="middle" fill="var(--muted)" fontSize="10">{sub}</text>}
      </svg>
      <div className="stack tight" style={{ minWidth: 0 }}>
        {[...data].sort((a, b) => b.value - a.value).map((d) => (
          <div key={d.label} className="legend"><span><i style={{ background: d.color }} />{d.label} · {Math.round((d.value / tot) * 100)}%</span></div>
        ))}
      </div>
    </div>
  );
}

/** Etiqueta de "idea" del catálogo, para mostrar qué idea del documento implementa cada bloque. */
export function IdeaTag({ children }: { children: ReactNode }) {
  // Estrella dibujada con el trazo del set propio (1.75, puntas rectas), no un carácter.
  return (
    <span className="pill violeta" title="Idea del documento de 160 ideas o de fertilizantes">
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="miter" aria-hidden="true">
        <path d="M12 2.8l2.8 6 6.4.7-4.8 4.4 1.3 6.4L12 17l-5.7 3.3 1.3-6.4-4.8-4.4 6.4-.7z" />
      </svg>
      {children}
    </span>
  );
}
