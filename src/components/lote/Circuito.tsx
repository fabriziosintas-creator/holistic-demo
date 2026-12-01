"use client";

// El recorrido del lote como una vuelta a un circuito. El trazado va inclinado
// a 15°, como la H del isotipo y el HOLISTIC en cursiva. Cada curva es una
// etapa: los pianos (los cordones de la curva) llevan el color de su parte del
// plan y la trazada se pinta detrás del auto a medida que bajás. La línea de
// largada es también la meta: la semilla larga, la dispensa cruza la bandera a
// cuadros. Si el lote todavía no llegó, el auto se queda donde está el lote.
//
// El auto avanza con el scroll (GSAP ScrollTrigger + getPointAtLength, sin
// plugins pagos): cada tarjeta de curva maneja su tramo de pista. Con
// "reducir movimiento" el circuito queda dibujado y el auto quieto en su lugar.

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useId, useRef, useState, type CSSProperties } from "react";
import { Bandera } from "@/components/carrera";
import type { Lote } from "@/lib/data";
import { fechaDiaMes, fmt } from "@/lib/format";
import type { Curva, Vuelta } from "./etapas";
import s from "./lote.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/* ---------- Geometría del circuito (viewBox 320 × 200) ----------
   Rectas a 0° y a 75° (la inclinación de la H), curvas como arcos de Bézier.
   Cada sector arranca donde termina el anterior; el último cierra en la meta. */
const LARGADA: [number, number] = [140.1, 152.6];
const INICIO_SECTOR: [number, number][] = [[140.1, 152.6], [264.1, 103.5], [231.8, 35.4], [124.4, 63.4], [49.2, 102.7], [88.1, 152.6]];
const SECTORES = [
  "L214.1 152.6C235.8 152.6 254.8 138 260.5 117L264.1 103.5",
  "L272.9 70.7C277.7 52.9 264.3 35.4 245.8 35.4L231.8 35.4",
  "L225.8 35.4C200.8 35.4 200.8 63.4 175.8 63.4L124.4 63.4",
  "L90.4 63.4C72.3 63.4 56.4 75.6 51.7 93.1L49.2 102.7",
  "L47.3 109.8C41.5 131.4 57.7 152.6 80.1 152.6L88.1 152.6",
  "C97.1 152.6 97.1 164.6 106.1 164.6L112.1 164.6C121.1 164.6 121.1 152.6 130.1 152.6L140.1 152.6",
];
const PISTA = `M${LARGADA[0]} ${LARGADA[1]}${SECTORES.join("")}Z`;
const TRAMO = SECTORES.map((d, i) => `M${INICIO_SECTOR[i][0]} ${INICIO_SECTOR[i][1]}${d}`);
// Solo la parte curva de cada sector lleva pianos (la última es una chicana doble).
const PIANOS = [
  ["M214.1 152.6C235.8 152.6 254.8 138 260.5 117"],
  ["M272.9 70.7C277.7 52.9 264.3 35.4 245.8 35.4"],
  ["M225.8 35.4C200.8 35.4 200.8 63.4 175.8 63.4"],
  ["M90.4 63.4C72.3 63.4 56.4 75.6 51.7 93.1"],
  ["M47.3 109.8C41.5 131.4 57.7 152.6 80.1 152.6"],
  ["M88.1 152.6C97.1 152.6 97.1 164.6 106.1 164.6", "M112.1 164.6C121.1 164.6 121.1 152.6 130.1 152.6"],
];
// Número de curva por fuera del vértice y su fecha al lado.
const MARCAS: { m: [number, number]; t: [number, number]; a: "start" | "middle" | "end" }[] = [
  { m: [256, 159], t: [268, 159], a: "start" },
  { m: [288, 30], t: [288, 13], a: "middle" },
  { m: [186, 24], t: [174, 24], a: "end" },
  { m: [50, 62], t: [38, 62], a: "end" },
  { m: [33, 148], t: [33, 166], a: "middle" },
  { m: [106, 184], t: [94, 184], a: "end" },
];

/** "22 jun → 06 jul", "20 nov → hoy", "Pendiente". */
export function rango(c: Curva): string {
  if (c.estado === "pendiente") return c.previstos[0] ? `Previsto ${fechaDiaMes(c.previstos[0].fecha)}` : "Pendiente";
  if (!c.desde) return c.estado === "roja" ? "Bandera roja" : "Sin fecha";
  if (c.estado === "curso" || c.estado === "roja") return `${fechaDiaMes(c.desde)} → hoy`;
  return c.desde === c.hasta || !c.hasta ? fechaDiaMes(c.desde) : `${fechaDiaMes(c.desde)} → ${fechaDiaMes(c.hasta)}`;
}

