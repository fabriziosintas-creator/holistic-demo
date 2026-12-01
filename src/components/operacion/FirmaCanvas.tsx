"use client";

// Firma táctil en un canvas: funciona con dedo, lápiz o mouse (pointer events).

import { useEffect, useRef } from "react";
import s from "./operacion.module.css";

export function FirmaCanvas({ firmado, onChange, limpiarKey }: { firmado: boolean; onChange: (firmado: boolean) => void; limpiarKey: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dibujando = useRef(false);
  const ultimo = useRef<{ x: number; y: number } | null>(null);
  const trazos = useRef(0);

  // Ajusta la resolución al tamaño real (pantallas de alta densidad) y limpia cuando cambia la clave.
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const r = c.getBoundingClientRect();
    c.width = Math.max(1, Math.round(r.width * dpr));
    c.height = Math.max(1, Math.round(r.height * dpr));
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#f2f2ee";
    trazos.current = 0;
  }, [limpiarKey]);

  const punto = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dibujando.current = true;
    ultimo.current = punto(e);
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dibujando.current || !ultimo.current) return;
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    const p = punto(e);
    ctx.beginPath();
    ctx.moveTo(ultimo.current.x, ultimo.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ultimo.current = p;
    trazos.current += 1;
    if (trazos.current > 12 && !firmado) onChange(true);
  };

  const up = () => {
    dibujando.current = false;
    ultimo.current = null;
  };

  return (
    <div className={s.firma}>
      <canvas
        ref={ref}
        className={s.firmaCanvas}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerLeave={up}
        onPointerCancel={up}
        aria-label="Espacio para la firma del socio"
        role="img"
      />
      {!firmado && <span className={s.firmaHint}>Firmá acá con el dedo</span>}
      <span className={s.firmaLinea} />
    </div>
  );
}
