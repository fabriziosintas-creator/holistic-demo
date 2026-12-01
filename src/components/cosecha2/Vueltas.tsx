"use client";

// Tiempos de vuelta: cada ciclo de cultivo es una vuelta al circuito, medida
// en días de esqueje a cosecha. Cada genética es un auto en la tabla: sus
// vueltas son marcas inclinadas a 15° sobre la pista, la mejor va dorada (P1)
// y la que está en pista ahora, punteada en el lugar donde se proyecta que
// llega. A la derecha, la mejor vuelta y la diferencia de la última, en mono.

import type { CSSProperties } from "react";
import { GEN, type GeneticaId, type Lote, type Sala } from "@/lib/data";
import { GENETICAS_CON_RECETA, RECETAS } from "@/lib/data/cultivo";
import { HOY, fechaCorta, fechaDiaMes, fmt, seeded, sumarDias } from "@/lib/format";
import s from "./cosecha2.module.css";

export interface Vuelta {
  n: number;
  lote: string;
  sala: string;
  siembra: string;
  cosecha: string;
  dias: number;
  gPlanta: number | null;
  /** Ciclo anterior a los lotes cargados: se reconstruye con la receta (dato de ejemplo). */
  anterior: boolean;
}
export interface EnPista { sala: string; transcurridos: number; total: number; llegada: string }
export interface FilaVueltas { gen: GeneticaId; vueltas: Vuelta[]; mejor: Vuelta; ultima: Vuelta; enPista: EnPista | null }

const SIGLA: Record<GeneticaId, string> = { gorilla: "GG", amnesia: "AH", northern: "NL", bluedream: "BD", critical: "CR", purple: "PP" };
const diasEntre = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00") - Date.parse(a + "T12:00:00")) / 864e5);
const delta = (d: number) => (d === 0 ? "±0 d" : d > 0 ? `+${d} d` : `−${-d} d`);

/**
 * Arma las vueltas de cada genética con receta: los lotes reales (siembra a
 * cosecha) y, si la receta tiene más ciclos que lotes cargados, los ciclos
 * anteriores reconstruidos (un poco más lentos: el club fue aprendiendo).
 * La vuelta en pista sale de las salas en vege o flora, con la misma cuenta
 * que la predicción de rendimiento.
 */
export function armarVueltas(lotes: Lote[], salas: Sala[]): FilaVueltas[] {
  const pista = new Map<GeneticaId, EnPista>();
  for (const sa of salas) {
    if (sa.etapa !== "Floración" && sa.etapa !== "Vegetativo") continue;
    const flora = sa.etapa === "Floración";
    const transcurridos = (flora ? 2 + 4 + sa.semana : 2 + sa.semana) * 7;
    const faltan = flora ? (sa.semanasTotal - sa.semana) * 7 : (sa.semanasTotal - sa.semana + 9) * 7;
    for (const p of sa.plantas) {
      if (!pista.has(p.gen)) pista.set(p.gen, { sala: sa.nombre.split(" · ")[0], transcurridos, total: transcurridos + faltan, llegada: sumarDias(HOY, faltan) });
    }
  }

  const filas: FilaVueltas[] = [];
  for (const g of GENETICAS_CON_RECETA) {
    const reales = lotes.filter((l) => l.gen === g.id).sort((a, b) => a.siembra.localeCompare(b.siembra));
    if (!reales.length) continue;
    const r = seeded(g.thc * 101 + RECETAS[g.id].ciclos * 7 + g.gPorPlanta);
    const mejorReal = Math.min(...reales.map((l) => diasEntre(l.siembra, l.cosecha)));
    const previas = Math.max(0, RECETAS[g.id].ciclos - reales.length);
    const base: Omit<Vuelta, "n">[] = [];
    for (let k = previas; k >= 1; k--) {
      const siembra = sumarDias(reales[0].siembra, -k * 63);
      const dias = mejorReal + Math.round(k * 2.5 + 2 + r() * 4);
      const cosecha = sumarDias(siembra, dias);
      base.push({
        lote: `L-${cosecha.slice(2, 4)}${cosecha.slice(5, 7)}-${SIGLA[g.id]}`, sala: "Sala 1", siembra, cosecha, dias,
        gPlanta: g.gPorPlanta - Math.round(k * 1.5 + r() * 3), anterior: true,
      });
    }
    for (const l of reales) {
      base.push({
        lote: l.id, sala: l.sala, siembra: l.siembra, cosecha: l.cosecha, dias: diasEntre(l.siembra, l.cosecha),
        gPlanta: l.pesoSeco ? Math.round(l.pesoSeco / l.plantas) : null, anterior: false,
      });
    }
    const vueltas: Vuelta[] = base.map((v, i) => ({ ...v, n: i + 1 }));
    const mejor = vueltas.reduce((a, v) => (v.dias < a.dias ? v : a));
    filas.push({ gen: g.id, vueltas, mejor, ultima: vueltas[vueltas.length - 1], enPista: pista.get(g.id) ?? null });
  }
  // Como la tabla de tiempos: ordenadas por mejor vuelta
  return filas.sort((a, b) => a.mejor.dias - b.mejor.dias || a.gen.localeCompare(b.gen));
}

