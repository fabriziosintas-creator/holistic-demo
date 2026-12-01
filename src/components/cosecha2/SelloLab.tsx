"use client";

// Sello de laboratorio: el resultado de un análisis o de un control se
// estampa como un sello de goma sobre la ficha. Entra grande, cae de golpe y
// rebota corto. La inclinación sale del lote (siempre la misma para el mismo
// lote, como la mano que lo apoyó): entre 3° y 8° para un lado o el otro.
// La tinta tiene el desgaste de un sello real (filtro SVG, no un degradé).

import { motion } from "motion/react";
import { useId } from "react";
import { seeded } from "@/lib/format";
import s from "./cosecha2.module.css";

export type TonoSello = "ok" | "crit" | "pendiente";

const CLASE: Record<TonoSello, string> = { ok: s.selloOk, crit: s.selloCrit, pendiente: s.selloPend };

function hash(texto: string): number {
  let h = 7;
  for (let i = 0; i < texto.length; i++) h = (Math.imul(h, 31) + texto.charCodeAt(i)) >>> 0;
  return h;
}

/** Inclinación de la mano, determinista por texto: ±3° a ±8°, con un decimal. */
export function inclinacion(semilla: string): number {
  const r = seeded(hash(semilla))();
  const grados = 3 + Math.round(((r * 2) % 1) * 50) / 10;
  return r < 0.5 ? -grados : grados;
}

const MONO = { fontFamily: "var(--f-mono)", letterSpacing: "1.4px" } as const;

/** Letra chica del sello en mono: si es larga, se aprieta para no salirse del marco. */
function LetraChica({ y, texto }: { y: number; texto: string }) {
  const t = texto.toUpperCase();
  const largo = t.length * 7.1 > 148;
  return (
    <text x="90" y={y} textAnchor="middle" fill="currentColor" fontSize="9.5" style={MONO} {...(largo ? { textLength: 148, lengthAdjust: "spacingAndGlyphs" } : {})}>
      {t}
    </text>
  );
}

export function SelloLab({ texto, tono, arriba, abajo, semilla, ancho = 184, className }: {
  /** La palabra grande: APTO, CUARENTENA, LIBERADO... */
  texto: string;
  tono: TonoSello;
  /** Letra chica de arriba (laboratorio y fecha) */
  arriba?: string;
  /** Letra chica de abajo (lote, precinto) */
  abajo?: string;
  /** Lo que fija la inclinación (el id del lote) */
  semilla: string;
  ancho?: number;
  className?: string;
}) {
  const tinta = `tinta-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const rot = inclinacion(semilla + texto);
  const palabra = texto.toUpperCase();
  // La palabra entra en el marco: más letras, cuerpo más chico.
  const tam = Math.min(30, Math.round((146 / (palabra.length * 0.74)) * 10) / 10);
  const base = Math.round((49.5 + tam * 0.36) * 10) / 10;
  const etiqueta = [`Sello: ${texto}`, arriba, abajo].filter(Boolean).join(". ");
  return (
    <motion.span
      // Si cambia el lote o el resultado, se vuelve a estampar.
      key={`${semilla}-${palabra}`}
      className={`${s.sello} ${CLASE[tono]} ${className ?? ""}`}
      style={{ width: ancho }}
      role="img"
      aria-label={etiqueta}
      initial={{ opacity: 0, scale: 1.9, rotate: rot - 12 }}
      animate={{ opacity: 1, scale: [1.9, 0.93, 1], rotate: rot }}
      transition={{
        opacity: { duration: 0.12 },
        rotate: { duration: 0.3, ease: [0.2, 0.8, 0.2, 1] },
        scale: { duration: 0.44, times: [0, 0.6, 1], ease: ["easeIn", [0.2, 0.8, 0.2, 1]] },
      }}
    >
      <svg viewBox="0 0 180 96" aria-hidden="true">
        <defs>
          <filter id={tinta} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed={hash(semilla) % 97} result="ruido" />
            {/* Donde el ruido es alto, la tinta no agarró: huecos chicos y bordes gastados */}
            <feColorMatrix in="ruido" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3 0 0 0 2.6" result="gastado" />
            <feComposite in="SourceGraphic" in2="gastado" operator="in" />
          </filter>
        </defs>
        <g filter={`url(#${tinta})`}>
          <rect x="2.5" y="2.5" width="175" height="91" rx="9" fill="none" stroke="currentColor" strokeWidth="3.6" />
          <rect x="8.5" y="8.5" width="163" height="79" rx="5" fill="none" stroke="currentColor" strokeWidth="1.1" />
          <text
            x="90"
            y={base}
            textAnchor="middle"
            fill="currentColor"
            fontSize={tam}
            style={{ fontFamily: "var(--f-display)", fontStyle: "italic", fontWeight: 900, fontVariationSettings: '"wdth" 112', letterSpacing: "-0.01em" }}
          >
            {palabra}
          </text>
        </g>
        <line x1="20" x2="160" y1="31" y2="31" stroke="currentColor" strokeWidth=".9" />
        <line x1="20" x2="160" y1="68" y2="68" stroke="currentColor" strokeWidth=".9" />
        {arriba && <LetraChica y={25} texto={arriba} />}
        {abajo && <LetraChica y={80.5} texto={abajo} />}
      </svg>
    </motion.span>
  );
}
