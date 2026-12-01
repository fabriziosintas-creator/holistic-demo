"use client";

// Pantalla de acceso: a la izquierda el bidón Race en 3D sobre asfalto, con la
// caja de cambios que acompaña cada etiqueta; a la derecha el formulario como
// una etiqueta pegada sobre el verde. Al entrar: barrido de cuadros y la ola que
// sube y llena la pantalla con el color del panel.

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Bandera, CajaCambios, type Marcha } from "@/components/carrera";
import { Ola } from "@/components/marca2/Ola";
import { PanelFoto } from "@/components/marca2/PanelFoto";
import { FOTOS } from "@/lib/fotos";
import s from "@/app/acceso/acceso.module.css";

gsap.registerPlugin(useGSAP);

// Las tres etiquetas que tenemos del bidón de 20 L (mismo orden que en Bidon3D).
const LINEAS: { src: string; linea: string; parte: Marcha; texto: string }[] = [
  { src: "/marca/race-verde-20l.webp", linea: "Race 1", parte: 1, texto: "Raíz y vegetativo" },
  { src: "/marca/race-celeste-20l.webp", linea: "Race 2", parte: 2, texto: "Vegetativo y preflora" },
  { src: "/marca/race-rosa-20l.webp", linea: "Race 4", parte: 4, texto: "Engorde final" },
];

function FotoBidon({ i }: { i: number }) {
  return (
    <div className={s.fotoBidon}>
      <Image key={i} src={LINEAS[i].src} alt={`Bidón Holistic ${LINEAS[i].linea} de 20 litros`} fill sizes="(max-width: 900px) 60vw, 30vw" priority={i === 0} className={s.fotoBidonImg} />
    </div>
  );
}

const Bidon3D = dynamic(() => import("@/components/marca2/Bidon3D"), { ssr: false, loading: () => <FotoBidon i={0} /> });

function useMedia(consulta: string, enServidor: boolean) {
  return useSyncExternalStore(
    (avisar) => {
      const m = window.matchMedia(consulta);
      m.addEventListener("change", avisar);
      return () => m.removeEventListener("change", avisar);
    },
    () => window.matchMedia(consulta).matches,
    () => enServidor,
  );
}

function BanderasCruzadas() {
  return (
    <span className={s.banderas} aria-hidden="true">
      <Bandera tipo="cuadros" size={30} />
      <Bandera tipo="cuadros" size={30} />
    </span>
  );
}

