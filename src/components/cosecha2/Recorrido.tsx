"use client";

// Recorrido de un lote, de semilla a socio, con la ola de la etiqueta como
// hilo: una S que baja por la página y une los seis pasos. Cada tramo lleva
// el color de su parte (Part 1 verde, Part 2 celeste, Part 3 violeta, Part 4
// rosa); calidad, el verde de la etiqueta y del sello; la dispensa es la
// llegada, con la bandera a cuadros. Lo que todavía no pasó va punteado.

import type { CSSProperties } from "react";
import { Bandera } from "@/components/carrera";
import type { EventoLote, Lote } from "@/lib/data";
import { fechaDiaMes } from "@/lib/format";
import s from "./cosecha2.module.css";

type FaseId = "semilla" | "vege" | "flora" | "secado" | "calidad" | "dispensa";

const FASES: { id: FaseId; nombre: string; parte: string; color: string; vacio: string }[] = [
  { id: "semilla", nombre: "Semilla", parte: "Part 1 · raíz", color: "var(--verde)", vacio: "Sin esquejes registrados." },
  { id: "vege", nombre: "Vege", parte: "Part 2 · vege y preflora", color: "var(--celeste)", vacio: "Todavía no se trasplantó." },
  { id: "flora", nombre: "Flora", parte: "Part 3 · floración", color: "var(--violeta)", vacio: "Todavía no pasó a flora." },
  { id: "secado", nombre: "Secado", parte: "Part 4 · cosecha y secado", color: "var(--rosa)", vacio: "Todavía no se cosechó." },
  { id: "calidad", nombre: "Calidad", parte: "Laboratorio y sello", color: "var(--etiqueta)", vacio: "Falta el análisis y la liberación." },
  { id: "dispensa", nombre: "Dispensa", parte: "Llegada al socio", color: "var(--tinta)", vacio: "Todavía no llegó a ningún socio." },
];

/** En qué paso del recorrido cae cada evento del lote. */
function faseDe(paso: string): FaseId {
  if (/esqueje|semilla/i.test(paso)) return "semilla";
  if (/trasplante|vege/i.test(paso)) return "vege";
  if (/flora/i.test(paso)) return "flora";
  if (/cosecha|secado|envasado|curado/i.test(paso)) return "secado";
  if (/dispens|agotado|retiro/i.test(paso)) return "dispensa";
  return "calidad"; // análisis, liberado, cuarentena, disponible, recall
}

// Tramo de S entre dos nodos: tangentes verticales en las puntas, así los
// tramos se encadenan sin quiebre. Alterna de izquierda a derecha.
const TRAMO = ["M11 0C11 50 35 50 35 100", "M35 0C35 50 11 50 11 100"];

export function Recorrido({ lote, extra = [] }: { lote: Lote; extra?: EventoLote[] }) {
  const todos = [...lote.eventos, ...extra].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const agotado = lote.estado === "Agotado";
  // Un lote agotado llegó a la dispensa aunque sus retiros no estén en la muestra.
  const fases = FASES.map((f) => {
    const ev = todos.filter((e) => faseDe(e.paso) === f.id);
    return { ...f, ev, hecho: ev.length > 0 || (f.id === "dispensa" && agotado) };
  });
  const bloqueado = lote.estado === "Cuarentena";
  const llego = fases[5].hecho;
  return (
    // key: al cambiar de lote, el hilo se vuelve a dibujar de arriba abajo
    <ol key={lote.id} className={s.hilo} aria-label={`Recorrido del lote ${lote.id}, de semilla a socio`}>
      {fases.map((f, i) => {
        const hecho = f.hecho;
        const sigue = i < fases.length - 1 ? fases[i + 1].hecho : false;
        const crit = f.id === "calidad" && bloqueado;
        const color = crit ? "var(--crit)" : f.color;
        const desde = f.ev[0]?.fecha;
        const hasta = f.ev[f.ev.length - 1]?.fecha;
        const ultimo = i === fases.length - 1;
        return (
          <li key={f.id} className={`${s.paso} ${hecho ? "" : s.pasoPend} ${crit ? s.pasoCrit : ""}`} style={{ "--c": color, "--i": i } as CSSProperties}>
            <span className={s.hiloCol} aria-hidden="true">
              {!ultimo && (
                <svg className={`${s.hiloSeg} ${hecho && sigue ? "" : s.hiloPend}`} viewBox="0 0 46 100" preserveAspectRatio="none">
                  <path d={TRAMO[i % 2]} vectorEffect="non-scaling-stroke" />
                </svg>
              )}
              {/* Nodo centrado en la punta del tramo: x=11 o x=35 de 46 (sirve con cualquier ancho de columna) */}
              <span
                className={`${s.nodo} ${!hecho ? s.nodoPend : ""} ${(ultimo && llego) || crit ? s.nodoBandera : ""}`}
                style={{ left: `calc(${i % 2 ? 76.1 : 23.9}% - 12px)` }}
              >
                {ultimo && llego ? <Bandera tipo="cuadros" size={16} /> : crit ? <Bandera tipo="roja" size={16} /> : i + 1}
              </span>
            </span>
            <div className={s.pasoCuerpo}>
              <div className={s.pasoHead}>
                <span className={s.pasoNombre}>{f.nombre}</span>
                <span className="rotulo">{crit ? "En cuarentena" : f.parte}</span>
                {desde && <span className={s.pasoFecha}>{desde === hasta ? fechaDiaMes(desde) : `${fechaDiaMes(desde)} → ${fechaDiaMes(hasta)}`}</span>}
              </div>
              {f.ev.length ? (
                <ul className={s.pasoEv}>
                  {f.ev.map((e, k) => (
                    <li key={`${e.fecha}-${e.paso}-${k}`}>
                      <span>{fechaDiaMes(e.fecha)}</span>
                      <span><b>{e.paso}.</b> {e.detalle} · {e.responsable}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={s.pasoVacio}>{hecho ? "Se dispensó completo: el lote está agotado." : f.vacio}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
