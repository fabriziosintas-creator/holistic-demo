"use client";

// Análisis de laboratorio: la curva 5 del circuito (calidad), por eso la foto
// del laboratorio va en el duotono verde de la etiqueta. Cannabinoides en mono,
// como telemetría, con los dígitos que ruedan como un tablero al aparecer; la
// huella de terpenos en un radar con el perfil típico de la genética punteado.

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, useState } from "react";
import { Odometro } from "@/components/marca2/Instrumentos";
import { Ola } from "@/components/marca2/Ola";
import { PanelFoto } from "@/components/marca2/PanelFoto";
import { IdeaTag } from "@/components/ui";
import { GEN, TERPENOS, type Lote, type Terpeno } from "@/lib/data";
import { similitudTerpenos } from "@/lib/data/cultivo";
import { fechaCorta, fmt } from "@/lib/format";
import { FOTOS } from "@/lib/fotos";
import s from "./lote.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Radar: centro, radio y escala (0,8 % del peso seco es el borde).
const CX = 160;
const CY = 128;
const R = 74;
const MAX = 0.8;
const r2 = (n: number) => Math.round(n * 100) / 100;
const punto = (i: number, f: number): [number, number] => {
  const ang = (Math.PI * 2 * i) / TERPENOS.length - Math.PI / 2;
  return [r2(CX + Math.cos(ang) * R * f), r2(CY + Math.sin(ang) * R * f)];
};
const poligono = (vals: number[]) => vals.map((v, i) => punto(i, Math.min(1, v / MAX)).join(",")).join(" ");

const NOMBRE_TERP: Record<Terpeno, string> = { mirceno: "Mirceno", limoneno: "Limoneno", cariofileno: "Cariofileno", pineno: "Pineno", linalool: "Linalool", terpinoleno: "Terpinoleno" };

export function Laboratorio({ lote, quieto }: { lote: Lote; quieto: boolean }) {
  const g = GEN[lote.gen];
  const a = lote.analisis;
  const sim = similitudTerpenos(lote);
  const raiz = useRef<HTMLElement>(null);
  // Los números ruedan cuando la sección entra en pantalla (antes se ven quietos).
  const [encendido, setEncendido] = useState(false);

  useGSAP(
    () => {
      const el = raiz.current;
      if (quieto || !el || !a) return;
      ScrollTrigger.create({ trigger: el, start: "top 80%", once: true, onEnter: () => setEncendido(true) });
      // La huella crece desde el centro del radar.
      gsap.from("[data-radar-lote]", {
        scale: 0, svgOrigin: `${CX} ${CY}`, duration: 0.9, ease: "power3.out",
        scrollTrigger: { trigger: el.querySelector("[data-radar]") ?? el, start: "top 80%" },
      });
    },
    { scope: raiz, dependencies: [quieto, lote.id], revertOnUpdate: true },
  );

  return (
    <section ref={raiz} id="analisis" className={`etq ${s.lab}`} aria-labelledby="lab-titulo">
      <PanelFoto foto={FOTOS.laboratorio} linea="etiqueta" sizes="(max-width: 899px) 100vw, 620px" enfoque="50% 55%" className={s.labFoto}>
        <span className={s.labRot}>Curva 5 · Calidad</span>
        <Ola className={s.labOla} sentido="horizontal" color="var(--panel)" respira={false} />
      </PanelFoto>
      <div className={s.labCuerpo}>
        <div className={s.secCab}>
          <h2 id="lab-titulo">Análisis de laboratorio</h2>
          <IdeaTag>Huella química de cada lote</IdeaTag>
        </div>
        {a ? (
          <>
            <dl className={s.cann}>
              {([["THC", a.thc], ["CBD", a.cbd], ["CBG", a.cbg], ["CBN", a.cbn]] as const).map(([k, v]) => (
                <div key={k} className={k === "THC" ? s.cannThc : undefined}>
                  <dt>{k}</dt>
                  <dd>
                    {encendido ? <Odometro valor={v} dec={1} /> : <span>{fmt(v, 1)}</span>}
                    <small>%</small>
                  </dd>
                </div>
              ))}
            </dl>
            <div className={s.radarCaja} data-radar="">
              <RadarTerpenos valores={a.terpenos} tipico={g.terpenos} color={g.color} />
            </div>
            <div className={s.leyenda}>
              <span><svg viewBox="0 0 20 6" aria-hidden="true"><path d="M1 3H19" stroke={g.color} strokeWidth="3" /></svg>Este lote</span>
              <span><svg viewBox="0 0 20 6" aria-hidden="true"><path d="M1 3H19" stroke="var(--muted)" strokeWidth="1.6" strokeDasharray="4 3" /></svg>Perfil típico de {g.nombre}</span>
            </div>
            <div className={s.similitud}>
              <b className={s.simNum}>{sim}<small>%</small></b>
              <p>
                Huella de terpenos: coincide en un {sim}% con el perfil de la genética. {a.laboratorio}, {fechaCorta(a.fecha)}.
              </p>
            </div>
          </>
        ) : (
          <p className={s.labVacio}>El análisis de este lote todavía está en curso. Aparece acá apenas lo carga el laboratorio.</p>
        )}
      </div>
    </section>
  );
}

/* ---------- Radar de terpenos ---------- */
function RadarTerpenos({ valores, tipico, color }: { valores: Record<Terpeno, number>; tipico: Record<Terpeno, number>; color: string }) {
  const lote = TERPENOS.map((t) => valores[t]);
  return (
    <svg
      viewBox="0 0 320 262"
      className={s.radar}
      role="img"
      aria-label={`Huella de terpenos del lote, en % del peso seco: ${TERPENOS.map((t) => `${NOMBRE_TERP[t]} ${fmt(valores[t], 2)}`).join(", ")}`}
    >
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon key={f} points={TERPENOS.map((_, i) => punto(i, f).join(",")).join(" ")} className={f === 1 ? s.radarBorde : s.radarAro} />
      ))}
      {TERPENOS.map((t, i) => {
        const [x, y] = punto(i, 1);
        return <line key={t} x1={CX} y1={CY} x2={x} y2={y} className={s.radarEje} />;
      })}
      <polygon points={poligono(TERPENOS.map((t) => tipico[t]))} className={s.radarTipico} />
      <g data-radar-lote="">
        <polygon points={poligono(lote)} style={{ fill: color, stroke: color }} className={s.radarLote} />
        {lote.map((v, i) => {
          const [x, y] = punto(i, Math.min(1, v / MAX));
          return <circle key={TERPENOS[i]} cx={x} cy={y} r="2.6" style={{ fill: color }} />;
        })}
      </g>
      {TERPENOS.map((t, i) => {
        const [x, y] = punto(i, 1.2);
        const lado = Math.abs(x - CX) < 4 ? "middle" : x > CX ? "start" : "end";
        const arriba = i === 0;
        const abajo = i === TERPENOS.length / 2;
        const y0 = arriba ? y - 10 : abajo ? y + 2 : y - 4;
        return (
          <text key={t} x={x} y={y0} textAnchor={lado} className={s.radarTxt}>
            <tspan x={x} className={s.radarNombre}>{NOMBRE_TERP[t].toUpperCase()}</tspan>
            <tspan x={x} dy="13" className={s.radarValor}>{fmt(valores[t], 2)} %</tspan>
          </text>
        );
      })}
    </svg>
  );
}
