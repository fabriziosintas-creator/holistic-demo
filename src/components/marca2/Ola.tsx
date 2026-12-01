"use client";

// La ola de la etiqueta del bidón: la curva en S que separa la mitad foto de la
// mitad blanca. Corta paneles, separa encabezados y puede "respirar" como líquido.

import { useMedia } from "@/lib/useMedia";

type Sentido = "vertical" | "horizontal";

// Dos formas de la misma S: la animación va y vuelve entre ambas.
const FORMAS: Record<Sentido, { viewBox: string; a: string; b: string }> = {
  // Borde derecho de un panel: la S baja de arriba abajo.
  vertical: { viewBox: "0 0 60 100", a: "M0 0H22C60 26 2 60 40 100H0Z", b: "M0 0H30C54 30 8 56 34 100H0Z" },
  // Borde inferior de un panel: la S cruza de izquierda a derecha.
  horizontal: { viewBox: "0 0 100 40", a: "M0 0H100V16C74 40 36 2 0 26Z", b: "M0 0H100V22C70 34 30 8 0 20Z" },
};

export function Ola({ sentido = "vertical", color = "currentColor", className, respira = true, style }: {
  sentido?: Sentido;
  color?: string;
  className?: string;
  /** La curva se mueve lento, como la superficie de un líquido. */
  respira?: boolean;
  style?: React.CSSProperties;
}) {
  // useMedia (useSyncExternalStore) hidrata igual que el servidor y después se ajusta: sin desajustes.
  const quieta = useMedia("(prefers-reduced-motion: reduce)", false);
  const f = FORMAS[sentido];
  return (
    <svg className={className} style={style} viewBox={f.viewBox} preserveAspectRatio="none" aria-hidden="true">
      <path d={f.a} fill={color}>
        {respira && !quieta && (
          <animate attributeName="d" dur="7s" repeatCount="indefinite" values={`${f.a};${f.b};${f.a}`} calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1" />
        )}
      </path>
    </svg>
  );
}
