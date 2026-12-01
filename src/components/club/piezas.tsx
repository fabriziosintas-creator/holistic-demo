"use client";

// Piezas chicas del área Club: semáforo, selector de socio, avatar, carnet con QR dinámico.

import { useEffect, useState } from "react";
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

export function CarnetDigital({ socio, compact, wallet, cuidador, qrSize }: { socio: Socio; compact?: boolean; wallet?: boolean; cuidador?: boolean; qrSize?: number }) {
  const { toast } = useStore();
  const { seg, tick } = useQrDinamico(30);
  const valor = cuidador ? `${valorCarnet(socio.n, tick)}|cuidador` : valorCarnet(socio.n, tick);
  return (
    <div>
      <div className={`${css.carnet} ${compact ? css.compact : ""} ${cuidador ? css.cuidador : ""}`}>
        <div className={css.carnetTop}>
          <span className={css.marca}>HOLISTIC</span>
          <small>{cuidador ? "Credencial de cuidador" : "Club · carnet de socio"}</small>
        </div>
        <div className={css.carnetBody}>
          <div className={css.carnetDatos}>
            <div className={css.carnetNombre}>{cuidador ? socio.cuidador?.split(" (")[0] : socio.nombre}</div>
            {cuidador ? (
              <>
                <div className={css.carnetDato}>Retira por <b>{socio.nombre} #{socio.n}</b></div>
                <div className={css.carnetDato}>Permisos: <b>retirar dentro del cupo</b></div>
                <div className={css.carnetDato}>No ve datos de salud ni pagos</div>
              </>
            ) : (
              <>
                <div className={css.carnetDato}>Socio N° <b className="mono">{socio.n}</b></div>
                <div className={css.carnetDato}>Nivel <b>{socio.nivel}</b></div>
                <div className={css.carnetDato}>REPROCANN hasta <b>{fechaCorta(socio.vence)}</b></div>
              </>
            )}
          </div>
          <div className={css.qrWrap}>
            <QR value={valor} size={qrSize ?? (compact ? 104 : 118)} />
            <span className={css.countdown}>
              <Anillo seg={seg} total={30} />
              <span suppressHydrationWarning>se renueva en {seg} s</span>
            </span>
          </div>
        </div>
        <div className={css.carnetFoot}>
          <span>Cambia cada 30 s: no se puede fotocopiar ni prestar.</span>
          <span className="mono">v{tick + 1}</span>
        </div>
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
