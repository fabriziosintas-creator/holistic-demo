"use client";

// Proyección de cosecha como el bidón de 20 L: lo que ya está sembrado es el
// líquido (color de la genética, con la ola en la superficie) y la demanda de
// los socios es una raya marcada en la pared. Si el líquido no llega a la raya,
// el hueco queda rayado en rojo a 15° (el ángulo de la H): eso es lo que falta.

import { useId, type CSSProperties } from "react";
import { fmt } from "@/lib/format";
import s from "./cosecha2.module.css";

const r1 = (v: number) => Math.round(v * 10) / 10;
// El cuerpo del bidón va de y=28 a y=114 (86 de alto).
const nivel = (v: number) => r1(114 - 86 * Math.max(0, Math.min(1, v)));

export function BidonProyeccion({ nombre, color, cosecha, demanda, i = 0 }: {
  nombre: string;
  color: string;
  /** Gramos que van a salir de lo sembrado */
  cosecha: number;
  /** Gramos que van a pedir los socios en el mismo período */
  demanda: number;
  /** Orden en la fila: escalona la entrada */
  i?: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const escala = Math.max(cosecha, demanda, 1) * 1.16;
  const yLiq = nivel(cosecha / escala);
  const yDem = nivel(demanda / escala);
  const dif = cosecha - demanda;
  const falta = dif < 0;
  const titulo = `${nombre}: cosecha proyectada ${fmt(cosecha)} g contra ${fmt(demanda)} g de demanda. ${falta ? `Faltan ${fmt(-dif)} g` : `Sobran ${fmt(dif)} g`}.`;
  return (
    <figure className={s.bidon} style={{ "--i": i } as CSSProperties}>
      <svg viewBox="0 0 100 120" role="img" aria-label={titulo}>
        <defs>
          <clipPath id={`cuerpo-${uid}`}>
            <rect x="9" y="28" width="82" height="86" rx="13" />
          </clipPath>
          <pattern id={`falta-${uid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(15)">
            <rect width="6" height="6" fill="var(--crit-bg)" />
            <rect width="2.2" height="6" fill="var(--crit)" />
          </pattern>
        </defs>
        {/* Manija y tapa del bidón */}
        <path d="M44 27V14a8 8 0 0 1 8-8h18a8 8 0 0 1 8 8v13" fill="none" stroke="var(--line-2)" strokeWidth="5" />
        <rect x="15" y="12" width="20" height="16" rx="3" fill="var(--panel-3)" stroke="var(--line-2)" strokeWidth="1.5" />
        <rect x="9" y="28" width="82" height="86" rx="13" fill="var(--panel)" stroke="var(--line-2)" strokeWidth="1.5" />
        <g clipPath={`url(#cuerpo-${uid})`}>
          {/* El rayado arranca en la raya de la demanda; el líquido lo tapa hasta donde llega */}
          <g className={s.bidonHueco} style={{ transform: `translateY(${yDem}px)` }}>
            <rect x="9" y="0" width="82" height="120" fill={`url(#falta-${uid})`} />
          </g>
          <g className={s.bidonLiq} style={{ transform: `translateY(${yLiq}px)` }}>
            <g className={s.bidonOla}>
              <path d="M0 4Q12.5 0 25 4T50 4T75 4T100 4T125 4T150 4T175 4T200 4V120H0Z" fill={color} />
            </g>
          </g>
        </g>
        <rect x="9" y="28" width="82" height="86" rx="13" fill="none" stroke="var(--fg)" strokeOpacity=".2" strokeWidth="1.5" />
        {/* La raya de la demanda, marcada en la pared */}
        <g className={s.bidonDem} style={{ transform: `translateY(${yDem}px)` }}>
          <line x1="4" x2="96" y1="0" y2="0" stroke="var(--fg)" strokeWidth="1.6" strokeDasharray="5 3" />
          <path d="M0 -4.5L6 0L0 4.5Z" fill="var(--fg)" />
        </g>
      </svg>
      <figcaption>
        <b className={s.bidonNombre}>{nombre}</b>
        <span className={s.bidonCifras}>{fmt(cosecha)} / {fmt(demanda)} g</span>
        <b className={falta ? "crit-text" : "ok-text"}>{falta ? `Faltan ${fmt(-dif)} g` : `Sobran ${fmt(dif)} g`}</b>
      </figcaption>
    </figure>
  );
}
