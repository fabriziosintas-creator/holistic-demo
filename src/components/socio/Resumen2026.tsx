"use client";

// "Tu 2026 en el club": recap del año del socio que se arma con el scroll
// (GSAP + ScrollTrigger + SplitText). Cinco luces arriba marcan el avance,
// como el semáforo de largada; cierra con la bandera a cuadros.
// El scroll puede ser la pantalla del celular (escritorio) o la ventana (celular).

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useRef } from "react";
import { Bandera, CajaCambios, type Marcha } from "@/components/carrera";
import { PanelFoto, type LineaFoto } from "@/components/marca2/PanelFoto";
import { GEN, type GeneticaId, type Nivel, type Socio } from "@/lib/data";
import { FOTOS } from "@/lib/fotos";
import { fmt } from "@/lib/format";
import { useStore } from "@/lib/store";
import s from "./resumen.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

// Cada genética tiene el color de una línea: así la foto de su flor sale en ese duotono.
const LINEA_GEN: Record<GeneticaId, LineaFoto> = { gorilla: "verde", amnesia: "celeste", northern: "violeta", bluedream: "rosa", critical: "elite", purple: "elite" };
// El nivel del socio es la marcha en la que va: Semilla 1, Planta 2, Cosecha 3.
const MARCHA_NIVEL: Record<Nivel, Marcha> = { Semilla: 1, Planta: 2, Cosecha: 3 };
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export function Resumen2026({ socio, angosto, quieto }: { socio: Socio; angosto: boolean; quieto: boolean }) {
  const { retiros, toast } = useStore();
  const raiz = useRef<HTMLElement>(null);

  const mios = retiros.filter((r) => r.socio === socio.n && !r.anulado && r.fecha.startsWith("2026"));
  const gramos = mios.reduce((a, r) => a + r.gramos, 0);
  const porGen = Object.entries(
    mios.reduce<Record<string, number>>((a, r) => ({ ...a, [r.gen]: (a[r.gen] ?? 0) + r.gramos }), {}),
  ).sort((a, b) => b[1] - a[1]);
  const flor = (porGen[0]?.[0] as GeneticaId | undefined) ?? socio.fav[0] ?? "northern";
  const pctFlor = gramos ? Math.round(((porGen[0]?.[1] ?? 0) / gramos) * 100) : 0;
  const [anio, mes] = socio.alta.split("-");
  const desde = `${MESES[Number(mes) - 1]} de ${anio}`;

  useGSAP(
    () => {
      if (quieto || !raiz.current) return;
      // El contenedor del scroll se busca en el DOM: la ref del padre todavía no está
      // conectada cuando corren los efectos de los hijos.
      const sc: HTMLElement | Window = angosto ? window : raiz.current.closest<HTMLElement>("[data-scroller]") ?? window;
      const diapos = gsap.utils.toArray<HTMLElement>(`.${s.diapo}`, raiz.current);
      const luces = gsap.utils.toArray<HTMLElement>(`.${s.luces} i`, raiz.current);

      // Portada: el título entra letra por letra, inclinado a 15°, y se endereza.
      const titulo = raiz.current.querySelector(`.${s.titulo}`);
      if (titulo) {
        const partido = SplitText.create(titulo, { type: "chars" });
        gsap.from(partido.chars, {
          yPercent: 110, skewX: -15, opacity: 0, stagger: 0.025, duration: 0.6, ease: "power3.out",
          scrollTrigger: { trigger: titulo, scroller: sc, start: "top 85%" },
        });
      }

      diapos.forEach((d, i) => {
        // Cada diapositiva: sus piezas suben con el corte de la marca.
        gsap.from(d.querySelectorAll("[data-anim]"), {
          y: 36, skewX: -8, opacity: 0, stagger: 0.09, duration: 0.6, ease: "power3.out",
          scrollTrigger: { trigger: d, scroller: sc, start: "top 78%", toggleActions: "play none none reverse" },
        });
        // Las luces de arriba se prenden a medida que avanzás.
        ScrollTrigger.create({
          trigger: d, scroller: sc, start: "top 60%",
          onEnter: () => luces[i]?.classList.add(s.luzOn),
          onLeaveBack: () => luces[i]?.classList.remove(s.luzOn),
        });
        // Los números cuentan desde cero, como un tablero.
        d.querySelectorAll<HTMLElement>("[data-cuenta]").forEach((el) => {
          const fin = Number(el.dataset.cuenta);
          const o = { v: 0 };
          gsap.to(o, {
            v: fin, duration: 1.2, ease: "power2.out", snap: { v: 1 },
            onUpdate: () => { el.textContent = fmt(o.v); },
            scrollTrigger: { trigger: d, scroller: sc, start: "top 75%" },
          });
        });
      });
    },
    { scope: raiz, dependencies: [angosto, quieto, socio.n] },
  );

  return (
    <section ref={raiz} className={s.resumen} aria-label="Tu 2026 en el club">
      <div className={s.luces} aria-hidden="true"><i /><i /><i /><i /><i /></div>

      <div className={`${s.diapo} ${s.portada}`}>
        <span className="rotulo" data-anim>Resumen · 2026</span>
        <h2 className={s.titulo}>Tu 2026 en el club</h2>
        <p data-anim>En el club desde {desde}. Esto es lo que hiciste este año.</p>
      </div>

      <div className={s.diapo}>
        <span className="rotulo" data-anim>Retiros</span>
        <b className={`numero ${s.grande}`} data-anim data-cuenta={mios.length}>{fmt(mios.length)}</b>
        <p data-anim>veces pasaste por la dispensa, y retiraste <b><span data-cuenta={gramos}>{fmt(gramos)}</span> g</b> en total.</p>
      </div>

      <div className={`${s.diapo} ${s.flor}`}>
        <PanelFoto foto={FOTOS.tricomas} linea={LINEA_GEN[flor]} sizes="360px" className={s.florFoto} enfoque="50% 50%">
          <span className={s.florTexto}>
            <span className="rotulo" data-anim>Tu flor del año</span>
            <b className="numero" data-anim>{GEN[flor].nombre}</b>
            <span data-anim>{pctFlor ? `${pctFlor} % de lo que retiraste` : "La que más elegiste"}</span>
          </span>
        </PanelFoto>
      </div>

      <div className={s.diapo}>
        <span className="rotulo" data-anim>Holistic Points</span>
        <b className={`numero ${s.grande}`} data-anim data-cuenta={socio.puntos}>{fmt(socio.puntos)}</b>
        <div className={s.nivel} data-anim>
          <CajaCambios marcha={MARCHA_NIVEL[socio.nivel]} size={70} />
          <span><b>Nivel {socio.nivel}</b><small>Es la marcha en la que vas en el club.</small></span>
        </div>
      </div>

      <div className={`${s.diapo} ${s.cierre}`}>
        <span data-anim><Bandera tipo="cuadros" size={64} /></span>
        <b className="numero" data-anim>Nos vemos en 2027</b>
        <p data-anim>Gracias por cultivar con nosotros.</p>
        <button type="button" className="btn green sm" data-anim onClick={() => toast("Imagen de tu resumen lista para compartir")}>Compartir mi resumen</button>
      </div>
    </section>
  );
}
