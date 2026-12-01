// Tablero de instrumentos de la zona: una etiqueta pegada con cuatro
// instrumentos (rótulo mono, número de odómetro, indicador y detalle),
// el mismo idioma que Inicio y Dispensa.

import type { ReactNode } from "react";
import s from "./cosecha2.module.css";

export function Tablero({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <section className={`etq ${s.tablero}`} aria-label={etiqueta}>
      {children}
    </section>
  );
}

export function Instrumento({ rotulo, valor, de, indicador, detalle, i }: {
  rotulo: string;
  valor: ReactNode;
  /** "de 8", "g": va chico al lado del número */
  de?: ReactNode;
  indicador?: ReactNode;
  detalle?: ReactNode;
  i: number;
}) {
  return (
    <div className={s.instr} style={{ animationDelay: `${120 + i * 70}ms` }}>
      <span className="rotulo">{rotulo}</span>
      <span className={s.instrCuerpo}>
        <span className={`numero ${s.instrVal}`}>
          {valor}
          {de && <span className={s.instrDe}>{de}</span>}
        </span>
        {indicador && <span className={s.instrInd}>{indicador}</span>}
      </span>
      {detalle && <span className={s.instrDet}>{detalle}</span>}
    </div>
  );
}

/** Clase de la bandera que flamea (estado bloqueado, dato vivo). */
export const flamea = s.flamea;
