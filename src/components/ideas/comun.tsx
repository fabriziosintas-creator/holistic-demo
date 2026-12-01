"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { MODULOS, NIVEL_COLOR, esPantallaSuelta, type EtapaIdea, type Idea, type NichoIdeas, type NivelRanking } from "@/lib/data/ideas";
import s from "./ideas.module.css";

/** Pasa un color como variable CSS --c (la usan los estilos del módulo) y, si hace falta,
 *  el color del texto que va encima de ese relleno como --c-fg. */
export const cv = (c: string, fg?: string): CSSProperties => (fg ? { "--c": c, "--c-fg": fg } : { "--c": c }) as unknown as CSSProperties;

/** Texto sobre el relleno de cada nivel: blanco sobre verde, oscuro sobre ámbar y naranja. */
export const NIVEL_FG: Record<NivelRanking, string> = {
  Excelente: "#fff",
  "Muy buena": "#1d1600",
  Buena: "#1d1600",
};

/** El mismo color, oscurecido para usarlo como texto chico sobre fondo claro. */
export const tinta = (c: string) => `color-mix(in srgb, ${c} 60%, var(--fg))`;

export const ETAPA_COLOR: Record<string, string> = {
  "1": "#258a4e",
  "2": "#217fae",
  "3": "#7356d0",
  "4": "#c8447e",
  marca: "#0f3a22",
};
export const colorEtapa = (e: EtapaIdea) => ETAPA_COLOR[String(e)];

/** Puesto en la grilla de largada: "01" a "16" para los nichos del club, "F1" a "F3" para las
 *  áreas de fertilizantes (como los códigos "F3.1" del documento). */
export const posicion = (n: NichoIdeas) => (n.documento === "fertilizantes" ? `F${n.numero}` : String(n.numero).padStart(2, "0"));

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
