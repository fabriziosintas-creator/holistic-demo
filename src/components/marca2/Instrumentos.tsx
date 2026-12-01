"use client";

// Instrumentos del tablero: odómetro (los números ruedan dígito por dígito),
// reloj con aguja y zona verde, y nivel de líquido (columnas que se llenan
// como el bidón, con la ola en la superficie).

import { useEffect, useState } from "react";
import { fmt } from "@/lib/format";
import s from "./marca2.module.css";

/** Se pone en true un cuadro después de montar: así lo que arranca en cero anima hasta su valor. */
function useListo() {
  const [listo, setListo] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setListo(true));
    return () => cancelAnimationFrame(r);
  }, []);
  return listo;
}

const DIGITOS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** Número de tablero: cada dígito es una tira que rueda hasta su valor. */
export function Odometro({ valor, dec = 0, suf = "", className }: { valor: number; dec?: number; suf?: string; className?: string }) {
  const listo = useListo();
  const texto = fmt(valor, dec);
  const chars = texto.split("");
  const n = chars.length;
  return (
    <span className={`${s.odo} ${className ?? ""}`} role="img" aria-label={`${texto}${suf}`}>
      {chars.map((c, i) =>
        /\d/.test(c) ? (
          <span key={`d${n - i}`} className={s.odoCol} aria-hidden="true">
            <span className={s.odoTira} style={{ transform: `translateY(-${listo ? Number(c) * 10 : 0}%)`, transitionDelay: `${(n - 1 - i) * 70}ms` }}>
              {DIGITOS.map((d) => <span key={d}>{d}</span>)}
            </span>
          </span>
        ) : (
          <span key={`s${n - i}`} className={s.odoSep} aria-hidden="true">{c}</span>
        ),
      )}
      {suf && <span className={s.odoSuf} aria-hidden="true">{suf}</span>}
    </span>
  );
}

/* ---------- Reloj de aguja ---------- */
const CX = 60;
const CY = 62;
const R = 50;
const punto = (p: number, r = R) => [CX - r * Math.cos(p * Math.PI), CY - r * Math.sin(p * Math.PI)] as const;
const arco = (a: number, b: number, r = R) => {
  const [x1, y1] = punto(a, r);
  const [x2, y2] = punto(b, r);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};
const MARCAS = Array.from({ length: 11 }, (_, k) => k);

/** Medio círculo con zona verde y aguja que se clava con un rebote corto. valor entre 0 y 1. */
export function Reloj({ valor, zona, etiqueta, alerta, className }: { valor: number; zona?: [number, number]; etiqueta: string; alerta?: boolean; className?: string }) {
  const listo = useListo();
  const v = Math.max(0, Math.min(1, valor));
  return (
    <svg viewBox="0 0 120 70" className={`${s.reloj} ${className ?? ""}`} role="img" aria-label={`${etiqueta}: ${Math.round(v * 100)}%`}>
      <path d={arco(0, 1)} fill="none" stroke="var(--panel-3)" strokeWidth="7" />
      {zona && <path d={arco(zona[0], zona[1])} fill="none" stroke="var(--verde)" strokeOpacity=".45" strokeWidth="7" />}
      {MARCAS.map((k) => {
        const mayor = k % 5 === 0;
        const [x1, y1] = punto(k / 10, mayor ? 38 : 41);
        const [x2, y2] = punto(k / 10, 45);
        return <line key={k} x1={x1.toFixed(2)} y1={y1.toFixed(2)} x2={x2.toFixed(2)} y2={y2.toFixed(2)} stroke="var(--muted)" strokeWidth={mayor ? 1.4 : 0.8} />;
      })}
      <g style={{ transform: `rotate(${listo ? -90 + 180 * v : -90}deg)`, transformOrigin: `${CX}px ${CY}px`, transition: "transform 1.1s cubic-bezier(.3, 1.45, .5, 1) .15s" }}>
        <path d={`M${CX - 1.8} ${CY} L${CX} ${CY - 46} L${CX + 1.8} ${CY} Z`} fill={alerta ? "var(--crit)" : "var(--fg)"} />
      </g>
      <circle cx={CX} cy={CY} r="4.5" fill="var(--etiqueta)" />
    </svg>
  );
}

/* ---------- Nivel de líquido ---------- */
/** Columnas que se llenan como el bidón, con la ola en la superficie. valor entre 0 y 1. */
export function Liquido({ items, alto = 46 }: { items: { id: string; valor: number; color: string; titulo: string }[]; alto?: number }) {
  const listo = useListo();
  return (
    <span className={s.liq} style={{ height: alto }}>
      {items.map((it, i) => (
        <span key={it.id} className={s.liqVaso} title={it.titulo} role="img" aria-label={it.titulo}>
          <span className={s.liqNivel} style={{ height: listo ? `${Math.round(Math.max(0.04, Math.min(1, it.valor)) * 100)}%` : "0%", background: it.color, transitionDelay: `${i * 90}ms` }}>
            <svg className={s.liqOla} viewBox="0 0 40 6" preserveAspectRatio="none" aria-hidden="true" style={{ animationDelay: `-${i * 0.7}s` }}>
              <path d="M0 3Q5 0 10 3T20 3T30 3T40 3V6H0Z" fill={it.color} />
            </svg>
          </span>
        </span>
      ))}
    </span>
  );
}
