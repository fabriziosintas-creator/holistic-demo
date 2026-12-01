"use client";

// El resto del pasaporte: plan de nutrición, sello de calidad, verificación del
// precinto, QR para compartir y el aviso de lote no encontrado.

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useRef, useState } from "react";
import { Bandera } from "@/components/carrera";
import { Sello } from "@/components/cultivo/piezas";
import { IdeaTag, QR } from "@/components/ui";
import { PROD, planNutricion, type Lote } from "@/lib/data";
import { lineaDePlan } from "@/lib/data/cultivo";
import s from "./lote.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** La H del isotipo, inclinada 15°: la firma de la marca arriba del pasaporte. */
export function Isotipo({ size = 26 }: { size?: number }) {
  return (
    <svg viewBox="4 20 76 62" width={size} height={(size * 62) / 76} aria-hidden="true" focusable="false">
      <path d="M20.3,20.7h20.3l-5.8,21.4h18.5l5.8-21.4h20.3L63.1,81.4H42.8l5.8-21.7H30.1l-5.8,21.7H4L20.3,20.7z" fill="currentColor" />
    </svg>
  );
}

/* Íconos propios: trazo 1,75 y terminaciones rectas */
function Tilde() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className={s.ico}>
      <path d="M3 8.6l3.1 3L13 4.6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" />
    </svg>
  );
}
function Cruz() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className={s.ico}>
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" />
    </svg>
  );
}

/* ---------- Nutrición ---------- */
export function Nutricion({ lote }: { lote: Lote }) {
  const linea = lineaDePlan(lote.plan);
  const plan = planNutricion(linea, "fotoperiodica");
  const prods = [...new Set(plan.flatMap((w) => w.productos.map((p) => p.id)))];
  return (
    <section className={`card ${s.nutri}`} aria-labelledby="nutri-titulo">
      <span className="rotulo">Plan de nutrición · {plan.length} semanas</span>
      <h2 id="nutri-titulo">Nutrido con la Línea {linea} de Holistic</h2>
      <p className={s.texto}>Este lote se alimentó semana a semana con el plan de nutrición Holistic. Así se usó cada producto:</p>
      <ul className={s.prods}>
        {prods.map((p) => (
          <li key={p} className={s.prod} style={{ ["--p" as string]: PROD[p].color }}>{PROD[p].nombre}</li>
        ))}
      </ul>
      {/* Una columna por semana, con los productos de esa semana apilados; inclinadas como la H */}
      <div className={s.semanas} role="img" aria-label={`Productos por semana: ${plan.map((w) => `semana ${w.semana}, ${w.productos.map((p) => PROD[p.id].nombre).join(" y ")}`).join("; ")}`}>
        {plan.map((w) => (
          <i key={w.semana} title={`Semana ${w.semana}: ${w.productos.map((p) => PROD[p.id].nombre).join(" + ")}`}>
            {w.productos.map((p) => <span key={p.id} style={{ background: PROD[p.id].color }} />)}
          </i>
        ))}
      </div>
      <div className={s.semanasPie}><span>Semana 1</span><span>Semana {plan.length}</span></div>
      <div className={s.casa}>
        <b>¿Cultivás en casa?</b>
        <span>Pedí el mismo plan de la Línea {linea} en el growshop Holistic y sumá Holistic Points con cada compra.</span>
      </div>
    </section>
  );
}

/* ---------- Sello de calidad ---------- */
export function SelloCalidad({ lote, sello, quieto }: { lote: Lote; sello: { ok: boolean; criterios: { texto: string; ok: boolean }[] }; quieto: boolean }) {
  const raiz = useRef<HTMLElement>(null);
  // El sello se estampa: entra grande y girado, golpea y queda apenas torcido.
  useGSAP(
    () => {
      if (quieto || !raiz.current) return;
      gsap.from("[data-estampa]", {
        scale: 1.8, rotate: -34, opacity: 0, duration: 0.55, ease: "back.out(2.4)",
        scrollTrigger: { trigger: raiz.current, start: "top 75%" },
      });
      gsap.from("[data-criterio]", {
        x: -10, opacity: 0, stagger: 0.07, duration: 0.4, ease: "power3.out",
        scrollTrigger: { trigger: raiz.current, start: "top 75%" },
      });
    },
    { scope: raiz, dependencies: [quieto, lote.id], revertOnUpdate: true },
  );
  return (
    <section ref={raiz} className={`card ${s.sello}`} aria-labelledby="sello-titulo">
      <div className={s.selloTexto}>
        <div className={s.secCab}>
          <h2 id="sello-titulo">Sello de calidad Holistic</h2>
          <IdeaTag>Sello de calidad Holistic</IdeaTag>
        </div>
        <ul className={s.criterios}>
          {sello.criterios.map((c) => (
            <li key={c.texto} data-criterio="" className={c.ok ? s.critOk : s.critNo}>
              {c.ok ? <Tilde /> : <Cruz />}
              <span>{c.texto}<span className={s.srOnly}>{c.ok ? ": cumplido" : ": no cumplido"}</span></span>
            </li>
          ))}
        </ul>
      </div>
      <div className={s.selloGrande} data-estampa="">
        <Sello ok={sello.ok} size={124} />
      </div>
    </section>
  );
}

