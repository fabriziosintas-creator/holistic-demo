"use client";

// Piezas chicas del área Club: semáforo, selector de socio, avatar, carnet con QR dinámico.

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useEffect, useState, type PointerEvent, type ReactNode } from "react";
import { Ola } from "@/components/marca2/Ola";
import { QR } from "@/components/ui";
import type { Socio } from "@/lib/data";
import { LUZ_COLOR, LUZ_TEXTO, semaforo, valorCarnet, type Luz } from "@/lib/data/club";
import { fechaCorta } from "@/lib/format";
import { useStore } from "@/lib/store";
import css from "./club.module.css";

export function LuzDot({ luz, grande, title }: { luz: Luz; grande?: boolean; title?: string }) {
  return <span className={`${css.luz} ${grande ? css.luzGrande : ""}`} style={{ background: LUZ_COLOR[luz] }} title={title ?? LUZ_TEXTO[luz]} aria-label={`Semáforo ${LUZ_TEXTO[luz]}`} />;
}

/** Semáforo de tres luces: se enciende solo la del estado. */
export function Semaforo({ socio }: { socio: Socio }) {
  const { luz, resumen } = semaforo(socio);
  return (
    <span className={css.semaforo} title={resumen} aria-label={`Semáforo ${LUZ_TEXTO[luz]}: ${resumen}`}>
      {(["ok", "warn", "crit"] as Luz[]).map((l) => (
        <i key={l} style={l === luz ? { background: LUZ_COLOR[l] } : undefined} />
      ))}
    </span>
  );
}

const COLORES = ["#258a4e", "#217fae", "#7356d0", "#c8447e", "#c98a0e", "#d06a2a"];
// Tinta de las iniciales: blanca sobre los rellenos saturados, oscura sobre el ámbar.
const TINTAS = ["#fff", "#fff", "#fff", "#fff", "#1d1600", "#fff"];

export function Avatar({ nombre, n, size = 36 }: { nombre: string; n: number; size?: number }) {
  const ini = nombre.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  const i = n % COLORES.length;
  return <span className={css.avatar} style={{ background: COLORES[i], color: TINTAS[i], width: size, height: size, fontSize: size * 0.36 }}>{ini}</span>;
}

/** Color de una genética usado como texto sobre claro: el ámbar y el naranja se oscurecen para que se lean. */
export function tintaGen(color: string): string {
  return color === "#c98a0e" ? "var(--warn)" : color === "#d06a2a" ? "#a9521c" : color;
}

/** Selector de socio: primero los 16 con historia, después el resto. */
export function SocioSelect({ value, onChange, label = "Socio", soloDestacados, style }: { value: number; onChange: (n: number) => void; label?: string; soloDestacados?: boolean; style?: React.CSSProperties }) {
  const { socios } = useStore();
  const dest = socios.filter((s) => s.destacado);
  const resto = socios.filter((s) => !s.destacado);
  return (
    <label style={{ margin: 0, ...style }}>
      {label && <span style={{ display: "block", marginBottom: 4 }}>{label}</span>}
      <select value={value} onChange={(e) => onChange(+e.target.value)} aria-label={label || "Socio"}>
        <optgroup label="Socios con historia">
          {dest.map((s) => <option key={s.n} value={s.n}>{s.nombre} · #{s.n}</option>)}
        </optgroup>
        {!soloDestacados && (
          <optgroup label="Resto del padrón">
            {resto.map((s) => <option key={s.n} value={s.n}>{s.nombre} · #{s.n}</option>)}
          </optgroup>
        )}
      </select>
    </label>
  );
}

/** Imprime solo la hoja del área Club que esté en pantalla (legajo, informe médico). */
export function imprimirHoja() {
  document.body.classList.add("club-print");
  const fin = () => {
    document.body.classList.remove("club-print");
    window.removeEventListener("afterprint", fin);
  };
  window.addEventListener("afterprint", fin);
  window.print();
  setTimeout(fin, 1500);
}

export const hojaCss = css;

/** Cuenta regresiva de 30 s que renueva el código del QR. */
export function useQrDinamico(periodo = 30) {
  const [q, setQ] = useState({ seg: periodo, tick: 0 });
  useEffect(() => {
    const id = setInterval(() => {
      setQ((x) => (x.seg <= 1 ? { seg: periodo, tick: x.tick + 1 } : { seg: x.seg - 1, tick: x.tick }));
    }, 1000);
    return () => clearInterval(id);
  }, [periodo]);
  return q;
}

function Anillo({ seg, total }: { seg: number; total: number }) {
  const R = 8;
  const C = 2 * Math.PI * R;
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r={R} fill="none" stroke="var(--line-2)" strokeWidth="2.5" />
      <circle cx="10" cy="10" r={R} fill="none" stroke="var(--verde)" strokeWidth="2.5" strokeDasharray={`${(seg / total) * C} ${C}`} transform="rotate(-90 10 10)" strokeLinecap="round" style={{ transition: "stroke-dasharray .9s linear" }} />
    </svg>
  );
}

/** Inclinación 3D que sigue al mouse o al dedo, con el laminado que acompaña el ángulo. */
export function Tilt({ children, className }: { children: ReactNode; className?: string }) {
  const quieto = useReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 220, damping: 18 });
  const sry = useSpring(ry, { stiffness: 220, damping: 18 });
  const brillo = useTransform(sry, [-12, 12], ["100%", "0%"]);
  const mover = (e: PointerEvent<HTMLDivElement>) => {
    if (quieto) return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 16);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 12);
  };
  const soltar = () => { rx.set(0); ry.set(0); };
  return (
    <motion.div className={className} style={{ rotateX: srx, rotateY: sry, transformPerspective: 900 }} onPointerMove={mover} onPointerLeave={soltar} onPointerCancel={soltar}>
      {children}
      <motion.span className={css.laminado} style={{ backgroundPositionX: brillo }} aria-hidden="true" />
    </motion.div>
  );
}

