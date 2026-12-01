"use client";

// Foto en duotono de la línea, como la mitad foto de la etiqueta del bidón:
// sombras en el casi negro (--tinta) y luces en el color de la línea. El
// duotono es un filtro SVG (gris + tabla de colores), no un color encima.

import Image from "next/image";
import { useId, type ReactNode } from "react";
import type { Foto } from "@/lib/fotos";

export type LineaFoto = "verde" | "celeste" | "violeta" | "rosa" | "elite" | "etiqueta";

const SOMBRA = "#0b0d0c";
// Luz de cada línea (la misma que los tokens --luz-* de globals.css).
const LUZ: Record<LineaFoto, string> = {
  verde: "#a8e3bd",
  celeste: "#a6d8f0",
  violeta: "#c9b8f5",
  rosa: "#f2b6d0",
  elite: "#f3d48a",
  etiqueta: "#cfe6d5",
};

const canal = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
// Tres puntos por canal: sombra, medio tono algo oscurecido (para que el texto encima tenga contraste) y luz.
const tabla = (i: number, luz: string) => {
  const s = canal(SOMBRA, i);
  const l = canal(luz, i);
  return `${s.toFixed(3)} ${(s + (l - s) * 0.34).toFixed(3)} ${l.toFixed(3)}`;
};

export function PanelFoto({ foto, linea = "etiqueta", sizes, priority, enfoque = "50% 50%", className, children }: {
  foto: Foto;
  linea?: LineaFoto;
  sizes: string;
  priority?: boolean;
  /** object-position de la foto */
  enfoque?: string;
  className?: string;
  children?: ReactNode;
}) {
  const id = `duo-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const luz = LUZ[linea];
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background: SOMBRA }}>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
        <filter id={id} colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues={tabla(0, luz)} />
            <feFuncG type="table" tableValues={tabla(1, luz)} />
            <feFuncB type="table" tableValues={tabla(2, luz)} />
          </feComponentTransfer>
        </filter>
      </svg>
      <Image
        src={foto.src}
        alt={foto.alt}
        fill
        sizes={sizes}
        priority={priority}
        placeholder="blur"
        blurDataURL={foto.blur}
        style={{ objectFit: "cover", objectPosition: enfoque, filter: `url(#${id})`, willChange: "transform" }}
      />
      {children}
    </div>
  );
}
