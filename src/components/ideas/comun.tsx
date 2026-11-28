"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { MODULOS, NIVEL_COLOR, esPantallaSuelta, type EtapaIdea, type Idea } from "@/lib/data/ideas";
import s from "./ideas.module.css";

/** Pasa un color como variable CSS --c (la usan los estilos del módulo). */
export const cv = (c: string) => ({ "--c": c }) as CSSProperties;

export const ETAPA_COLOR: Record<string, string> = {
  "1": "#5fd38d",
  "2": "#5ec8e8",
  "3": "#a98bf0",
  "4": "#f28ab8",
  marca: "#e9e6d6",
};
export const colorEtapa = (e: EtapaIdea) => ETAPA_COLOR[String(e)];

/** Link a un módulo del prototipo. Las pantallas sueltas (vitrina, TV, pasaporte) abren en otra pestaña. */
export function ModLink({ ruta, className, style, children, title }: { ruta: string; className?: string; style?: CSSProperties; children: ReactNode; title?: string }) {
  if (esPantallaSuelta(ruta)) {
    return (
      <a href={ruta} target="_blank" rel="noreferrer" className={className} style={style} title={title}>
        {children}
      </a>
    );
  }
  return (
    <Link href={ruta} className={className} style={style} title={title}>
      {children}
    </Link>
  );
}

export const nombreModulo = (ruta: string) => MODULOS[ruta] ?? ruta;

export function IrAlModulo({ ruta }: { ruta: string }) {
  return (
    <ModLink ruta={ruta} className={s.goLink}>
      Ver en {nombreModulo(ruta)} {esPantallaSuelta(ruta) ? "↗" : "→"}
    </ModLink>
  );
}

export function NivelBadge({ idea }: { idea: Idea }) {
  if (!idea.ranking) return null;
  const r = idea.ranking;
  return (
    <span className={s.lvl} style={cv(NIVEL_COLOR[r.nivel])} title={`Puesto ${r.puesto} del ${r.lista === "top30" ? "top 30 de las 160 ideas" : "top 15 de fertilizantes"}`}>
      #{r.puesto} de {r.lista === "top30" ? 30 : 15} · {r.nivel}
    </span>
  );
}
