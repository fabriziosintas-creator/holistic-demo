// Medallas propias del club (no trofeos de stock): la cinta lleva la franja de
// carrera y baja inclinada a 15°, como la H del isotipo; el disco lleva un
// emblema dibujado a trazo (1,75, terminaciones rectas). Las ganadas se
// estampan al aparecer; las que faltan quedan punteadas, como el lugar vacío
// de un sello en el pasaporte.

import type { CSSProperties } from "react";
import type { Genetica, Nivel } from "@/lib/data";
import s from "./club2.module.css";

export type Emblema = 1 | 2 | 3 | "raiz" | "rodaja" | "gota" | "frutos" | "aroma";

// Emblemas en una caja de 24 x 24 (como los íconos propios), centro en 12,12.
const TRAZOS: Record<Exclude<Emblema, 1 | 2 | 3>, string[]> = {
  // Terrosa: la línea del suelo, el brote arriba y las raíces abajo
  raiz: ["M4 9.5h16", "M12 9.5V4.5", "M12 6.5c1.2-1.7 2.9-2.5 4.8-2.4-.3 2-2 3.1-4.8 2.4z", "M12 9.5V20", "M12 13.2l-4.6 4.6", "M12 13.2l4.6 4.6"],
  // Cítrica: rodaja con gajos
  rodaja: ["M19.5 12a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z", "M12 4.5v15", "M5.5 8.25l13 7.5", "M5.5 15.75l13-7.5"],
  // Dulce: gota de miel con su brillo
  gota: ["M12 3.5s6 6.2 6 10.3a6 6 0 0 1-12 0C6 9.7 12 3.5 12 3.5z", "M9.4 14.4a2.7 2.7 0 0 0 2.6 2.5"],
  // Frutal: dos frutos con el cabo unido
  frutos: ["M11 15.8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z", "M21 15.8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z", "M7 11.8c0-3.6 2-6.2 5-7.8", "M17 11.8c0-3.6-2-6.2-5-7.8"],
  // Skunk: el aroma que sube; va inclinado porque es movimiento
  aroma: ["M7.5 20c-2-2.5 2-4.5 0-7s2-4.5 0-7", "M12.5 20c-2-2.5 2-4.5 0-7s2-4.5 0-7", "M17.5 20c-2-2.5 2-4.5 0-7s2-4.5 0-7"],
};

/** Emblema de cada insignia del pasaporte de sabores. */
export const EMBLEMA_FAMILIA: Record<Genetica["familia"], Emblema> = {
  Terrosa: "raiz",
  Cítrica: "rodaja",
  Dulce: "gota",
  Frutal: "frutos",
  Skunk: "aroma",
};

/** Cada nivel es la marcha en la que va el socio (igual que en su resumen del año). */
export const MEDALLA_NIVEL: Record<Nivel, { marcha: 1 | 2 | 3; color: string }> = {
  Semilla: { marcha: 1, color: "var(--verde)" },
  Planta: { marcha: 2, color: "var(--celeste)" },
  Cosecha: { marcha: 3, color: "var(--violeta)" },
};

export function Medalla({ color, emblema, ganada = true, size = 56, titulo, cinta = true, tinta = "#fff", retraso = 0, className }: {
  /** Color de la línea o del nivel (token CSS o hex). */
  color: string;
  emblema: Emblema;
  ganada?: boolean;
  /** Alto en px (con cinta) o diámetro (sin cinta). */
  size?: number;
  titulo: string;
  /** Sin cinta queda solo el disco: para filas y listas. */
  cinta?: boolean;
  /** Color del emblema sobre el disco (oscuro sobre el dorado). */
  tinta?: string;
  /** Demora del estampado en ms (para que entren de a una). */
  retraso?: number;
  className?: string;
}) {
  const vb = cinta ? "0 0 48 64" : "6 24 36 36";
  const alto = size;
  const ancho = cinta ? (size * 48) / 64 : size;
  const cy = 42;
  const relleno = ganada ? color : "var(--panel-2)";
  const trazo = ganada ? tinta : "var(--muted)";
  return (
    <svg
      viewBox={vb}
      width={ancho}
      height={alto}
      className={`${s.medalla} ${ganada ? s.medallaGanada : ""} ${className ?? ""}`}
      style={{ animationDelay: `${retraso}ms` } as CSSProperties}
      role="img"
      aria-label={titulo}
    >
      {cinta && (
        <g>
          {/* Dos tiras que bajan a 15°, con la franja de carrera al medio */}
          <path d="M29 0h10l-7 26H22z" fill={ganada ? color : "var(--panel-3)"} />
          <path d="M33.6 0h.8l-7 26h-.8z" fill="var(--panel)" opacity={ganada ? 0.75 : 0.5} />
          <path d="M9 0h10l7 26H16z" fill={ganada ? color : "var(--panel-3)"} />
          <path d="M13.6 0h.8l7 26h-.8z" fill="var(--panel)" opacity={ganada ? 0.75 : 0.5} />
          <path d="M9 0h10l7 26H16z" fill="var(--tinta)" opacity={ganada ? 0.18 : 0.06} />
          <rect x="16.5" y="23.5" width="15" height="5" rx="1" fill="var(--fg)" opacity={ganada ? 0.85 : 0.35} />
        </g>
      )}
      {/* Sombra de contacto corta, nítida (como la etiqueta pegada) */}
      {ganada && <circle cx="24" cy={cy + 1.4} r="16.5" fill="rgba(15, 58, 34, .22)" />}
      <circle cx="24" cy={cy} r="16.5" fill={relleno} stroke={ganada ? "rgba(20, 25, 20, .28)" : "var(--line-2)"} strokeWidth="1" strokeDasharray={ganada ? undefined : "2.4 2"} />
      <circle cx="24" cy={cy} r="13.2" fill="none" stroke={ganada ? tinta : "var(--line-2)"} strokeOpacity={ganada ? 0.45 : 1} strokeWidth=".8" />
      {typeof emblema === "number" ? (
        <text x="24" y={cy + 5.6} textAnchor="middle" className={s.medallaNum} fill={trazo}>{emblema}</text>
      ) : (
        <g
          transform={`translate(14 32) scale(.8333)${emblema === "aroma" ? " translate(3.2 0) skewX(-15)" : ""}`}
          fill="none"
          stroke={trazo}
          strokeWidth="2.1"
          strokeLinecap="butt"
          strokeLinejoin="round"
        >
          {TRAZOS[emblema].map((d) => <path key={d} d={d} />)}
        </g>
      )}
    </svg>
  );
}