/* ---------- Precinto ---------- */
export function Precinto({ lote }: { lote: Lote }) {
  const [num, setNum] = useState("");
  const [res, setRes] = useState<boolean | null>(null);
  if (lote.precinto === "—") return null;
  return (
    <section className={`card etq ${s.precinto}`} aria-labelledby="precinto-titulo">
      <div className={s.secCab}>
        <h2 id="precinto-titulo">Verificá tu precinto</h2>
        <IdeaTag>Precinto de seguridad</IdeaTag>
      </div>
      <p className={s.texto}>Escribí el número que trae el precinto de tu frasco. Si no coincide, el frasco no es original.</p>
      <form
        className={s.precintoForm}
        onSubmit={(e) => {
          e.preventDefault();
          setRes(num.trim().toUpperCase() === lote.precinto);
        }}
      >
        <input
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          placeholder="HC-000000"
          value={num}
          onChange={(e) => { setNum(e.target.value); setRes(null); }}
          aria-label="Número de precinto"
          className={s.precintoInput}
        />
        <button type="submit" className="btn green">Verificar</button>
      </form>
      <button type="button" className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => { setNum(lote.precinto); setRes(true); }}>
        Probar con el del frasco de ejemplo
      </button>
      <div aria-live="polite">
        {res === true && (
          // Acción que sale bien: cierra con el barrido de cuadros
          <div className={`alert ok ${s.resultado}`} key={`ok-${num}`}>
            <span className={s.barrido} aria-hidden="true" />
            <Bandera tipo="cuadros" size={22} />
            <div><b>Precinto original</b><span>{lote.precinto} es del lote {lote.id}.</span></div>
          </div>
        )}
        {res === false && (
          <div className={`alert crit ${s.resultado}`}>
            <Bandera tipo="roja" size={22} />
            <div><b>No coincide</b><span>Ese número no corresponde a este lote. No uses el frasco y avisá en la sede.</span></div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------- Compartir ---------- */
export function Compartir({ lote, origen }: { lote: Lote; origen: string }) {
  const url = `${origen}/lote/${lote.id}`;
  return (
    <section className={`card ${s.compartir}`} aria-labelledby="compartir-titulo">
      <div className={s.qr}>
        <QR value={url} size={132} />
        <span className={s.qrRot}>Escaneá el QR</span>
      </div>
      <div className={s.compartirTexto}>
        <h2 id="compartir-titulo">Compartí este pasaporte</h2>
        <p className={s.texto}>Es el mismo código que trae el frasco: lleva a este recorrido y al análisis del lote.</p>
        <span className={s.url}>{url}</span>
      </div>
    </section>
  );
}

/* ---------- Lote no encontrado ---------- */
export function NoEncontrado({ id, lotes }: { id: string; lotes: Lote[] }) {
  return (
    <section className={`etq ${s.noEncontrado}`} aria-labelledby="no-titulo">
      <div className={s.noBandera}>
        <Bandera tipo="amarilla" size={44} />
      </div>
      <div>
        <span className="rotulo">Código {id || "(vacío)"}</span>
        <h1 id="no-titulo" className={s.noTitulo}>No encontramos ese lote</h1>
        <p className={s.texto}>
          El código <b className="mono">{id || "(vacío)"}</b> no corresponde a ningún lote del club. Revisá que el QR no esté dañado o consultá en la sede: si el frasco no tiene un lote válido, no lo uses.
        </p>
        <span className="rotulo" style={{ display: "block", margin: "14px 0 8px" }}>Lotes de ejemplo</span>
        <div className="chips">
          {lotes.map((l) => (
            <Link key={l.id} href={`/lote/${l.id}`} className={`chip ${s.chipLote}`}>{l.id}</Link>
          ))}
        </div>
      </div>
    </section>
  );
}
