"use client";

// La palanca de cambios en H de la etiqueta del bidón ("PART 1·2·3·4"), en
// grande y de verdad: se arrastra por la reja en H, se toca el número o se usa
// el teclado (flechas, Inicio/Fin o 1 a 4). Al cambiar, la bocha recorre la H
// pasando por punto muerto y entra con un "clac" (rebote corto y rígido).
// Es un control deslizante accesible: role="slider" con la PART como valor.

import { animate, motion, useMotionValue, useReducedMotion, type AnimationPlaybackControls, type Easing } from "motion/react";
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { NOMBRE_MARCHA } from "@/components/carrera";
import { LISTA_PARTES, PARTES, type Parte } from "./partes";
import f from "./fertilizantes.module.css";

// Reja en H (unidades del viewBox 0 0 220 224): columnas, filas y punto muerto.
const X1 = 62;
const X2 = 158;
const Y1 = 64;
const Y2 = 160;
const Y0 = 112;
const XN = (X1 + X2) / 2;
const POS: Record<Parte, [number, number]> = { 1: [X1, Y1], 2: [X2, Y1], 3: [X1, Y2], 4: [X2, Y2] };
// Números afuera de cada punta, como en la etiqueta.
const ROTULO: Record<Parte, [number, number]> = { 1: [X1, 30], 2: [X2, 30], 3: [X1, 196], 4: [X2, 196] };
const CLAC: Easing = [0.3, 1.7, 0.5, 1];

/** Lleva la bocha a la reja en H desde el puntero, sin saltar de una columna a otra sin pasar por el medio. */
function encauzar(cx: number, cy: number, px: number, py: number): [number, number] {
  const enMedio = Math.abs(cy - Y0) < 6;
  if (!enMedio) {
    // En una columna: si el puntero tira de costado, la bocha va hacia el punto muerto.
    const lateral = Math.abs(px - cx) - 28;
    let yy = Math.min(Y2, Math.max(Y1, py));
    if (lateral > 0) {
      const hacia = Y0 - cy;
      yy = cy + Math.sign(hacia) * Math.min(Math.abs(hacia), lateral);
    }
    return [cx, Math.abs(yy - Y0) < 6 ? Y0 : yy];
  }
  const opciones: [number, number][] = [[Math.min(X2, Math.max(X1, px)), Y0]];
  if (Math.abs(cx - X1) < 8) opciones.push([X1, Math.min(Y2, Math.max(Y1, py))]);
  if (Math.abs(cx - X2) < 8) opciones.push([X2, Math.min(Y2, Math.max(Y1, py))]);
  let mejor = opciones[0];
  let d = Infinity;
  for (const o of opciones) {
    const dd = Math.hypot(o[0] - px, o[1] - py);
    if (dd < d) {
      d = dd;
      mejor = o;
    }
  }
  return mejor;
}

function masCercana(x: number, y: number): Parte {
  let mejor: Parte = 1;
  let d = Infinity;
  for (const p of LISTA_PARTES) {
    const dd = Math.hypot(POS[p][0] - x, POS[p][1] - y);
    if (dd < d - 0.5) {
      d = dd;
      mejor = p;
    }
  }
  return mejor;
}

