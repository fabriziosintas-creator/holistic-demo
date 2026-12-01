"use client";

// Bloques que aparecen tanto en el panel como en la app del socio:
// votación de la próxima genética, diario de bienestar y puntuación de flores.

import { useState } from "react";
import { GEN, GENETICAS_DISPONIBLES, type GeneticaId, type Socio } from "@/lib/data";
import { CANDIDATAS, VOTACION_CIERRE, type EntradaDiario } from "@/lib/data/club";
import { HOY, fechaCorta, fechaDiaMes } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Cara } from "@/components/club2/Cara";
import { idClub, setClub, useClub } from "./useClub";
import css from "./club.module.css";

/* ---------------- Votación ---------------- */

export function useVotacion() {
  const club = useClub();
  const filas = CANDIDATAS.map((c) => ({ ...c, votos: c.base + (club.votos[c.id] ?? 0) }));
  const total = filas.reduce((a, c) => a + c.votos, 0);
  return { filas: filas.map((f) => ({ ...f, pct: Math.round((f.votos / (total || 1)) * 100) })), total };
}

export function Votacion({ socio, mostrarSiempre }: { socio: Socio; mostrarSiempre?: boolean }) {
  const st = useStore();
  const club = useClub();
  const { filas, total } = useVotacion();
  const miVoto = club.votoDe[socio.n];
  const ver = mostrarSiempre || !!miVoto;
  const lider = [...filas].sort((a, b) => b.votos - a.votos)[0];

  const votar = (id: string) => {
    if (miVoto === id) return;
    setClub((s) => {
      const votos = { ...s.votos, [id]: (s.votos[id] ?? 0) + 1 };
      if (miVoto) votos[miVoto] = (votos[miVoto] ?? 0) - 1;
      return { ...s, votos, votoDe: { ...s.votoDe, [socio.n]: id } };
    });
    const nombre = CANDIDATAS.find((c) => c.id === id)?.nombre;
    if (!miVoto) st.sumarPuntos(socio.n, 10, `${socio.nombre} votó por ${nombre}`);
    else st.toast(`Cambiaste tu voto a ${nombre}`);
  };

  return (
    <div className="stack tight">
      {filas.map((c) => (
        <button key={c.id} type="button" onClick={() => votar(c.id)} className={`${css.voto} ${miVoto === c.id ? css.votoOn : ""}`} aria-pressed={miVoto === c.id}>
          <span className={css.votoFondo} style={{ width: ver ? `${c.pct}%` : 0, background: c.color }} />
          <span className="row nowrap" style={{ gap: 8, position: "relative", minWidth: 0 }}>
            <span className="swatch" style={{ background: c.color, margin: 0 }} />
            <span style={{ minWidth: 0, textAlign: "left" }}>
              <b className="small">{c.nombre}</b>
              <span className="tiny muted" style={{ display: "block" }}>{c.tipo} · {c.familia} · {c.para}</span>
            </span>
          </span>
          <span className="mono small" style={{ position: "relative" }}>{ver ? `${c.pct}%` : miVoto === c.id ? "✓" : "Votar"}</span>
        </button>
      ))}
      <div className="tiny muted">
        {miVoto ? `Votaste por ${CANDIDATAS.find((c) => c.id === miVoto)?.nombre}. ` : "Tocá una para votar. "}
        {total} votos · cierra el {fechaDiaMes(VOTACION_CIERRE)}{ver ? ` · va ganando ${lider.nombre}` : ""}
      </div>
    </div>
  );
}

/* ---------------- Diario de bienestar ---------------- */