export function Circuito({ lote, vuelta, colorGen, quieto }: { lote: Lote; vuelta: Vuelta; colorGen: string; quieto: boolean }) {
  const raiz = useRef<HTMLDivElement>(null);
  const cuadros = `meta-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  // -1 en boxes, 0 a 5 la curva que estás leyendo, 6 la meta. Arranca donde está el lote.
  const [tramo, setTramo] = useState(vuelta.completa ? 6 : vuelta.llego);
  const { curvas, llego, completa, roja } = vuelta;

  useGSAP(
    () => {
      const el = raiz.current;
      if (!el) return;
      const tramos = gsap.utils.toArray<SVGPathElement>("[data-trazada]", el);
      const tarjetas = gsap.utils.toArray<HTMLElement>("[data-curva]", el);
      const auto = el.querySelector<SVGGElement>("[data-auto]");
      const mapa = el.querySelector<HTMLElement>("[data-mapa]");
      const lista = el.querySelector<HTMLElement>("[data-curvas]");
      if (!auto || !lista || tramos.length !== 6 || tarjetas.length !== 6) return;

      const largos = tramos.map((p) => p.getTotalLength());
      // Dónde empieza cada sector sobre la vuelta completa.
      const desde = largos.map((_, i) => largos.slice(0, i).reduce((a, l) => a + l, 0));
      const total = desde[5] + largos[5];
      // Hasta dónde puede llegar el auto: la meta, o el lugar donde está el lote hoy.
      const tope = completa ? total : desde[llego] + largos[llego] * (roja ? 0.4 : 0.55);
      tramos.forEach((p, i) => { p.style.strokeDasharray = `${largos[i]} ${largos[i]}`; });

      const dibujar = (l: number) => {
        const v = Math.max(0, Math.min(l, total));
        let i = 0;
        while (i < 5 && v > desde[i] + largos[i]) i++;
        const local = Math.min(largos[i], Math.max(0, v - desde[i]));
        const p = tramos[i].getPointAtLength(local);
        const adelante = local + 0.6 <= largos[i];
        const q = tramos[i].getPointAtLength(adelante ? local + 0.6 : Math.max(0, local - 0.6));
        const ang = (Math.atan2(adelante ? q.y - p.y : p.y - q.y, adelante ? q.x - p.x : p.x - q.x) * 180) / Math.PI;
        auto.setAttribute("transform", `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${ang.toFixed(1)})`);
        tramos.forEach((t, j) => {
          const pintado = Math.max(0, Math.min(largos[j], v - desde[j]));
          t.style.strokeDashoffset = String(largos[j] - pintado);
        });
      };
      auto.style.opacity = "1";

      if (quieto) {
        dibujar(tope);
        return;
      }

      const proxy = { l: 0 };
      dibujar(0);
      const ir = gsap.quickTo(proxy, "l", { duration: 0.45, ease: "power3.out", onUpdate: () => dibujar(proxy.l) });
      let ultimo = -2;
      // La línea de lectura: en el celular, un poco debajo del mapa pegado arriba; en escritorio, el medio.
      const medir = () => {
        const alto = window.innerHeight;
        const angosto = window.matchMedia("(max-width: 899px)").matches;
        const piso = angosto && mapa ? mapa.getBoundingClientRect().bottom : 0;
        const linea = angosto ? piso + (alto - piso) * 0.4 : alto * 0.5;
        let l = 0;
        let t = -1;
        for (let i = 0; i < 6; i++) {
          const r = tarjetas[i].getBoundingClientRect();
          if (linea < r.top) break;
          const f = Math.min(1, (linea - r.top) / Math.max(1, r.height));
          l = desde[i] + f * largos[i];
          t = i === 5 && f >= 1 ? 6 : i;
        }
        ir(Math.min(l, tope));
        const nuevo = t === 6 && !completa ? 5 : t;
        if (nuevo !== ultimo) {
          ultimo = nuevo;
          setTramo(nuevo);
        }
      };
      ScrollTrigger.create({ trigger: lista, start: "top bottom", end: "bottom top", onUpdate: medir, onRefresh: medir, onLeave: medir, onLeaveBack: medir });
      medir();
    },
    { scope: raiz, dependencies: [quieto, lote.id, llego, completa, roja], revertOnUpdate: true },
  );

  const etiquetaFinal = completa
    ? vuelta.dispensa.agotado ? "El lote completó la vuelta y ya se dispensó completo." : "El lote completó la vuelta y está en la dispensa."
    : roja ? "Bandera roja en calidad: el lote está en cuarentena." : `El lote va por la curva ${llego + 1}, ${curvas[llego].nombre}.`;
  const aria = `Circuito del lote ${lote.id}, una vuelta en seis curvas: ${curvas
    .map((c) => `${c.n}, ${c.nombre}${c.desde && c.estado !== "pendiente" ? `, ${fechaDiaMes(c.desde)}` : ", pendiente"}`)
    .join("; ")}. ${etiquetaFinal}`;

  return (
    <div ref={raiz} className={s.circuito}>
      <div className={s.mapaPega} data-mapa="">
        <div className={`etq ${s.mapa}`}>
          <div className={s.lienzo}>
            <svg viewBox="0 0 320 200" className={s.mapaSvg} role="img" aria-label={aria}>
              <defs>
                <pattern id={cuadros} width="5" height="5" patternUnits="userSpaceOnUse">
                  <rect width="5" height="5" fill="#fbfaf6" />
                  <rect width="2.5" height="2.5" fill="#0b0d0c" />
                  <rect x="2.5" y="2.5" width="2.5" height="2.5" fill="#0b0d0c" />
                </pattern>
              </defs>
              {/* Pianos: bloques del color de la curva, debajo del borde de la pista */}
              {PIANOS.map((ds, i) =>
                ds.map((d) => (
                  <g key={d}>
                    <path d={d} className={s.pianoBase} />
                    <path d={d} className={s.piano} style={{ stroke: curvas[i].color }} />
                  </g>
                )),
              )}
              {/* La pista: borde de tinta y calzada blanca (bordes de 1,75, como los íconos de la marca) */}
              <path d={PISTA} className={s.asfalto} />
              <path d={PISTA} className={s.calzada} />
              {/* Lo que falta recorrer, punteado; la trazada del lote se pinta encima.
                  Sale sin pintar: el script mide la pista y la pinta (entera si hay que reducir movimiento). */}
              <path d={PISTA} className={s.guia} />
              {TRAMO.map((d, i) => (
                <path
                  key={d}
                  d={d}
                  data-trazada=""
                  className={s.trazada}
                  style={{ stroke: curvas[i].estado === "roja" ? "var(--roja)" : curvas[i].color, strokeDasharray: "0 999" }}
                />
              ))}
              {/* Largada y meta */}
              <rect x="137.5" y="145" width="5" height="15" fill={`url(#${cuadros})`} />
              {MARCAS.map((m, i) => {
                const c = curvas[i];
                return (
                  <g key={i} className={`${s.marca} ${tramo === i ? s.marcaOn : ""} ${c.estado === "pendiente" ? s.marcaPend : ""}`} style={{ "--c": c.color } as CSSProperties}>
                    <circle cx={m.m[0]} cy={m.m[1]} r="8" />
                    <text x={m.m[0]} y={m.m[1] + 0.5} className={s.marcaNum}>{c.n}</text>
                    <text x={m.t[0]} y={m.t[1] + 0.5} textAnchor={m.a} className={s.marcaFecha}>
                      {c.estado === "pendiente" || !c.desde ? "—" : fechaDiaMes(c.desde).toUpperCase()}
                    </text>
                  </g>
                );
              })}
              {roja && (
                <g transform="translate(10 118)">
                  <Bandera tipo="roja" size={17} />
                </g>
              )}
              <g transform="translate(146 161)">
                <g className={`${s.meta} ${tramo === 6 ? s.metaOn : ""}`}>
                  <g className={s.metaTela}>
                    <Bandera tipo="cuadros" size={19} />
                  </g>
                </g>
              </g>
              {/* El auto: fórmula genérica vista desde arriba, de tinta, con la franja del color de la genética */}
              <g data-auto="" className={s.auto} transform={`translate(${LARGADA[0]} ${LARGADA[1]})`}>
                <rect x="-8.2" y="-4.4" width="2.4" height="8.8" rx=".5" />
                <rect x="-6" y="-4.9" width="3.8" height="2.2" rx=".7" />
                <rect x="-6" y="2.7" width="3.8" height="2.2" rx=".7" />
                <rect x="2.4" y="-4.6" width="3.2" height="2" rx=".7" />
                <rect x="2.4" y="2.6" width="3.2" height="2" rx=".7" />
                <path d="M-6.2 -2.3L-.5 -2.6L7.6 -.8V.8L-.5 2.6L-6.2 2.3Z" />
                <rect x="7" y="-4.2" width="1.7" height="8.4" rx=".5" />
                <path d="M-3.4 -1.1H1.6L3.4 0L1.6 1.1H-3.4Z" style={{ fill: colorGen }} />
              </g>
            </svg>
            {/* El tablero va en el centro del circuito (la info está en las tarjetas, para lectores de pantalla) */}
            <div className={s.lectura} aria-hidden="true">
              <Lectura tramo={tramo} vuelta={vuelta} lote={lote} />
            </div>
          </div>
        </div>
      </div>

      <ol className={s.curvas} data-curvas="" aria-label={`Etapas del lote ${lote.id}`}>
        {curvas.map((c, i) => (
          <TarjetaCurva key={c.id} c={c} activa={tramo === i} vuelta={vuelta} lote={lote} />
        ))}
      </ol>
    </div>
  );
}

