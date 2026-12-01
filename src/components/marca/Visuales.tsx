"use client";

// Ilustraciones en SVG propio para el área Marca: planta 2D (fotos del ensayo
// y respaldo del 3D), hoja para el diagnóstico, foto de cosecha y un gráfico
// de dos series.

import { useId } from "react";
import { PLANTA, estadoPlanta, type Sintoma, type Variante } from "@/lib/data/marca";
import { clamp, fmt, seeded } from "@/lib/format";

/** Mezcla dos colores hex (t = 0 devuelve a, t = 1 devuelve b). */
export function mezclar(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const k = clamp(t, 0, 1);
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, "0")).join("");
}

/** Redondeo para atributos SVG: evita diferencias de coma flotante entre servidor y navegador. */
const f2 = (n: number) => Math.round(n * 100) / 100;

const suave = (x: number) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

function Abanico({ x, y, angulo, largo, color, folios = 5 }: { x: number; y: number; angulo: number; largo: number; color: string; folios?: 5 | 7 }) {
  if (largo < 0.6) return null;
  const angs = folios === 7 ? [-78, -52, -26, 0, 26, 52, 78] : [-56, -28, 0, 28, 56];
  const esc = folios === 7 ? [0.4, 0.66, 0.88, 1, 0.88, 0.66, 0.4] : [0.55, 0.82, 1, 0.82, 0.55];
  const borde = mezclar(color, "#000000", 0.35);
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angulo.toFixed(1)})`}>
      {angs.map((a, i) => {
        const l = largo * esc[i];
        return <ellipse key={a} cx={f2(l / 2)} cy={0} rx={f2(l / 2)} ry={f2(Math.max(0.4, l * 0.075))} transform={`rotate(${a})`} fill={color} stroke={borde} strokeWidth=".3" />;
      })}
    </g>
  );
}

/** Planta dibujada con el mismo modelo de crecimiento que el comparador 3D.
 *  `ancho` amplía el lienzo hacia los costados (para fotos más apaisadas). */
export function Planta2D({ variante, semana, className, ancho = 0 }: { variante: Variante; semana: number; className?: string; ancho?: number }) {
  const e = estadoPlanta(variante, semana);
  const p = PLANTA[variante];
  const base = 128;
  const k = 46;
  const cx = 60;
  const topeTallo = base - e.tallo * k;
  const tallo = "#5f8a4f";
  // Contorno de los cogollos: son casi blancos y sobre el fondo claro de la foto se perderían
  const bordeCogollo = mezclar(p.cogolloColor, "#000000", 0.32);
  return (
    <svg viewBox={`${-ancho} 0 ${120 + ancho * 2} 150`} className={className} role="img" aria-label={`Planta ${variante === "holistic" ? "con Holistic" : "genérica"}, semana ${Math.round(semana)}`}>
      <ellipse cx={cx} cy={base + 19} rx={34} ry={3} fill="#000" opacity=".14" />
      {e.tallo > 0 && <line x1={cx} y1={base} x2={cx} y2={f2(topeTallo)} stroke={tallo} strokeWidth={f2(0.8 + Math.min(1, e.tallo / 1.5) * 1.8)} strokeLinecap="round" />}
      {e.nodos.map((n, i) => {
        const y = base - n.y * k;
        const caida = -58 + 72 * suave(n.edad / 2.5);
        const color = mezclar(p.hojaColor, "#c9b25a", n.amarillo);
        const oscuro = mezclar(color, "#000000", 0.25);
        const largo = n.hoja * 21;
        const pec = 2 + 6 * n.hoja;
        const rad = (caida * Math.PI) / 180;
        const dx = Math.cos(rad) * pec;
        const dy = Math.sin(rad) * pec;
        // Filotaxis: un par de hojas a los costados y el siguiente hacia adelante y atrás (se ve corto)
        const frente = i % 2 === 1;
        const lado = i % 4 < 2 ? 1 : -1;
        const largoRama = 24 * n.rama;
        const rx = cx + lado * largoRama * 0.6;
        const ry = y - largoRama * 0.7;
        return (
          <g key={i}>
            {n.rama > 0.05 && (
              <>
                <line x1={cx} y1={f2(y)} x2={f2(rx)} y2={f2(ry)} stroke={tallo} strokeWidth={0.9} strokeLinecap="round" />
                <Abanico x={rx} y={ry} angulo={lado > 0 ? -55 : -125} largo={n.hoja * 11 * n.rama} color={oscuro} />
                {n.cogollo > 0.02 && <ellipse cx={f2(rx)} cy={f2(ry - 1.5)} rx={f2(n.cogollo * 2.6)} ry={f2(n.cogollo * 3.8)} fill={p.cogolloColor} stroke={bordeCogollo} strokeWidth=".35" />}
              </>
            )}
            {frente ? (
              <>
                <Abanico x={cx} y={y} angulo={caida - 25} largo={largo * 0.42} color={oscuro} folios={7} />
                <Abanico x={cx} y={y} angulo={205 - caida} largo={largo * 0.5} color={color} folios={7} />
              </>
            ) : (
              <>
                <line x1={cx} y1={f2(y)} x2={f2(cx + dx)} y2={f2(y + dy)} stroke={tallo} strokeWidth=".7" />
                <line x1={cx} y1={f2(y)} x2={f2(cx - dx)} y2={f2(y + dy)} stroke={tallo} strokeWidth=".7" />
                <Abanico x={cx + dx} y={y + dy} angulo={caida} largo={largo} color={color} folios={7} />
                <Abanico x={cx - dx} y={y + dy} angulo={180 - caida} largo={largo * 0.92} color={oscuro} folios={7} />
              </>
            )}
            {n.cogollo > 0.02 && <ellipse cx={cx} cy={f2(y - 2)} rx={f2(n.cogollo * 3.2)} ry={f2(n.cogollo * 4.8)} fill={p.cogolloColor} stroke={bordeCogollo} strokeWidth=".35" />}
          </g>
        );
      })}
      {e.cola > 0.05 && <ellipse cx={cx} cy={f2(topeTallo - (e.cola * k) / 2)} rx={f2(2.2 + e.flor * 2.8 * p.cogollo)} ry={f2((e.cola * k) / 2 + 2)} fill={p.cogolloColor} stroke={bordeCogollo} strokeWidth=".4" />}
      <path d={`M37 ${base} L83 ${base} L78 ${base + 19} L42 ${base + 19} Z`} fill="#1b1e1d" stroke="#2c302e" />
      <rect x="37" y={base} width="46" height="3.5" fill={variante === "holistic" ? "#258a4e" : "#6b706d"} />
      <rect x="39" y={base - 1.5} width="42" height="2" fill="#3a2a1e" />
    </svg>
  );
}

/** Hoja de ejemplo para el diagnóstico por foto. */
export function HojaFoto({ sintoma, className }: { sintoma: Sintoma; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const base = sintoma === "nitrogeno" ? "#b9c25a" : sintoma === "calmag" ? "#4f9e5f" : "#3fae68";
  const punta = sintoma === "exceso" ? "#7a4a22" : sintoma === "nitrogeno" ? "#d9cf6a" : base;
  const angs = [-72, -48, -24, 0, 24, 48, 72];
  const esc = [0.42, 0.66, 0.88, 1, 0.88, 0.66, 0.42];
  const r = seeded(sintoma.length * 97);
  // Contorno de los foliolos para que la hoja se recorte sobre el fondo claro
  const borde = mezclar(base, "#000000", 0.3);
  return (
    <svg viewBox="0 0 120 100" className={className} role="img" aria-label="Foto de ejemplo de una hoja">
      <defs>
        <linearGradient id={`lf${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={base} />
          <stop offset={sintoma === "exceso" ? "0.78" : "0.6"} stopColor={base} />
          <stop offset="1" stopColor={punta} />
        </linearGradient>
      </defs>
      {/* Fondo de estudio claro y plano */}
      <rect width="120" height="100" fill="var(--menta)" />
      <line x1="60" y1="98" x2="60" y2="82" stroke="#5f8a4f" strokeWidth="2" />
      <g transform="translate(60 82)">
        {angs.map((a, i) => {
          const l = 62 * esc[i];
          return (
            <g key={a} transform={`rotate(${a - 90})`}>
              <ellipse cx={f2(l / 2)} cy={0} rx={f2(l / 2)} ry={f2(l * 0.12)} fill={`url(#lf${uid})`} stroke={borde} strokeWidth=".4" />
              <line x1={2} y1={0} x2={f2(l - 2)} y2={0} stroke="#000" strokeOpacity=".18" strokeWidth=".6" />
              {sintoma === "calmag" &&
                [0.35, 0.55, 0.72].map((f) => <circle key={f} cx={f2(l * f)} cy={f2((r() - 0.5) * l * 0.1)} r={f2(1 + r() * 1.6)} fill="#a8642b" opacity=".9" />)}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** "Foto" de cosecha generada para las reseñas. */
export function FotoCosecha({ color, semilla, className }: { color: string; semilla: number; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const r = seeded(semilla);
  // Cola acostada en diagonal: muchos cálices chicos, hojitas de azúcar, pistilos y tricomas
  const largo = 74;
  const punto = (t: number, abre: number) => {
    const ancho = 15 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)) + 3;
    const off = (r() - 0.5) * 2 * ancho * abre;
    return { x: 22 + t * largo * 0.95 + off * 0.35, y: 64 - t * largo * 0.42 + off };
  };
  const calices = Array.from({ length: 46 }, (_, i) => {
    const p = punto(i / 45, 0.85);
    return { x: f2(p.x), y: f2(p.y), rx: f2(3.2 + r() * 2.6), ry: f2(4.2 + r() * 2.8), rot: Math.round(r() * 180) };
  });
  const hojitas = Array.from({ length: 9 }, (_, i) => {
    const p = punto(0.1 + (i / 8) * 0.8, 1.25);
    return { x: f2(p.x), y: f2(p.y), rot: Math.round(-40 + r() * 260), l: f2(7 + r() * 6) };
  });
  const pistilos = Array.from({ length: 22 }, () => {
    const p = punto(r(), 0.9);
    return { x: f2(p.x), y: f2(p.y), dx: f2((r() - 0.5) * 7), dy: f2(-2 - r() * 4) };
  });
  const tric = Array.from({ length: 70 }, () => {
    const p = punto(r(), 0.8);
    return { x: f2(p.x), y: f2(p.y) };
  });
  const verde = mezclar("#6f9d55", color, 0.22);
  return (
    <svg viewBox="0 0 120 90" className={className} role="img" aria-label="Foto de cosecha de ejemplo">
      <defs>
        <radialGradient id={`c${uid}`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor={mezclar(verde, "#ffffff", 0.45)} />
          <stop offset="1" stopColor={mezclar(verde, "#1c2a18", 0.35)} />
        </radialGradient>
      </defs>
      {/* Fondo de estudio claro y plano */}
      <rect width="120" height="90" fill="var(--panel-2)" />
      <ellipse cx="62" cy="74" rx="44" ry="5" fill="#000" opacity=".12" />
      <path d="M14 70 Q 19 67 24 64" stroke="#5f7a45" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {hojitas.map((h, i) => (
        <ellipse key={`h${i}`} cx={h.x} cy={h.y} rx={h.l} ry={f2(h.l * 0.22)} transform={`rotate(${h.rot} ${h.x} ${h.y}) translate(${f2(h.l * 0.6)} 0)`} fill={mezclar("#3d6131", color, 0.12)} />
      ))}
      {calices.map((c, i) => <ellipse key={i} cx={c.x} cy={c.y} rx={c.rx} ry={c.ry} transform={`rotate(${c.rot} ${c.x} ${c.y})`} fill={`url(#c${uid})`} stroke="#1c2a18" strokeOpacity=".32" strokeWidth=".4" />)}
      {pistilos.map((p, i) => <path key={`p${i}`} d={`M${p.x} ${p.y} q ${p.dx} ${p.dy} ${f2(p.dx * 1.4)} ${f2(p.dy * 0.4)}`} stroke="#d9823b" strokeWidth=".7" fill="none" />)}
      {tric.map((t, i) => <circle key={`t${i}`} cx={t.x} cy={t.y} r=".55" fill="#ffffff" opacity=".75" />)}
    </svg>
  );
}

/** Gráfico de líneas con varias series y un marcador vertical. */
export function Lineas({ series, marcador, alto = 150, unidad = "", etiquetasX }: { series: { valores: number[]; color: string; nombre: string }[]; marcador?: number; alto?: number; unidad?: string; etiquetasX?: { i: number; t: string }[] }) {
  const W = 340;
  const H = alto;
  const pad = { l: 30, r: 8, t: 8, b: 18 };
  const n = Math.max(...series.map((s) => s.valores.length));
  const max = Math.max(...series.flatMap((s) => s.valores), 1) * 1.08;
  const x = (i: number) => pad.l + (i / Math.max(1, n - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => H - pad.b - (v / max) * (H - pad.t - pad.b);
  const ticks = [0, 0.5, 1].map((f) => Math.round(max * f));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={series.map((s) => s.nombre).join(" contra ")}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={f2(y(t))} y2={f2(y(t))} stroke="var(--line)" />
          <text x={pad.l - 4} y={f2(y(t) + 3)} fontSize="9" fill="var(--muted)" textAnchor="end">{fmt(t)}{unidad}</text>
        </g>
      ))}
      {etiquetasX?.map((e) => <text key={e.i} x={f2(x(e.i))} y={H - 4} fontSize="9" fill="var(--muted)" textAnchor="middle">{e.t}</text>)}
      {series.map((s) => (
        <path key={s.nombre} d={s.valores.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("")} fill="none" stroke={s.color} strokeWidth="2" />
      ))}
      {marcador !== undefined && (
        <g>
          <line x1={f2(x(marcador))} x2={f2(x(marcador))} y1={pad.t} y2={H - pad.b} stroke="var(--fg)" strokeDasharray="3 3" opacity=".6" />
          {series.map((s) => s.valores[marcador] !== undefined && <circle key={s.nombre} cx={f2(x(marcador))} cy={f2(y(s.valores[marcador]))} r="3.5" fill={s.color} stroke="var(--panel)" />)}
        </g>
      )}
    </svg>
  );
}
