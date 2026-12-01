"use client";

// Cabecera del pasaporte = la etiqueta del frasco, igual que la del bidón:
// mitad foto (macro de tricomas en el duotono de la línea de la genética) y
// mitad blanca con el nombre en display expandido y cursiva, cortadas por la
// ola. El código del lote va en mono, como la letra chica. El sello de
// calidad está pegado sobre la foto como un sticker y se estampa al entrar.

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useRef } from "react";
import { Bandera, type TipoBandera } from "@/components/carrera";
import { Sello } from "@/components/cultivo/piezas";
import { Ola } from "@/components/marca2/Ola";
import { PanelFoto } from "@/components/marca2/PanelFoto";
import { IdeaTag } from "@/components/ui";
import { GEN, type EstadoLote, type Lote } from "@/lib/data";
import { FOTOS } from "@/lib/fotos";
import { fechaCorta, sumarDias } from "@/lib/format";
import { LINEA_GEN } from "./etapas";
import s from "./lote.module.css";

gsap.registerPlugin(useGSAP, SplitText);

// El estado del lote como bandera de carrera: pista libre, atención, roja, o vuelta terminada.
const BANDERA_ESTADO: Record<EstadoLote, TipoBandera> = { Disponible: "verde", "En curado": "azul", Cuarentena: "roja", Agotado: "cuadros" };

export function EtiquetaLote({ lote, selloOk, quieto }: { lote: Lote; selloOk: boolean; quieto: boolean }) {
  const g = GEN[lote.gen];
  const raiz = useRef<HTMLElement>(null);
  const curadoFin = lote.envasado ?? sumarDias(lote.cosecha, 20);

  // Arranque de largada: el nombre entra letra por letra inclinado a 15° y se endereza; el sello se estampa.
  useGSAP(
    () => {
      const el = raiz.current;
      if (quieto || !el) return;
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      const nombre = el.querySelector("[data-nombre]");
      if (nombre) {
        const partido = SplitText.create(nombre, { type: "words,chars" });
        tl.from(partido.chars, { yPercent: 55, skewX: -15, opacity: 0, stagger: 0.028, duration: 0.55 }, 0.12);
      }
      tl.from("[data-raya]", { scaleX: 0, transformOrigin: "0 50%", duration: 0.5 }, 0.35);
      tl.from("[data-sello]", { scale: 1.7, rotate: -32, opacity: 0, duration: 0.5, ease: "back.out(2.2)" }, 0.5);
      tl.from("[data-chica] > div", { y: 8, opacity: 0, stagger: 0.04, duration: 0.4 }, 0.55);
    },
    { scope: raiz, dependencies: [quieto, lote.id], revertOnUpdate: true },
  );

  return (
    <header ref={raiz} className={`etq ${s.etiqueta}`}>
      <PanelFoto foto={FOTOS.tricomas} linea={LINEA_GEN[lote.gen]} sizes="(max-width: 899px) 100vw, 560px" priority enfoque="50% 45%" className={s.foto}>
        <span className={s.codigo}>
          <small>Lote</small>
          {lote.id}
        </span>
        <span className={s.estadoChip}>
          <Bandera tipo={BANDERA_ESTADO[lote.estado]} size={14} />
          {lote.estado}
        </span>
        <Ola className={s.olaV} color="var(--panel)" />
        <Ola className={s.olaH} sentido="horizontal" color="var(--panel)" />
        <span className={s.selloPegado} data-sello="">
          <Sello ok={selloOk} size={96} />
        </span>
      </PanelFoto>

      <div className={s.blanco}>
        <span className="rotulo">{g.tipo} · {g.terp}</span>
        <h1 className={s.genNombre} data-nombre="">{g.nombre}</h1>
        <span className={s.genRaya} style={{ background: g.color }} data-raya="" aria-hidden="true" />
        <p className={s.efectos}>{g.efectos.join(" · ")}</p>
        {/* La letra chica de la etiqueta */}
        <dl className={s.chica} data-chica="">
          <div><dt>Siembra</dt><dd>{fechaCorta(lote.siembra)}</dd></div>
          <div><dt>Cosecha</dt><dd>{fechaCorta(lote.cosecha)}</dd></div>
          <div className={s.chicaAncha}><dt>Secado y curado</dt><dd>{fechaCorta(lote.cosecha)} a {fechaCorta(curadoFin)}</dd></div>
          <div><dt>Envasado</dt><dd>{lote.envasado ? fechaCorta(lote.envasado) : "Pendiente"}</dd></div>
          <div><dt>Plantas</dt><dd>{lote.plantas}</dd></div>
          <div className={s.chicaAncha}><dt>Cultivado en</dt><dd>{lote.sala}, indoor</dd></div>
        </dl>
        <div className={s.blancoPie}>
          <IdeaTag>Pasaporte del lote</IdeaTag>
        </div>
      </div>
    </header>
  );
}