/** Lo que dice el tablero en el centro del circuito: dónde va el auto. */
function Lectura({ tramo, vuelta, lote }: { tramo: number; vuelta: Vuelta; lote: Lote }) {
  if (tramo < 0) {
    return (
      <>
        <span className={s.lecturaRot}>Vuelta del lote</span>
        <b className={s.lecturaNombre}>Largada</b>
        <span className={s.lecturaDato}>Siembra {fechaDiaMes(lote.siembra)}</span>
      </>
    );
  }
  if (tramo > 5) {
    return (
      <>
        <span className={s.lecturaRot}>{vuelta.dispensa.agotado ? "Agotado" : "En dispensa"}</span>
        <b className={s.lecturaNombre}>Meta</b>
        <span className={s.lecturaDato}>Vuelta completa</span>
      </>
    );
  }
  const c = vuelta.curvas[tramo];
  return (
    <>
      <span className={s.lecturaRot}>Curva {c.n} de 6</span>
      <b className={s.lecturaNombre} style={{ color: c.estado === "pendiente" ? "var(--muted)" : c.estado === "roja" ? "var(--crit)" : c.color }}>{c.nombre}</b>
      <span className={s.lecturaDato}>{tramo > vuelta.llego ? "El lote todavía no llegó" : rango(c)}</span>
    </>
  );
}