export function DiarioForm({ socio, onGuardado }: { socio: Socio; onGuardado?: (e: EntradaDiario) => void }) {
  const st = useStore();
  const [gen, setGen] = useState<GeneticaId>(socio.fav[0] ?? "northern");
  const [obj, setObj] = useState(0);
  const [descanso, setDescanso] = useState(3);
  const [dolor, setDolor] = useState(socio.objetivo === "Dolor crónico" ? 5 : 1);
  const [animo, setAnimo] = useState(3);
  const [nota, setNota] = useState("");

  const guardar = () => {
    const e: EntradaDiario = { id: idClub("D"), socio: socio.n, fecha: HOY, gen, objetivo: obj, descanso, dolor, animo, nota: nota.trim() || undefined };
    setClub((s) => ({ ...s, diario: [e, ...s.diario] }));
    st.sumarPuntos(socio.n, 5, "registro en el diario de bienestar");
    setObj(0);
    setNota("");
    onGuardado?.(e);
  };

  return (
    <div className="stack">
      <label style={{ margin: 0 }}>
        Flor que usaste
        <select value={gen} onChange={(e) => setGen(e.target.value as GeneticaId)}>
          {GENETICAS_DISPONIBLES.map((g) => <option key={g.id} value={g.id}>{g.nombre}{socio.fav.includes(g.id) ? " (favorita)" : ""}</option>)}
        </select>
      </label>
      <div>
        <span className="small muted">¿Cómo te fue con tu objetivo ({socio.objetivo.toLowerCase()})?</span>
        <div className={css.caras}>
          {/* Caras dibujadas (set propio), no emojis */}
          {[1, 2, 3, 4, 5].map((v) => (
            <button key={v} type="button" className={obj === v ? css.caraOn : ""} onClick={() => setObj(v)} aria-label={`${v} de 5`}><Cara valor={v} size={24} /></button>
          ))}
        </div>
      </div>
      <div className={css.sliders}>
        <label>Descanso <b>{descanso}/5</b><input type="range" min={1} max={5} value={descanso} onChange={(e) => setDescanso(+e.target.value)} /></label>
        <label>Dolor <b>{dolor}/10</b><input type="range" min={0} max={10} value={dolor} onChange={(e) => setDolor(+e.target.value)} /></label>
        <label>Ánimo <b>{animo}/5</b><input type="range" min={1} max={5} value={animo} onChange={(e) => setAnimo(+e.target.value)} /></label>
      </div>
      <input type="text" placeholder="Nota opcional (por ejemplo: dormí de corrido)" value={nota} onChange={(e) => setNota(e.target.value)} />
      <button type="button" className="btn green" disabled={!obj} onClick={guardar}>{obj ? "Guardar en mi diario" : "Elegí una carita para guardar"}</button>
      <span className="tiny muted">Es un registro personal para vos y tu médico. No es un consejo médico.</span>
    </div>
  );
}

/* ---------------- Puntuar la flor ---------------- */

export function PuntuarFlor({ socio, max = 4 }: { socio: Socio; max?: number }) {
  const st = useStore();
  const club = useClub();
  const ultimos: { id: string; gen: GeneticaId; fecha: string; gramos: number }[] = [];
  for (const r of st.retiros) {
    if (r.socio !== socio.n || r.anulado) continue;
    if (ultimos.some((u) => u.gen === r.gen)) continue;
    ultimos.push(r);
    if (ultimos.length >= max) break;
  }
  const puntuar = (id: string, v: number) => {
    const antes = club.puntuaciones[id];
    setClub((s) => ({ ...s, puntuaciones: { ...s.puntuaciones, [id]: v } }));
    if (!antes) st.sumarPuntos(socio.n, 5, "puntuaste tu flor");
    else st.toast("Puntuación actualizada");
  };
  if (!ultimos.length) return <div className="empty">Cuando retires tu primera flor la vas a poder puntuar acá.</div>;
  return (
    <div className="stack tight">
      {ultimos.map((r) => {
        const v = club.puntuaciones[r.id] ?? 0;
        return (
          <div key={r.id} className={css.flor}>
            <span className="swatch" style={{ background: GEN[r.gen].color, margin: 0 }} />
            <span style={{ minWidth: 0, flex: 1 }}>
              <b className="small">{GEN[r.gen].nombre}</b>
              <span className="tiny muted" style={{ display: "block" }}>{r.gramos} g · {fechaCorta(r.fecha)}</span>
            </span>
            <span className={css.estrellas}>
              {[1, 2, 3, 4, 5].map((k) => (
                <button key={k} type="button" onClick={() => puntuar(r.id, k)} className={k <= v ? css.estrellaOn : ""} aria-label={`${k} estrellas`}>★</button>
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}
