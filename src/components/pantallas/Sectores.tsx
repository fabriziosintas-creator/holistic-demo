// Barras por sectores, como los tiempos por sector de una transmisión: cada
// fila es un sector fijo de la vuelta y la barra se arma con mini-sectores
// cortados a 15° (el ángulo de la H). Al ser siempre los mismos sectores en el
// mismo orden, una genética se compara con otra de un vistazo.
// La vitrina la usa para los terpenos; la TV, para el costo por gramo.

import type { CSSProperties, ReactNode } from "react";
import s from "./pantallas.module.css";

export interface FilaSector {
  id: string;
  rotulo: ReactNode;
  valor: number;
  /** Lectura ya formateada (mono, cifras parejas). */
  texto: string;
  /** false: el sector va en gris (no domina). */
  destacado?: boolean;
  /** Color propio de la fila; si no, usa --c del contenedor. */
  color?: string;
}

export function Sectores({ filas, max, segmentos = 15, numerar = false, titulo, className }: {
  filas: FilaSector[];
  max: number;
  segmentos?: number;
  /** Antepone S1, S2… como en la transmisión. */
  numerar?: boolean;
  titulo?: string;
  className?: string;
}) {
  return (
    <ol className={`${s.sectores} ${numerar ? s.numerados : ""} ${className ?? ""}`} aria-label={titulo}>
      {filas.map((f, k) => {
        const llenos = f.valor > 0 ? Math.min(segmentos, Math.max(1, Math.round((f.valor / (max || 1)) * segmentos))) : 0;
        return (
          <li
            key={f.id}
            className={`${s.sector} ${f.destacado === false ? s.apagado : ""}`}
            style={f.color ? ({ "--c": f.color } as CSSProperties) : undefined}
          >
            {numerar && <span className={s.secNum}>S{k + 1}</span>}
            <span className={s.secRot}>{f.rotulo}</span>
            <span className={s.secBarra} aria-hidden="true">
              {Array.from({ length: segmentos }, (_, j) => (
                <i key={j} className={j < llenos ? s.secLleno : undefined} data-lleno={j < llenos ? "" : undefined} />
              ))}
            </span>
            <b className={s.secVal}>{f.texto}</b>
          </li>
        );
      })}
    </ol>
  );
}
