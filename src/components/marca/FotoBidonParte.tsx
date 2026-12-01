"use client";

// Foto del bidón Race de 20 L de una PART (celular, sin WebGL y mientras carga
// el 3D). La PART 3 no tiene foto propia: es la rosa con el tono girado al
// violeta y la caja de cambios corregida (mismos números que el bidón 3D).

import Image from "next/image";
import { GIRO_VIOLETA, PARCHE, RECORTE } from "./etiquetaRace";
import { PARTES, type Parte } from "./partes";

export function FotoBidonParte({ parte, sizes, preload, className }: { parte: Parte; sizes: string; preload?: boolean; className?: string }) {
  const info = PARTES[parte];
  const violeta = parte === 3;
  const { cuatro, tres, rBorrar, rMarca } = PARCHE;
  return (
    // className tiene que posicionar la caja (relative o absolute): la foto la llena.
    <div className={className}>
      <Image
        key={parte}
        src={info.bidon}
        alt={`Bidón Holistic ${info.nombre} de 20 litros, etiqueta PART ${parte}`}
        fill
        sizes={sizes}
        preload={preload}
        style={{ objectFit: "contain", filter: violeta ? `hue-rotate(${GIRO_VIOLETA}deg)` : undefined }}
      />
      {violeta && (
        <svg viewBox={`0 0 ${RECORTE.W} ${RECORTE.H}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
          <circle cx={cuatro.x} cy={cuatro.y} r={rBorrar} fill={PARCHE.blanco} />
          <text x={cuatro.x} y={cuatro.y + 6} textAnchor="middle" fontSize="16" fontWeight="700" fill={PARCHE.tinta} style={{ fontFamily: "Archivo, Arial, sans-serif" }}>4</text>
          <circle cx={tres.x} cy={tres.y} r={rMarca} fill={PARCHE.violeta} />
          <text x={tres.x} y={tres.y + 6} textAnchor="middle" fontSize="16" fontWeight="700" fill={PARCHE.tinta} style={{ fontFamily: "Archivo, Arial, sans-serif" }}>3</text>
        </svg>
      )}
    </div>
  );
}
