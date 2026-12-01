import Image from "next/image";
import { destinoSeguro } from "@/lib/acceso";
import s from "./acceso.module.css";

export const metadata = { title: "Acceso · Holistic Club" };

// Los tres bidones de 20 L de la Línea Race que se turnan en escena.
const BIDONES = [
  { src: "/marca/race-verde-20l.webp", color: "#5fd38d", linea: "Race 1", texto: "Enraizamiento y vegetativo" },
  { src: "/marca/race-celeste-20l.webp", color: "#5ec8e8", linea: "Race 2", texto: "Vegetativo avanzado y preflora" },
  { src: "/marca/race-rosa-20l.webp", color: "#f28ab8", linea: "Race 4", texto: "Engorde final" },
];

// Líneas de velocidad y burbujas: posiciones fijas (nada aleatorio en el render).
const LINEAS = [
  { top: 14, w: 180, dur: 2.6, delay: 0, color: "#5fd38d" },
  { top: 22, w: 120, dur: 3.4, delay: 1.1, color: "#ffffff" },
  { top: 31, w: 260, dur: 2.2, delay: 0.5, color: "#5ec8e8" },
  { top: 42, w: 140, dur: 3.1, delay: 1.8, color: "#f28ab8" },
  { top: 55, w: 220, dur: 2.4, delay: 0.2, color: "#5fd38d" },
  { top: 63, w: 100, dur: 3.8, delay: 2.4, color: "#ffffff" },
  { top: 71, w: 200, dur: 2.8, delay: 1.4, color: "#a98bf0" },
  { top: 82, w: 160, dur: 2.5, delay: 0.8, color: "#5ec8e8" },
];
const BURBUJAS = [
  { left: 8, size: 10, dur: 9, delay: 0, color: "#5fd38d" },
  { left: 17, size: 6, dur: 7, delay: 2.5, color: "#5ec8e8" },
  { left: 26, size: 14, dur: 11, delay: 5, color: "#a98bf0" },
  { left: 38, size: 8, dur: 8, delay: 1.2, color: "#f28ab8" },
  { left: 61, size: 12, dur: 10, delay: 3.6, color: "#5fd38d" },
  { left: 72, size: 7, dur: 7.5, delay: 6, color: "#5ec8e8" },
  { left: 83, size: 11, dur: 9.5, delay: 0.8, color: "#f28ab8" },
  { left: 92, size: 6, dur: 8.5, delay: 4.2, color: "#a98bf0" },
];

const ONDA = "M0 60 C240 10 480 110 720 60 C960 10 1200 110 1440 60 C1680 10 1920 110 2160 60 C2400 10 2640 110 2880 60 V120 H0 Z";

export default async function Acceso({ searchParams }: { searchParams: Promise<{ volver?: string; error?: string }> }) {
  const { volver, error } = await searchParams;
  return (
    <main className={`${s.pantalla} oscuro oscuro-pagina`}>
      {/* ---------- Escena de marca ---------- */}
      <section className={s.hero} aria-label="Holistic, Línea Race">
        <div className={s.isotipo} aria-hidden="true" />

        <div className={s.velocidad} aria-hidden="true">
          {LINEAS.map((l, i) => (
            <span key={i} className={s.carril} style={{ top: `${l.top}%`, animationDuration: `${l.dur}s`, animationDelay: `${l.delay}s` }}>
              <i style={{ width: l.w, background: `linear-gradient(90deg, transparent, ${l.color})` }} />
            </span>
          ))}
        </div>

        <div className={s.cabecera}>
          <div className={s.logo}>
            <Image src="/marca/holistic-logo-blanco.png" alt="Holistic" width={2000} height={408} priority sizes="(max-width: 900px) 80vw, 560px" />
          </div>
          <p className={s.lema}>Cultivá como los pros. <span>Gestioná como los pros.</span></p>
        </div>

        <div className={s.escena}>
          {BIDONES.map((b, i) => (
            <div key={b.src} className={s.halo} style={{ background: `radial-gradient(closest-side, ${b.color}55, ${b.color}14 55%, transparent)`, animationDelay: `${i * 4}s` }} aria-hidden="true" />
          ))}
          <div className={s.burbujas} aria-hidden="true">
            {BURBUJAS.map((b, i) => (
              <i key={i} style={{ left: `${b.left}%`, width: b.size, height: b.size, background: b.color, color: b.color, animationDuration: `${b.dur}s`, animationDelay: `-${b.delay}s` }} />
            ))}
          </div>
          <div className={s.flotar}>
            {BIDONES.map((b, i) => (
              <div key={b.src} className={s.bidon} style={{ animationDelay: `${i * 4}s` }}>
                <Image src={b.src} alt={`Bidón Holistic ${b.linea} de 20 litros`} width={1086} height={1448} priority={i === 0} sizes="(max-width: 900px) 52vw, 340px" />
              </div>
            ))}
          </div>
          <div className={s.sombra} aria-hidden="true" />
          <div className={s.leyendas}>
            {BIDONES.map((b, i) => (
              <span key={b.src} className={s.leyenda} style={{ animationDelay: `${i * 4}s` }}>
                <b style={{ color: b.color }}>{b.linea}</b> · {b.texto} · 20 L
              </span>
            ))}
          </div>
        </div>

        <svg className={`${s.onda} ${s.ondaAtras}`} viewBox="0 0 2880 120" preserveAspectRatio="none" aria-hidden="true"><path d={ONDA} /></svg>
        <svg className={`${s.onda} ${s.ondaFrente}`} viewBox="0 0 2880 120" preserveAspectRatio="none" aria-hidden="true"><path d={ONDA} /></svg>
      </section>

      {/* ---------- Acceso ---------- */}
      <section className={s.lado}>
        <div className={s.franjas} aria-hidden="true"><i /><i /><i /><i /></div>
        <div className={`${s.marco} ${error ? s.sacudir : ""}`}>
          <form className={s.caja} method="post" action="/api/acceso">
            <div className={s.marcaChica}>
              <Image src="/marca/holistic-isotipo.svg" alt="" width={34} height={34} unoptimized className={s.h} />
              <span>Club · Sistema integral</span>
            </div>
            <h1 className={s.titulo}>Demo privada</h1>
            <p className="muted">Propuesta para Holistic. Ingresá la contraseña que te pasamos para ver el prototipo.</p>
            <input type="hidden" name="volver" value={destinoSeguro(volver)} />
            <label htmlFor="clave">Contraseña</label>
            <input id="clave" name="clave" type="password" autoComplete="current-password" autoFocus required className={s.input} />
            {error && <p className={s.error} role="alert">La contraseña no es correcta. Probá de nuevo.</p>}
            <button type="submit" className={s.entrar}>
              Entrar <span aria-hidden="true">→</span>
            </button>
            <p className={s.pie}>Prototipo con datos de ejemplo. Nada de lo que se ve es información real del club.</p>
          </form>
        </div>
      </section>
    </main>
  );
}
