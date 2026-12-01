"use client";

// Piezas del universo de carreras de la marca (bidón Línea Race):
// banderas para los estados y la caja de cambios "PART 1-4" para las etapas.

import { motion } from "motion/react";
import { useId } from "react";
import type { Sala } from "@/lib/data";

export type TipoBandera = "amarilla" | "roja" | "verde" | "azul" | "cuadros";

export const NOMBRE_BANDERA: Record<TipoBandera, string> = {
  amarilla: "Bandera amarilla: atención",
  roja: "Bandera roja: urgente",
  verde: "Bandera verde: en orden",
  azul: "Bandera azul: para tener en cuenta",
  cuadros: "Bandera a cuadros: resuelto",
};

const RELLENO: Record<Exclude<TipoBandera, "cuadros">, string> = {
  amarilla: "var(--amarilla)",
  roja: "var(--roja)",
  verde: "var(--verde)",
  azul: "var(--azul)",
};

/** Bandera de carrera con el paño ondeado. */
export function Bandera({ tipo, size = 18, className }: { tipo: TipoBandera; size?: number; className?: string }) {
  const id = useId();
  const pat = `cuadros-${id.replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 18 18" width={size} height={size} className={className} role="img" aria-label={NOMBRE_BANDERA[tipo]}>
      {tipo === "cuadros" && (
        <defs>
          <pattern id={pat} width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="4" height="4" fill="#fff" />
            <rect width="2" height="2" fill="#141914" />
            <rect x="2" y="2" width="2" height="2" fill="#141914" />
          </pattern>
        </defs>
      )}
      <path d="M3.2 1.5v15.5" stroke="var(--fg)" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M4 2.4c2.2-1 4.1.6 6.3-.2 1.6-.6 3-.6 4.9 0v7.6c-1.9-.6-3.3-.6-4.9 0-2.2.8-4.1-.8-6.3.2z"
        fill={tipo === "cuadros" ? `url(#${pat})` : RELLENO[tipo]}
        stroke="rgba(20,25,20,.35)"
        strokeWidth=".6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ---------- Caja de cambios ---------- */

export type Marcha = 0 | 1 | 2 | 3 | 4;

// Palanca en H: 1 y 2 arriba, 3 y 4 abajo, punto muerto al medio (como el bidón).
const POS: Record<Marcha, [number, number]> = { 0: [28, 24], 1: [12, 11], 2: [44, 11], 3: [12, 37], 4: [44, 37] };
// Los números van afuera de la palanca, arriba y abajo de cada punta.
const ROTULO: Record<1 | 2 | 3 | 4, [number, number]> = { 1: [12, 5.5], 2: [44, 5.5], 3: [12, 47.5], 4: [44, 47.5] };

export const NOMBRE_MARCHA: Record<Marcha, string> = {
  0: "Punto muerto · sin alimentar",
  1: "Parte 1 · raíz y vegetativo",
  2: "Parte 2 · vegetativo y preflora",
  3: "Parte 3 · floración",
  4: "Parte 4 · engorde final",
};

/** En qué "cambio" del plan va cada sala, como la palanca del bidón. */
export function marchaDeSala(sala: Sala): Marcha {
  const avance = sala.semanasTotal ? sala.semana / sala.semanasTotal : 0;
  if (sala.etapa === "Secado") return 0;
  if (sala.etapa === "Floración") return avance >= 0.8 ? 4 : 3;
  if (sala.etapa === "Vegetativo") return avance > 0.6 ? 2 : 1;
  return 1;
}

/** Palanca en H con la marcha actual marcada. */
export function CajaCambios({ marcha, size = 56, className }: { marcha: Marcha; size?: number; className?: string }) {
  const [x, y] = POS[marcha];
  return (
    <svg viewBox="0 0 56 52" width={size} height={(size * 52) / 56} className={className} role="img" aria-label={NOMBRE_MARCHA[marcha]}>
      <g stroke="var(--line-2)" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M12 11v26M44 11v26M12 24h32" />
      </g>
      {([1, 2, 3, 4] as const).map((m) => (
        <text key={m} x={ROTULO[m][0]} y={ROTULO[m][1] + 2.5} textAnchor="middle" fontSize="7.5" fontWeight="800" fill={m === marcha ? "var(--verde)" : "var(--muted)"}>
          {m}
        </text>
      ))}
      {/* Cambio de marcha: sale de punto muerto, recorre la H y entra con un "clac" (rebote corto).
          key = marcha: cada cambio vuelve a hacer el recorrido. */}
      <motion.g
        key={marcha}
        initial={{ x: POS[0][0], y: POS[0][1] }}
        animate={{ x: [POS[0][0], x, x], y: [POS[0][1], POS[0][1], y] }}
        transition={{ duration: 0.62, times: [0, 0.42, 1], ease: ["easeInOut", [0.3, 1.7, 0.5, 1]], delay: 0.25 }}
      >
        <circle r="7.5" fill={marcha === 0 ? "var(--panel)" : "var(--verde)"} stroke={marcha === 0 ? "var(--muted)" : "var(--etiqueta)"} strokeWidth="1.2" />
        <text y="3.4" textAnchor="middle" fontSize="9.5" fontWeight="900" fontStyle="italic" fill={marcha === 0 ? "var(--fg)" : "#fff"}>
          {marcha === 0 ? "N" : marcha}
        </text>
      </motion.g>
    </svg>
  );
}