/** Carnet del socio como licencia de piloto: mitad verde etiqueta con el número
 *  como dorsal, mitad blanca con el QR dinámico, separadas por la ola del bidón. */
export function CarnetDigital({ socio, compact, wallet, cuidador, qrSize }: { socio: Socio; compact?: boolean; wallet?: boolean; cuidador?: boolean; qrSize?: number }) {
  const { toast } = useStore();
  const { seg, tick } = useQrDinamico(30);
  const valor = cuidador ? `${valorCarnet(socio.n, tick)}|cuidador` : valorCarnet(socio.n, tick);
  const nombre = cuidador ? socio.cuidador?.split(" (")[0] ?? "" : socio.nombre;
  const ini = nombre.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className={css.carnetCaja}>
      <Tilt className={`${css.carnet} ${compact ? css.compact : ""} ${cuidador ? css.cuidador : ""}`}>
        <div className={css.lado}>
          <div className={css.carnetTop}>
            <span className={css.marca}>Holistic<sup>®</sup></span>
            <span className={css.tipo}>{cuidador ? "Credencial de cuidador" : "Licencia de socio"}</span>
          </div>
          <div className={css.dorsal}>
            <span className={css.ini} aria-hidden="true">{ini}</span>
            <span className={css.numeroSocio}><small>N°</small>{socio.n}</span>
          </div>
          <div className={css.carnetNombre}>{nombre}</div>
          <div className={css.carnetDatos}>
            {cuidador ? (
              <>
                <span>Retira por <b>{socio.nombre} #{socio.n}</b></span>
                <span>Solo dentro del cupo · sin datos de salud ni pagos</span>
              </>
            ) : (
              <>
                <span>Nivel <b>{socio.nivel}</b></span>
                <span>REPROCANN <b>{fechaCorta(socio.vence)}</b></span>
              </>
            )}
          </div>
        </div>
        <div className={css.ladoQr}>
          <Ola className={css.ola} color="#fbfaf6" respira={false} />
          <QR value={valor} size={qrSize ?? (compact ? 96 : 112)} />
          <span className={css.countdown}>
            <Anillo seg={seg} total={30} />
            <span suppressHydrationWarning>{seg} s</span>
          </span>
        </div>
        <span className={css.cuadros} aria-hidden="true" />
      </Tilt>
      <div className={css.carnetFoot}>
        <span>El QR cambia cada 30 s: no se puede fotocopiar ni prestar.</span>
        <span className="mono">v{tick + 1}</span>
      </div>
      {wallet && (
        <div className={css.wallet}>
          <button type="button" className="btn ghost sm" onClick={() => toast(`Carnet de ${socio.nombre} listo para Apple Wallet`)}>Agregar a Apple Wallet</button>
          <button type="button" className="btn ghost sm" onClick={() => toast(`Carnet de ${socio.nombre} listo para Google Wallet`)}>Agregar a Google Wallet</button>
        </div>
      )}
    </div>
  );
}