export function AccesoCliente({ volver, error, hdri }: { volver: string; error: boolean; hdri?: string }) {
  const raiz = useRef<HTMLElement>(null);
  const ancho = useMedia("(min-width: 900px)", true);
  const quieto = useMedia("(prefers-reduced-motion: reduce)", false);
  const [idx, setIdx] = useState(0);
  const [estado, setEstado] = useState<"listo" | "enviando" | "error" | "adentro">(error ? "error" : "listo");
  const [intento, setIntento] = useState(0);

  // En el celular no hay 3D: las fotos del bidón se turnan cada 4 s.
  useEffect(() => {
    if (ancho || quieto) return;
    const id = setInterval(() => setIdx((i) => (i + 1) % LINEAS.length), 4000);
    return () => clearInterval(id);
  }, [ancho, quieto]);

  // Entrada: el logo llega inclinado a 15° y se endereza, después el lema y la etiqueta.
  const { contextSafe } = useGSAP(
    () => {
      if (quieto) return;
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .from(`.${s.logo}`, { x: -48, skewX: -15, opacity: 0, duration: 0.75 })
        .from(`.${s.lema} span`, { y: 20, opacity: 0, stagger: 0.14, duration: 0.5 }, "-=0.4")
        .from(`.${s.etiqueta}`, { y: 44, rotate: -2.5, opacity: 0, duration: 0.75 }, "-=0.45")
        .from(`.${s.leyenda}`, { x: -24, opacity: 0, duration: 0.45 }, "-=0.35");
    },
    { scope: raiz, dependencies: [quieto] },
  );

  // Salida: bandera a cuadros que barre y la ola que sube y llena la pantalla.
  const salir = contextSafe((destino: string) => {
    gsap.timeline({ onComplete: () => window.location.assign(destino) })
      .set(`.${s.barridoGrande}`, { display: "block", skewX: -15 })
      .fromTo(`.${s.barridoGrande}`, { xPercent: -140 }, { xPercent: 320, duration: 0.55, ease: "power2.inOut" })
      .set(`.${s.llenado}`, { display: "block" }, "-=0.3")
      .fromTo(`.${s.llenado}`, { yPercent: 105 }, { yPercent: 0, duration: 0.75, ease: "power3.inOut" }, "-=0.3");
  });

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setEstado("enviando");
    try {
      const r = await fetch("/api/acceso", { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      const j = (await r.json()) as { ok: boolean; volver?: string };
      if (j.ok) {
        setEstado("adentro");
        if (quieto) window.location.assign(j.volver ?? "/");
        else salir(j.volver ?? "/");
      } else {
        setEstado("error");
        setIntento((n) => n + 1);
      }
    } catch {
      form.submit(); // sin red o sin JSON: envío común del formulario
    }
  }

  const L = LINEAS[idx];

  return (
    <main ref={raiz} className={`${s.pantalla} oscuro oscuro-pagina`}>
      {/* ---------- Escena: bidón sobre asfalto ---------- */}
      <section className={s.escena} aria-label="Holistic, Línea Race">
        <div className={s.fondo} aria-hidden="true">
          <PanelFoto foto={FOTOS.asfalto} linea="etiqueta" sizes="(max-width: 900px) 100vw, 62vw" className={s.fondoFoto} enfoque="50% 60%" />
        </div>
        <div className={s.cabecera}>
          <div className={s.logo}>
            <Image src="/marca/holistic-logo-blanco.png" alt="Holistic" width={2000} height={408} priority sizes="(max-width: 900px) 70vw, 440px" />
          </div>
          <p className={s.lema}><span>Cultivá como los pros.</span> <span>Gestioná como los pros.</span></p>
        </div>
        <div className={s.bidon}>
          {ancho ? <Bidon3D quieto={quieto} hdri={hdri} onCambio={setIdx} /> : <FotoBidon i={idx} />}
        </div>
        <div className={s.leyenda} aria-live="polite">
          <CajaCambios marcha={L.parte} size={62} />
          <span>
            <b className="numero">{L.linea}</b>
            <span className="rotulo">{L.texto} · 20 L · pH ideal</span>
          </span>
        </div>
        <Ola sentido="horizontal" className={s.olaPie} color="var(--etiqueta)" />
      </section>

      {/* ---------- La etiqueta con el formulario ---------- */}
      <section className={s.lado}>
        <Ola className={s.olaLado} color="var(--etiqueta)" />
        <div key={intento} className={`claro ${s.etiqueta} ${estado === "error" ? s.sacudir : ""}`}>
          <div className={s.etqCabeza}>
            <BanderasCruzadas />
            <span className="rotulo">Club · Sistema integral</span>
          </div>
          <h1 className={s.titulo}>Demo privada</h1>
          <p className={s.texto}>Propuesta para Holistic. Ingresá la contraseña que te pasamos para ver el prototipo.</p>
          <form method="post" action="/api/acceso" onSubmit={enviar}>
            <input type="hidden" name="volver" value={volver} />
            <label htmlFor="clave" className="rotulo">Contraseña</label>
            <input id="clave" name="clave" type="password" autoComplete="current-password" autoFocus required className={s.input} />
            {estado === "error" && (
              <p className={s.error} role="alert"><Bandera tipo="roja" size={15} /> La contraseña no es correcta. Probá de nuevo.</p>
            )}
            <button type="submit" className={`btn green ${s.entrar}`} disabled={estado === "enviando" || estado === "adentro"}>
              {estado === "enviando" ? "Verificando…" : estado === "adentro" ? "Largando…" : "Entrar"} <span aria-hidden="true">→</span>
            </button>
          </form>
          <p className={s.pie}>Prototipo con datos de ejemplo. Nada de lo que se ve es información real del club.</p>
        </div>
      </section>

      <div className={s.barridoGrande} aria-hidden="true" />
      <div className={s.llenado} aria-hidden="true">
        <Ola sentido="horizontal" className={s.llenadoOla} color="#f1efe8" respira={false} />
      </div>
    </main>
  );
}
