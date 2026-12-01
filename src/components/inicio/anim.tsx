"use client";

// Animaciones chicas del Inicio: números que cuentan y curvas planas.

import { useEffect, useRef, useState } from "react";
import { fmt } from "@/lib/format";

/** Anima un número desde el valor mostrado hasta el nuevo (cuenta hacia arriba al cargar). */
export function useCountUp(value: number, ms = 900): number {
  const [v, setV] = useState(0);
  const mostrado = useRef(0);
  useEffect(() => {
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const desde = mostrado.current;
    const t0 = performance.now();
    let raf = 0;
    const paso = (t: number) => {
      const k = reducir ? 1 : Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      const x = desde + (value - desde) * e;
      mostrado.current = x;
      setV(x);
      if (k < 1) raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return v;
}

export function Contador({ value, dec = 0, pre = "", suf = "", ms }: { value: number; dec?: number; pre?: string; suf?: string; ms?: number }) {
  const v = useCountUp(value, ms);
  return <>{pre}{fmt(v, dec)}{suf}</>;
}

/** Curva con área plana (sin degradé) y franja del rango objetivo. */
export function AreaSpark({ values, color, area = "var(--menta)", band, height = 46 }: { values: number[]; color: string; area?: string; band?: [number, number]; height?: number }) {
  if (values.length < 2) return <div style={{ height }} />;
  const W = 240;
  const lo0 = Math.min(...values, band ? band[0] : Infinity);
  const hi0 = Math.max(...values, band ? band[1] : -Infinity);
  const pad = (hi0 - lo0) * 0.18 || 1;
  const lo = lo0 - pad;
  const hi = hi0 + pad;
  const x = (i: number) => (i / (values.length - 1)) * W;
  const y = (v: number) => height - ((v - lo) / (hi - lo)) * height;
  const linea = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  return (
    <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} preserveAspectRatio="none" role="img" aria-label="Tendencia">
      {band && <rect x="0" y={y(band[1])} width={W} height={Math.max(0, y(band[0]) - y(band[1]))} fill="var(--verde-bg)" />}
      <path d={`${linea}L${W},${height}L0,${height}Z`} fill={area} opacity={band ? 0.55 : 1} />
      <path d={linea} fill="none" stroke={color} strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}
