// Zócalo de transmisión: la franja de abajo donde corren las novedades.
// A la izquierda la placa verde etiqueta con la bandera a cuadros, al medio la
// cinta que corre (son datos en vivo, por eso se mueve) y a la derecha la letra
// chica fija. Con "reducir movimiento" la cinta queda quieta y se acomoda en
// renglones.

import type { CSSProperties, ReactNode } from "react";
import { Bandera, type TipoBandera } from "@/components/carrera";
import s from "./pantallas.module.css";

export interface Noticia {
  id: string;
  texto: string;
  /** Las alertas llevan su bandera; el resto, una muestra de color. */
  bandera?: TipoBandera;
  color?: string;
}

export function Ticker({ rotulo, noticias, extra, segundos }: {
  rotulo: ReactNode;
  noticias: Noticia[];
  extra?: ReactNode;
  /** Lo que tarda una vuelta completa de la cinta. */
  segundos: number;
}) {
  const lista = (copia: boolean) => (
    <ul className={`${s.tickerLista} ${copia ? s.tickerCopia : ""}`} aria-hidden={copia || undefined}>
      {noticias.map((n) => (
        <li key={n.id}>
          {n.bandera ? (
            <Bandera tipo={n.bandera} className={s.tickerBandera} />
          ) : (
            <i className={s.tickerChip} style={{ background: n.color ?? "var(--muted)" }} />
          )}
          <span>{n.texto}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className={s.ticker} style={{ "--dur": `${segundos}s` } as CSSProperties}>
      <div className={s.tickerRotulo}>{rotulo}</div>
      <div className={s.tickerPista} role="marquee" aria-label="Novedades del club">
        <div className={s.tickerCinta}>
          {lista(false)}
          {lista(true)}
        </div>
      </div>
      {extra && <div className={s.tickerExtra}>{extra}</div>}
    </div>
  );
}