const ESTADO: Record<Curva["estado"], string> = { hecha: "Hecha", curso: "En curso", pendiente: "Pendiente", roja: "En cuarentena" };

function TarjetaCurva({ c, activa, vuelta, lote }: { c: Curva; activa: boolean; vuelta: Vuelta; lote: Lote }) {
  const d = vuelta.dispensa;
  const esMeta = c.id === "dispensa" && vuelta.completa;
  const estado = esMeta ? (d.agotado ? "Agotado" : "En dispensa") : ESTADO[c.estado];
  return (
    <li
      data-curva={c.n}
      data-activa={activa ? "" : undefined}
      className={`${s.curva} ${s[`curva_${c.estado}`] ?? ""}`}
      style={{ "--c": c.color } as CSSProperties}
    >
      <div className={s.curvaHead}>
        <span className={s.curvaNum} aria-hidden="true">{c.n}</span>
        <div className={s.curvaTit}>
          <span className="rotulo">Curva {c.n} · {c.parte}</span>
          <h3 className={s.curvaNombre}>{c.nombre}</h3>
        </div>
      </div>
      <div className={s.curvaMeta}>
        <span className={s.curvaFecha}>{rango(c)}</span>
        <span className={s.curvaEstado}>
          {c.estado === "roja" ? <Bandera tipo="roja" size={15} /> : esMeta ? <Bandera tipo="cuadros" size={15} /> : <i className={s.estadoLuz} aria-hidden="true" />}
          {estado}
        </span>
      </div>

      {c.eventos.length > 0 && (
        <ul className={s.eventos}>
          {c.eventos.map((e, k) => (
            <li key={`${e.fecha}-${e.paso}-${k}`}>
              <time dateTime={e.fecha}>{fechaDiaMes(e.fecha)}</time>
              <span><b>{e.paso}.</b> {e.detalle} <span className={s.resp}>· {e.responsable}</span></span>
            </li>
          ))}
        </ul>
      )}
      {c.previstos.length > 0 && (
        <ul className={`${s.eventos} ${s.previstos}`}>
          {c.previstos.map((e, k) => (
            <li key={`${e.fecha}-${e.paso}-${k}`}>
              <time dateTime={e.fecha}>{fechaDiaMes(e.fecha)}</time>
              <span><b>{e.paso}</b> (previsto). {e.detalle}</span>
            </li>
          ))}
        </ul>
      )}
      {c.eventos.length === 0 && c.previstos.length === 0 && !esMeta && <p className={s.curvaVacio}>{c.vacio}</p>}

      {c.id === "calidad" && lote.analisis && c.estado !== "pendiente" && (
        <a href="#analisis" className={s.curvaLink}>
          THC {fmt(lote.analisis.thc, 1)} % · CBD {fmt(lote.analisis.cbd, 1)} % · ver el análisis
        </a>
      )}
      {esMeta && (
        <>
          <dl className={s.boxes}>
            <div><dt>Retiros</dt><dd>{fmt(d.retiros)}</dd></div>
            <div><dt>Dispensado</dt><dd>{fmt(d.gramos)} g</dd></div>
            <div><dt>Quedan</dt><dd>{fmt(d.stock)} g</dd></div>
          </dl>
          <p className={s.curvaVacio}>
            {d.agotado ? "Se dispensó completo: el lote está agotado." : "Llegó a la dispensa. Cada retiro queda registrado con este código de lote."}
          </p>
        </>
      )}
    </li>
  );
}
