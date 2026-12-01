// Escala de caras dibujada a trazo (reemplaza a los emojis): cinco gestos, de
// "no me fue bien" (1) a "me fue muy bien" (5). Siempre va con su número, así
// se lee igual sin mirar el gesto.

// Boca: de la comisura izquierda a la derecha; el punto de control sube o baja.
const BOCA: Record<number, string> = {
  1: "M8 16.6Q12 12.6 16 16.6",
  2: "M8.4 16Q12 14.2 15.6 16",
  3: "M8.6 15.4H15.4",
  4: "M8.4 14.6Q12 17.2 15.6 14.6",
  5: "M7.8 13.8Q12 19.2 16.2 13.8",
};

export const GESTO: Record<number, string> = {
  1: "No me fue bien",
  2: "Poco",
  3: "Más o menos",
  4: "Bien",
  5: "Muy bien",
};

export function Cara({ valor, size = 24, color = "currentColor", titulo, className }: {
  /** 1 a 5 */
  valor: number;
  size?: number;
  color?: string;
  /** Si viene, la cara se anuncia; si no, es decorativa (el número va al lado). */
  titulo?: string;
  className?: string;
}) {
  const v = Math.max(1, Math.min(5, Math.round(valor)));
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      fill="none"
      stroke={color}
      strokeWidth="1.75"
      strokeLinecap="butt"
      strokeLinejoin="round"
      role={titulo ? "img" : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
    >
      <circle cx="12" cy="12" r="9.2" />
      {/* Ojos: dos trazos cortos; en el 1 y el 2 las cejas caen un poco */}
      <path d="M9.2 9v2M14.8 9v2" />
      {v <= 2 && <path d={v === 1 ? "M7.6 8.4l2.6-1M16.4 8.4l-2.6-1" : "M8 8l2-.4M16 8l-2-.4"} strokeWidth="1.4" />}
      <path d={BOCA[v]} />
    </svg>
  );
}
