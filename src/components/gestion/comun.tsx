"use client";

// Piezas chicas compartidas por los módulos de Gestión.

import type { CSSProperties, ReactNode } from "react";
import { IdeaTag } from "@/components/ui";
import { EQUIPO } from "@/lib/data";

/** Tarjeta de una idea: título, etiqueta de la idea y contenido. */
export function Bloque({ titulo, idea, children, accion, hl, id, className, style }: {
  titulo: ReactNode;
  idea: string | string[];
  children: ReactNode;
  accion?: ReactNode;
  hl?: boolean;
  id?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const ideas = Array.isArray(idea) ? idea : [idea];
  return (
    <section id={id} className={`card ${hl ? "hl" : ""} ${className ?? ""}`} style={style}>
      <div className="card-head">
        <h2>{titulo}</h2>
        <div className="row" style={{ gap: 6 }}>
          {accion}
          {ideas.map((i) => <IdeaTag key={i}>{i}</IdeaTag>)}
        </div>
      </div>
      {children}
    </section>
  );
}

/** Separador de sección dentro de una página larga. */
export function Seccion({ titulo, sub }: { titulo: string; sub?: string }) {
  return (
    <div style={{ margin: "30px 0 12px" }}>
      <div className="phase">{titulo}</div>
      {sub && <p className="muted small" style={{ margin: "2px 0 0" }}>{sub}</p>}
    </div>
  );
}

/** Pie de tarjeta "así funcionaría" para las ideas que se muestran como ejemplo. */
export function AsiFunciona({ children }: { children: ReactNode }) {
  return <p className="note" style={{ marginTop: 10, marginBottom: 0 }}><b>Así funcionaría:</b> {children}</p>;
}

export const nombrePersona = (id: string) => EQUIPO.find((p) => p.id === id)?.nombre ?? id;
export const personaPorNombre = (nombre: string) => EQUIPO.find((p) => p.nombre === nombre);

/** Huella corta y determinista de un texto (FNV-1a), para mostrar cadenas de registros. */
export function huella(texto: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** Iniciales para avatares. */
export const iniciales = (nombre: string) => nombre.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();

export function Avatar({ nombre, color = "var(--panel-3)", size = 28 }: { nombre: string; color?: string; size?: number }) {
  return (
    <span aria-hidden style={{ width: size, height: size, borderRadius: "50%", background: color, display: "inline-grid", placeItems: "center", fontSize: size * 0.38, fontWeight: 700, flex: "none", color: "var(--fg)", border: "1px solid var(--line-2)" }}>
      {iniciales(nombre)}
    </span>
  );
}

/** Color estable por persona del equipo: tintes claros, con el texto en var(--fg). */
export const COLOR_PERSONA: Record<string, string> = {
  laura: "#ddd3f5",
  gaston: "#cfe5d5",
  mariela: "#cde3ef",
  ivan: "#f1d3e1",
  carla: "#f1e0b4",
  bruno: "#dcdcd0",
};
