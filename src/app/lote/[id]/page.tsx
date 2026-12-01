"use client";

// Pasaporte del lote: lo que ve el socio cuando escanea el QR del frasco.
// Pantalla suelta, mobile first.
//
// Va en claro, como la etiqueta: se lee en el celular, muchas veces en la
// vereda o en el mostrador con luz fuerte, y ahí la letra oscura sobre fondo
// claro aguanta el reflejo mucho mejor que una pantalla negra. Lo oscuro queda
// donde tiene un porqué: la mitad foto de la etiqueta, como en el bidón.
//
// Scroll suave (lenis) solo en esta pantalla, sincronizado con GSAP. Con
// "reducir movimiento" no hay lenis y todo queda quieto en su lugar.

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { Bandera } from "@/components/carrera";
import { Circuito } from "@/components/lote/Circuito";
import { EtiquetaLote } from "@/components/lote/EtiquetaLote";
import { Laboratorio } from "@/components/lote/Laboratorio";
import { Compartir, Isotipo, NoEncontrado, Nutricion, Precinto, SelloCalidad } from "@/components/lote/Secciones";
import { armarVuelta } from "@/components/lote/etapas";
import { useOrigen } from "@/components/cultivo/useOrigen";
import { IdeaTag } from "@/components/ui";
import { GEN, type Lote } from "@/lib/data";
import { selloLote } from "@/lib/data/cultivo";
import { useMedia } from "@/lib/useMedia";
import { useStore } from "@/lib/store";
import s from "./lote.module.css";

gsap.registerPlugin(ScrollTrigger);

/** El código viene de la URL: si está mal escapado, se usa tal cual. */
function leerCodigo(crudo: string): string {
  try {
    return decodeURIComponent(crudo).toUpperCase();
  } catch {
    return crudo.toUpperCase();
  }
}

export default function PasaporteLote() {
  const params = useParams<{ id: string }>();
  const id = leerCodigo(String(params?.id ?? ""));
  const { lotes } = useStore();
  const lote = lotes.find((l) => l.id === id);
  const quieto = useMedia("(prefers-reduced-motion: reduce)", false);

  useEffect(() => {
    if (quieto) return;
    const l = new Lenis({ autoRaf: false, anchors: true });
    l.on("scroll", ScrollTrigger.update);
    const latido = (t: number) => l.raf(t * 1000);
    gsap.ticker.add(latido);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(latido);
      gsap.ticker.lagSmoothing(500, 33);
      l.destroy();
    };
  }, [quieto]);

  return (
    <div className={s.page}>
      <main className={s.wrap}>
        <div className={s.top}>
          <div className={s.marca}>
            <Isotipo size={30} />
            <span>
              Holistic
              <small>Pasaporte del lote</small>
            </span>
          </div>
          <span className="demo-flag" style={{ margin: 0 }}>Datos de ejemplo</span>
        </div>
        {lote ? <Pasaporte key={lote.id} lote={lote} quieto={quieto} /> : <NoEncontrado id={id} lotes={lotes} />}
        <p className={s.foot}>
          Club cannábico sin fines de lucro. Uso exclusivo de socios autorizados por REPROCANN (Ley 27.350).<br />
          Esta información es de registro y trazabilidad, no es consejo médico.
        </p>
      </main>
    </div>
  );
}

function Pasaporte({ lote, quieto }: { lote: Lote; quieto: boolean }) {
  const { retiros } = useStore();
  const origen = useOrigen();
  const g = GEN[lote.gen];
  const sello = selloLote(lote);
  const vuelta = armarVuelta(lote, retiros);

  return (
    <>
      <EtiquetaLote lote={lote} selloOk={sello.ok} quieto={quieto} />

      {lote.estado === "Cuarentena" && (
        <div className="alert crit"><Bandera tipo="roja" size={22} /><div><b>Lote en revisión</b><span>{lote.motivoEstado} No lo uses hasta que el club lo libere. Si lo retiraste, acercalo a la sede.</span></div></div>
      )}
      {lote.estado === "En curado" && (
        <div className="alert info"><Bandera tipo="azul" size={22} /><div><b>Lote en curado</b><span>{lote.motivoEstado ?? "Todavía no está disponible para dispensa."}</span></div></div>
      )}

      <section className={s.vuelta} aria-labelledby="vuelta-titulo">
        <div className={s.vueltaCab}>
          <div className={s.vueltaRot}>
            <span className="rotulo">Una vuelta, seis curvas</span>
            <IdeaTag>Línea de tiempo de semilla a socio</IdeaTag>
          </div>
          <h2 id="vuelta-titulo" className={s.vueltaTitulo}>De la semilla al frasco</h2>
          <p className={s.vueltaLead}>Cada curva es una etapa, con el color de su parte del plan y su fecha. El auto marca por dónde va el lote.</p>
        </div>
        <Circuito lote={lote} vuelta={vuelta} colorGen={g.color} quieto={quieto} />
      </section>

      <div className={s.resto}>
        <Laboratorio lote={lote} quieto={quieto} />
        <Nutricion lote={lote} />
        <SelloCalidad lote={lote} sello={sello} quieto={quieto} />
        <Precinto lote={lote} />
        <Compartir lote={lote} origen={origen} />
      </div>
    </>
  );
}
