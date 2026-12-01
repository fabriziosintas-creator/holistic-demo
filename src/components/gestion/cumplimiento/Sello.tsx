"use client";

// Sellos de goma de la carpeta. Dos formas, las de cualquier asociación civil:
//  - redondo: el sello institucional que se apoya en cada documento de la ONG
//    (HOLISTIC CLUB arriba, ASOCIACIÓN CIVIL abajo, una banda con el estado);
//  - rect: el sello de control (acta cerrada, simulacro, conciliación).
// La inclinación sale del documento (siempre la misma para el mismo papel, como
// la mano que lo apoyó) y la tinta tiene el desgaste de un sello real: un filtro
// SVG de ruido, sin brillos ni degradés. Solo se "estampa" (cae y rebota) cuando
// cambia algo en el momento; al cargar la página los papeles ya están sellados.

import { motion } from "motion/react";
import { useId, type CSSProperties } from "react";
import { seeded } from "@/lib/format";
import s from "./sello.module.css";

export type TonoSello = "ok" | "warn" | "crit" | "tinta";

const CLASE: Record<TonoSello, string> = { ok: s.ok, warn: s.warn, crit: s.crit, tinta: s.tinta };

/** Número estable a partir de un texto (FNV-1a). */
export function hashTexto(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** Inclinación de la mano, determinista por texto: entre min y max grados, a un lado o al otro. */
export function inclinacion(semilla: string, min = 2, max = 7): number {
  const r = seeded(hashTexto(semilla));
  const g = Math.round((min + r() * (max - min)) * 10) / 10;
  return r() < 0.5 ? -g : g;
}

const MONO: CSSProperties = { fontFamily: "var(--f-mono)", fontWeight: 600 };
const DISPLAY: CSSProperties = { fontFamily: "var(--f-display)", fontStyle: "italic", fontWeight: 900, fontVariationSettings: '"wdth" 112', letterSpacing: "-0.01em" };

/** Texto que se aprieta si no entra en el ancho disponible (como el sello compuesto a mano). */
function Linea({ x, y, texto, tam, ancho, estilo }: { x: number; y: number; texto: string; tam: number; ancho: number; estilo: CSSProperties }) {
  const largo = texto.length * tam * 0.66 > ancho;
  return (
    <text x={x} y={y} textAnchor="middle" fill="currentColor" fontSize={tam} style={estilo} {...(largo ? { textLength: ancho, lengthAdjust: "spacingAndGlyphs" } : {})}>
      {texto}
    </text>
  );
}

function Tinta({ id, semilla }: { id: string; semilla: string }) {
  return (
    <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed={hashTexto(semilla) % 97} result="ruido" />
      {/* Donde el ruido sube, la tinta no agarró: huecos chicos y bordes gastados */}
      <feColorMatrix in="ruido" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3.2 0 0 0 2.75" result="gastado" />
      <feComposite in="SourceGraphic" in2="gastado" operator="in" />
    </filter>
  );
}

function Rect({ uid, semilla, palabra, arriba, abajo }: { uid: string; semilla: string; palabra: string; arriba?: string; abajo?: string }) {
  const tam = Math.min(27, Math.round((150 / (palabra.length * 0.72)) * 10) / 10);
  const base = Math.round((47 + tam * 0.36) * 10) / 10;
  return (
    <svg viewBox="0 0 180 92" aria-hidden="true">
      <defs><Tinta id={`t${uid}`} semilla={semilla} /></defs>
      <g filter={`url(#t${uid})`}>
        <rect x="2.5" y="2.5" width="175" height="87" rx="7" fill="none" stroke="currentColor" strokeWidth="3.4" />
        <rect x="8.5" y="8.5" width="163" height="75" rx="4" fill="none" stroke="currentColor" strokeWidth="1.1" />
        <Linea x={90} y={base} texto={palabra} tam={tam} ancho={150} estilo={DISPLAY} />
        <line x1="18" x2="162" y1="30" y2="30" stroke="currentColor" strokeWidth=".9" />
        <line x1="18" x2="162" y1="64" y2="64" stroke="currentColor" strokeWidth=".9" />
        {arriba && <Linea x={90} y={23.5} texto={arriba.toUpperCase()} tam={8.6} ancho={146} estilo={{ ...MONO, letterSpacing: "1.2px" }} />}
        {abajo && <Linea x={90} y={76.5} texto={abajo.toUpperCase()} tam={8.6} ancho={146} estilo={{ ...MONO, letterSpacing: "1.2px" }} />}
      </g>
    </svg>
  );
}

function Redondo({ uid, semilla, palabra, arriba, abajo, anillo }: { uid: string; semilla: string; palabra: string; arriba?: string; abajo?: string; anillo: [string, string] }) {
  const tam = Math.min(15.5, Math.round((92 / (palabra.length * 0.7)) * 10) / 10);
  const base = Math.round((60 + tam * 0.36) * 10) / 10;
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <Tinta id={`t${uid}`} semilla={semilla} />
        {/* Arriba la letra va por fuera de la línea base; abajo, por dentro: así las dos se leen derechas */}
        <path id={`a${uid}`} d="M23 60A37 37 0 0 1 97 60" />
        <path id={`b${uid}`} d="M14 60A46 46 0 0 0 106 60" />
        <mask id={`m${uid}`}>
          <rect width="120" height="120" fill="#fff" />
          <rect x="0" y="48" width="120" height="24" fill="#000" />
        </mask>
      </defs>
      <g filter={`url(#t${uid})`}>
        <g mask={`url(#m${uid})`}>
          <circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" strokeWidth="3.2" />
          <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="1" />
          <circle cx="60" cy="60" r="33" fill="none" stroke="currentColor" strokeWidth="1" />
        </g>
        <text fill="currentColor" fontSize="8.2" style={{ ...MONO, letterSpacing: "1.6px" }}>
          <textPath href={`#a${uid}`} startOffset="50%" textAnchor="middle">{anillo[0]}</textPath>
        </text>
        <text fill="currentColor" fontSize="7.4" style={{ ...MONO, letterSpacing: "1.2px" }}>
          <textPath href={`#b${uid}`} startOffset="50%" textAnchor="middle">{anillo[1]}</textPath>
        </text>
        <line x1="6" x2="114" y1="48.5" y2="48.5" stroke="currentColor" strokeWidth="1.4" />
        <line x1="6" x2="114" y1="71.5" y2="71.5" stroke="currentColor" strokeWidth="1.4" />
        <Linea x={60} y={base} texto={palabra} tam={tam} ancho={96} estilo={DISPLAY} />
        {arriba && <Linea x={60} y={43} texto={arriba.toUpperCase()} tam={7} ancho={50} estilo={{ ...MONO, letterSpacing: ".8px" }} />}
        {abajo && <Linea x={60} y={84} texto={abajo.toUpperCase()} tam={7} ancho={48} estilo={{ ...MONO, letterSpacing: ".6px" }} />}
      </g>
    </svg>
  );
}