export function Palanca({ parte, onCambio, className }: { parte: Parte; onCambio: (p: Parte) => void; className?: string }) {
  const quieto = useReducedMotion() ?? false;
  const x = useMotionValue(POS[parte][0]);
  const y = useMotionValue(POS[parte][1]);
  const golpe = useMotionValue(1);
  const svg = useRef<SVGSVGElement>(null);
  const arrastre = useRef<{ id: number; px: number; py: number; movio: boolean } | null>(null);
  const animaciones = useRef<AnimationPlaybackControls[]>([]);

  const parar = () => {
    for (const a of animaciones.current) a.stop();
    animaciones.current = [];
  };

  // Cambio de marcha: desde donde esté la bocha, recorre la H y entra con un clac.
  useEffect(() => {
    const [tx, ty] = POS[parte];
    const cx = x.get();
    const cy = y.get();
    for (const a of animaciones.current) a.stop();
    if (quieto) {
      x.set(tx);
      y.set(ty);
      return;
    }
    if (Math.abs(cx - tx) < 0.5 && Math.abs(cy - ty) < 0.5) return;
    const misma = Math.abs(cx - tx) < 1;
    const xs = misma ? [cx, tx] : [cx, cx, tx, tx];
    const ys = misma ? [cy, ty] : [cy, Y0, Y0, ty];
    const tramos = misma ? [0, 1] : [0, 0.3, 0.62, 1];
    const dur = misma ? 0.34 : 0.62;
    const ease: Easing[] = misma ? [CLAC] : ["easeIn", "easeInOut", CLAC];
    const lista = [
      animate(x, xs, { duration: dur, times: tramos, ease }),
      animate(y, ys, { duration: dur, times: tramos, ease }),
      // El "clac": la bocha se hunde un poco al entrar en la marcha.
      animate(golpe, [1, 0.9, 1.04, 1], { duration: 0.22, delay: dur * 0.86, ease: "easeOut" }),
    ];
    animaciones.current = lista;
    return () => {
      for (const a of lista) a.stop();
    };
  }, [parte, quieto, x, y, golpe]);

  const aSvg = (e: PointerEvent): [number, number] => {
    const el = svg.current;
    const m = el?.getScreenCTM();
    if (!el || !m) return [x.get(), y.get()];
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [p.x, p.y];
  };

  const tomar = (e: PointerEvent<SVGGElement>) => {
    parar();
    e.currentTarget.setPointerCapture(e.pointerId);
    const [px, py] = aSvg(e);
    arrastre.current = { id: e.pointerId, px, py, movio: false };
  };
  const mover = (e: PointerEvent<SVGGElement>) => {
    const a = arrastre.current;
    if (!a || a.id !== e.pointerId) return;
    const [px, py] = aSvg(e);
    if (!a.movio && Math.hypot(px - a.px, py - a.py) < 3) return;
    a.movio = true;
    // Varios pasos cortos para que la bocha siga la reja aunque el puntero salte.
    let cx = x.get();
    let cy = y.get();
    for (let i = 0; i < 4; i++) [cx, cy] = encauzar(cx, cy, px, py);
    x.set(cx);
    y.set(cy);
  };
  const soltar = (e: PointerEvent<SVGGElement>) => {
    const a = arrastre.current;
    if (!a || a.id !== e.pointerId) return;
    arrastre.current = null;
    const destino = a.movio ? masCercana(x.get(), y.get()) : parte;
    if (destino !== parte) {
      onCambio(destino);
      return;
    }
    // Misma PART (o un toque que frenó un cambio a mitad de camino): vuelve a su lugar con el clac.
    const [tx, ty] = POS[parte];
    animaciones.current = [
      animate(x, tx, quieto ? { duration: 0 } : { type: "spring", stiffness: 900, damping: 30 }),
      animate(y, ty, quieto ? { duration: 0 } : { type: "spring", stiffness: 900, damping: 30 }),
    ];
  };

  const tecla = (e: KeyboardEvent<HTMLDivElement>) => {
    let p: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") p = Math.min(4, parte + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") p = Math.max(1, parte - 1);
    else if (e.key === "Home") p = 1;
    else if (e.key === "End") p = 4;
    else if (/^[1-4]$/.test(e.key)) p = Number(e.key);
    if (p === null) return;
    e.preventDefault();
    if (p !== parte) onCambio(p as Parte);
  };

  return (
    <div
      className={`${f.palanca} ${className ?? ""}`}
      role="slider"
      tabIndex={0}
      aria-label="Palanca de cambios del plan Race: elegí la PART"
      aria-valuemin={1}
      aria-valuemax={4}
      aria-valuenow={parte}
      aria-valuetext={`PART ${parte} · ${NOMBRE_MARCHA[parte].split(" · ")[1]} · ${PARTES[parte].nombre}`}
      aria-orientation="horizontal"
      onKeyDown={tecla}
    >
      <svg ref={svg} viewBox="0 0 220 224" aria-hidden="true">
        {/* Placa de plástico blanco, como el bidón */}
        <rect className={f.palancaPlaca} x="6" y="6" width="208" height="212" rx="18" />
        <text className={f.palancaPart} x="20" y="112" transform="rotate(-90 20 112)" textAnchor="middle">PART</text>
        {/* La reja en H: un corte oscuro en la placa */}
        <path d={`M${X1} ${Y1}V${Y2}M${X2} ${Y1}V${Y2}M${X1} ${Y0}H${X2}`} className={f.palancaReja} />
        <path d={`M${X1} ${Y1}V${Y2}M${X2} ${Y1}V${Y2}M${X1} ${Y0}H${X2}`} className={f.palancaFondo} />
        <circle cx={XN} cy={Y0} r="3" className={f.palancaN} />
        {LISTA_PARTES.map((m) => {
          const on = m === parte;
          return (
            <g key={m} className={f.palancaNum} onClick={() => m !== parte && onCambio(m)}>
              <circle cx={ROTULO[m][0]} cy={ROTULO[m][1]} r="13" style={{ fill: on ? PARTES[m].color : "transparent" }} />
              <text x={ROTULO[m][0]} y={ROTULO[m][1] + 5.5} textAnchor="middle" className={on ? f.palancaNumOn : undefined}>{m}</text>
              {/* Zona de toque grande en la punta de la reja */}
              <circle cx={POS[m][0]} cy={POS[m][1]} r="24" fill="transparent" />
            </g>
          );
        })}
        {/* La bocha: se arrastra por la reja */}
        <motion.g style={{ x, y }} className={f.palancaBocha} onPointerDown={tomar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}>
          <circle cx="2.5" cy="4" r="21" className={f.palancaSombra} />
          <motion.g style={{ scale: golpe }}>
            <circle r="21" className={f.palancaPomo} />
            <circle r="21" fill="none" strokeWidth="3.5" className={f.palancaAro} style={{ stroke: PARTES[parte].color }} />
            {/* Brillo especular a 15°, como el plástico laminado */}
            <ellipse cx="-6" cy="-9" rx="8" ry="3.6" transform="rotate(-15)" className={f.palancaBrillo} />
            <text y="7" textAnchor="middle" className={f.palancaBochaNum}>{parte}</text>
          </motion.g>
        </motion.g>
      </svg>
    </div>
  );
}