export function TiemposDeVuelta({ filas, sel, onSel }: { filas: FilaVueltas[]; sel: GeneticaId; onSel: (g: GeneticaId) => void }) {
  const todos = filas.flatMap((f) => [...f.vueltas.map((v) => v.dias), ...(f.enPista ? [f.enPista.total] : [])]);
  const lo = Math.floor((Math.min(...todos) - 3) / 5) * 5;
  const hi = Math.ceil((Math.max(...todos) + 3) / 5) * 5;
  const x = (d: number) => `${Math.round(((d - lo) / (hi - lo)) * 1000) / 10}%`;
  const ticks = Array.from({ length: (hi - lo) / 5 + 1 }, (_, k) => lo + k * 5);
  return (
    <div className={s.vueltas}>
      <div className={s.vEje} aria-hidden="true">
        <span>Genética · vueltas</span>
        <span className={s.vEjePista}>
          {ticks.map((t, k) => (k % 2 === 0 || ticks.length < 8 ? <span key={t} style={{ left: x(t) }}>{t} d</span> : null))}
        </span>
        <span>Mejor · Δ última</span>
      </div>
      {filas.map((f, i) => {
        const g = GEN[f.gen];
        const dUlt = f.ultima.dias - f.mejor.dias;
        const on = sel === f.gen;
        return (
          <button
            key={f.gen}
            type="button"
            className={`${s.vFila} ${on ? s.vFilaOn : ""}`}
            style={{ "--c": g.color, animationDelay: `${i * 60}ms` } as CSSProperties}
            aria-pressed={on}
            aria-label={`P${i + 1}, ${g.nombre}: ${f.vueltas.length} vueltas, la mejor de ${f.mejor.dias} días (${f.mejor.lote}), la última de ${f.ultima.dias} días${f.enPista ? `, una en pista en la ${f.enPista.sala} que llega en unos ${f.enPista.total} días` : ""}. Ver su hoja de tiempos.`}
            onClick={() => onSel(f.gen)}
          >
            <span className={s.vPiloto}>
              <span className={`${s.vPos} ${i === 0 ? s.vP1 : ""}`}>P{i + 1}</span>
              <span className={s.vNombre}><i />{g.nombre}</span>
              <span className={s.vSub}>{f.vueltas.length} vueltas{f.enPista ? ` · 1 en pista` : ""}</span>
            </span>
            <span className={s.vPista} aria-hidden="true">
              {ticks.map((t) => <i key={t} className={s.vTick} style={{ left: x(t) }} />)}
              {f.vueltas.map((v, k) => (
                <i
                  key={v.lote}
                  className={`${s.vMarca} ${v === f.mejor ? s.vMejor : v === f.ultima ? s.vUltima : ""}`}
                  style={{ left: x(v.dias), animationDelay: `${180 + i * 60 + k * 70}ms` }}
                  title={`Vuelta ${v.n} · ${v.lote} · ${v.dias} días`}
                />
              ))}
              {f.enPista && (
                <i
                  className={`${s.vMarca} ${s.vEnPista}`}
                  style={{ left: x(f.enPista.total), animationDelay: `${300 + i * 60 + f.vueltas.length * 70}ms` }}
                  title={`En pista en la ${f.enPista.sala}: lleva ${f.enPista.transcurridos} días, llega en unos ${f.enPista.total}`}
                />
              )}
            </span>
            <span className={s.vTiempos}>
              <b>{f.mejor.dias} d</b>
              <span>{dUlt === 0 ? "la última es la mejor" : `última ${delta(dUlt)}`}</span>
            </span>
          </button>
        );
      })}
      <div className={s.vLeyenda} aria-hidden="true">
        <span><i className={s.vLeyMarca} />Vuelta terminada</span>
        <span><i className={s.vLeyUltima} />Última</span>
        <span><i className={s.vLeyMejor} />Mejor vuelta</span>
        <span><i className={s.vLeyPista} />En pista, llegada proyectada</span>
        <span>Días de esqueje a cosecha</span>
      </div>
    </div>
  );
}

/** Hoja de tiempos de una genética: cada vuelta con su lote, fechas y la diferencia con la mejor. */
export function HojaDeTiempos({ fila }: { fila: FilaVueltas }) {
  const g = GEN[fila.gen];
  const p = fila.enPista;
  return (
    <div className={s.hoja}>
      <div className={s.hojaHead}>
        <h3>Hoja de tiempos · {g.nombre}</h3>
        <span className="rotulo">Receta {RECETAS[fila.gen].linea} · {RECETAS[fila.gen].diasFlora} días de flora</span>
      </div>
      <div className="tablewrap">
        <table>
          <thead>
            <tr><th>Vuelta</th><th>Lote</th><th>Sala</th><th>Esqueje</th><th>Cosecha</th><th>Tiempo</th><th>Δ mejor</th><th>g/planta</th></tr>
          </thead>
          <tbody>
            {fila.vueltas.map((v) => {
              const d = v.dias - fila.mejor.dias;
              return (
                <tr key={v.lote} className={v === fila.mejor ? s.hojaMejor : ""}>
                  <td className="mono">V{v.n}</td>
                  <td className="mono">{v.lote}{v.anterior && <span className="muted tiny"> · ciclo anterior</span>}</td>
                  <td>{v.sala}</td>
                  <td className="mono">{fechaCorta(v.siembra)}</td>
                  <td className="mono">{fechaCorta(v.cosecha)}</td>
                  <td className="mono"><b>{v.dias} d</b></td>
                  <td className="mono">{d === 0 ? <span className={s.badgeMejor}>MEJOR</span> : delta(d)}</td>
                  <td className="mono">{v.gPlanta ? `${fmt(v.gPlanta)} g` : "secando"}</td>
                </tr>
              );
            })}
            {p && (
              <tr className={s.hojaPista}>
                <td className="mono">V{fila.vueltas.length + 1}</td>
                <td>En pista</td>
                <td>{p.sala}</td>
                <td className="mono">{fechaCorta(sumarDias(HOY, -p.transcurridos))}</td>
                <td className="mono">~{fechaDiaMes(p.llegada)}</td>
                <td className="mono">~{p.total} d</td>
                <td className="mono">{delta(p.total - fila.mejor.dias)}</td>
                <td className="mono">lleva {p.transcurridos} d</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