export function Sello({ texto, tono, arriba, abajo, semilla, forma = "rect", ancho, estampar = false, anillo = ["HOLISTIC CLUB", "ASOCIACIÓN CIVIL"], etiqueta, className }: {
  /** La palabra grande: VIGENTE, CERRADA, LISTOS… */
  texto: string;
  tono: TonoSello;
  /** Letra chica de arriba (número de documento, libro) */
  arriba?: string;
  /** Letra chica de abajo (fecha, huella) */
  abajo?: string;
  /** Lo que fija la inclinación: el id del papel */
  semilla: string;
  forma?: "rect" | "redondo";
  ancho?: number;
  /** Cae y rebota al montarse (solo cuando se sella en el momento). */
  estampar?: boolean;
  anillo?: [string, string];
  /** Texto para lectores de pantalla; por defecto, el contenido del sello. */
  etiqueta?: string;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const rot = inclinacion(semilla);
  const palabra = texto.toUpperCase();
  return (
    <motion.span
      className={`${s.sello} ${CLASE[tono]} ${className ?? ""}`}
      style={{ width: ancho ?? (forma === "redondo" ? 96 : 150) }}
      role="img"
      aria-label={etiqueta ?? [`Sello: ${texto}`, arriba, abajo].filter(Boolean).join(". ")}
      initial={estampar ? { opacity: 0, scale: 1.8, rotate: rot - 10 } : false}
      animate={{ opacity: 1, scale: 1, rotate: rot }}
      transition={{
        opacity: { duration: 0.1 },
        rotate: { duration: 0.3, ease: [0.2, 0.8, 0.2, 1] },
        scale: { type: "spring", stiffness: 560, damping: 21 },
      }}
    >
      {forma === "redondo"
        ? <Redondo uid={uid} semilla={semilla} palabra={palabra} arriba={arriba} abajo={abajo} anillo={anillo} />
        : <Rect uid={uid} semilla={semilla} palabra={palabra} arriba={arriba} abajo={abajo} />}
    </motion.span>
  );
}

/** Sello chico para las filas de un libro (conciliado, cobrado, con foto). Solo CSS: entra en una celda. */
export function SelloMini({ texto, tono = "tinta", semilla, titulo }: { texto: string; tono?: TonoSello; semilla: string; titulo?: string }) {
  const rot = inclinacion(semilla + texto, 1, 4);
  return (
    <span className={`${s.mini} ${CLASE[tono]}`} style={{ transform: `rotate(${rot}deg)` }} title={titulo}>
      {texto}
    </span>
  );
}
