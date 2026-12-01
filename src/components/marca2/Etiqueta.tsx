// Etiqueta pegada sobre el bidón: la tarjeta que se toca o se lee primero.
// Borde de 1 px, esquinas de 10 px, sombra de contacto corta y brillo de laminado
// (clase .etq de globals.css). El resto de las tarjetas siguen planas (.card).

import type { ReactNode } from "react";

export function Etiqueta({ as: Tag = "section", className, children, ...rest }: {
  as?: "section" | "div" | "article" | "aside";
  className?: string;
  children: ReactNode;
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`etq ${className ?? ""}`} {...rest}>
      {children}
    </Tag>
  );
}
