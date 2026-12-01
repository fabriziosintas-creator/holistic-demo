"use client";

// Tablero de instrumentos de Cultivo y Automatización: una etiqueta pegada con
// los indicadores en fila (rótulo mono → número expandido → detalle), y el
// sensor como reloj de aguja con la zona verde = rango objetivo de la etapa.

import type { CSSProperties, ReactNode } from "react";
import { Reloj } from "@/components/marca2/Instrumentos";
import { enRango } from "@/lib/data";
import { clamp } from "@/lib/format";
import s from "./tablero.module.css";

/** Fila de instrumentos sobre una etiqueta pegada. */
export function Tablero({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <section className={`etq ${s.tablero} ${className ?? ""}`} aria-label={label}>
      {children}
    </section>
  );
}

/** Un instrumento del tablero. */
export function Instrumento({ rotulo, valor, indicador, detalle, tono, i = 0 }: {
  rotulo: ReactNode;
  valor: ReactNode;
  indicador?: ReactNode;
  detalle?: ReactNode;
  tono?: "ok" | "warn";
  i?: number;
}) {
  return (
    <div className={s.instr} style={{ animationDelay: `${120 + i * 70}ms` }}>
      <span className="rotulo">{rotulo}</span>
      <span className={s.cuerpo}>
        <span className={`numero ${s.valor} ${tono === "warn" ? s.warn : ""}`}>{valor}</span>
        {indicador && <span className={s.indicador}>{indicador}</span>}
      </span>
      {detalle && <span className={`${s.detalle} ${tono === "warn" ? s.detalleWarn : ""}`}>{detalle}</span>}
    </div>
  );
}

/** Sensor como reloj analógico: aguja = lectura, zona verde = objetivo de la etapa.
 *  Se lee entero (aria-label con la lectura real, no el % de la escala). */
export function RelojSensor({ etiqueta, valor, escala, rango, texto, objetivo, style }: {
  etiqueta: string;
  valor: number;
  /** Mínimo y máximo de la escala del reloj. */
  escala: [number, number];
  rango: [number, number];
  texto: string;
  objetivo: string;
  style?: CSSProperties;
}) {
  const n = (v: number) => clamp((v - escala[0]) / (escala[1] - escala[0]), 0, 1);
  const ok = enRango(valor, rango);
  return (
    <figure className={`${s.sensor} ${ok ? "" : s.sensorFuera}`} style={style} role="img" aria-label={`${etiqueta}: ${texto}. Objetivo ${objetivo}. ${ok ? "En rango" : "Fuera de rango"}`}>
      <span className={s.sensorReloj} aria-hidden="true">
        <Reloj valor={n(valor)} zona={[n(rango[0]), n(rango[1])]} etiqueta={etiqueta} alerta={!ok} />
      </span>
      <figcaption aria-hidden="true" className={s.sensorTxt}>
        <span className="rotulo">{etiqueta}</span>
        <b>{texto}</b>
        <span>obj. {objetivo}</span>
      </figcaption>
    </figure>
  );
}
