// Comunicado de dirección de carrera: así sale cada mensaje del club a los
// socios. Rótulo, número de documento, de/para, fecha y hora en mono (la letra
// chica de la etiqueta), una raya firme y el texto. Mientras no sale es un
// borrador; cuando sale queda la hora de envío en el sello.

import type { ReactNode } from "react";
import { Bandera, type TipoBandera } from "@/components/carrera";
import { HOY, fechaCorta } from "@/lib/format";
import s from "./club2.module.css";

export function Comunicado({ numero, hora, de = "Comisión directiva", para, canal, bandera, asunto, children, pie, className }: {
  numero: number;
  /** Hora de envío; sin hora es un borrador. */
  hora?: string;
  de?: string;
  para: ReactNode;
  canal: string;
  /** Bandera del comunicado, solo si significa algo (urgente, en orden). */
  bandera?: TipoBandera;
  asunto?: ReactNode;
  children: ReactNode;
  pie?: ReactNode;
  className?: string;
}) {
  const doc = String(numero).padStart(3, "0");
  return (
    <article className={`${s.comunicado} ${className ?? ""}`} aria-label={`Comunicado ${doc}`}>
      <header className={s.comHead}>
        <div className={s.comTitulo}>
          <span className="rotulo">Dirección de carrera · Holistic Club</span>
          <span className={s.comNumero}>
            {bandera && <Bandera tipo={bandera} size={18} />}
            Comunicado <b className="numero">N° {doc}</b>
          </span>
        </div>
        <span className={`${s.comSello} ${hora ? s.comSelloOk : ""}`}>{hora ? <>Enviado <b>{hora}</b></> : "Borrador"}</span>
      </header>
      <dl className={s.comDatos}>
        <div><dt>De</dt><dd>{de}</dd></div>
        <div><dt>Para</dt><dd>{para}</dd></div>
        <div><dt>Fecha</dt><dd>{fechaCorta(HOY)}</dd></div>
        <div><dt>Hora</dt><dd>{hora ?? "--:--"}</dd></div>
        <div><dt>Canal</dt><dd>{canal}</dd></div>
      </dl>
      {asunto && <div className={s.comAsunto}><span className="rotulo">Asunto</span>{asunto}</div>}
      <div className={s.comCuerpo}>{children}</div>
      {pie && <footer className={s.comPie}>{pie}</footer>}
    </article>
  );
}
