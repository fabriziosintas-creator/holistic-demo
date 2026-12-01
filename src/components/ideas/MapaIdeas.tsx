"use client";

import { NICHOS_IDEAS, NIVEL_COLOR, ideasDe, type Idea, type NichoIdeaId } from "@/lib/data/ideas";
import { ModLink, NIVEL_FG, cv, nombreModulo } from "./comun";
import s from "./ideas.module.css";

/** Una tarjeta por nicho o área, con un cuadrito por idea coloreado según el ranking. */
export function MapaIdeas({ sel, onNicho, onIdea }: { sel: NichoIdeaId | "todos"; onNicho: (n: NichoIdeaId) => void; onIdea: (i: Idea) => void }) {
  return (
    <div className="card">
      <div className="card-head">
        <h2>Mapa por nicho y área</h2>
        <span className="small muted">Cada cuadrito es una idea. Tocalo para verla; tocá el nombre para filtrar.</span>
      </div>
      <div className={s.mapa}>
        {NICHOS_IDEAS.map((n) => {
          const ideas = ideasDe(n.id);
          const estrellas = ideas.filter((i) => i.estrella).length;
          const rk = ideas.filter((i) => i.ranking).length;
          const rutas = new Set(ideas.map((i) => i.ruta));
          const fert = n.documento === "fertilizantes";
          return (
            <div key={n.id} className={`${s.tile} ${fert ? s.fert : ""} ${sel === n.id ? s.on : ""}`}>
              <button type="button" className={s.tileHead} onClick={() => onNicho(n.id)} aria-pressed={sel === n.id}>
                <span style={{ minWidth: 0 }}>
                  <span className={s.tileNum}>{fert ? `Fertilizantes · área ${n.numero}` : `Nicho ${n.numero}`}</span>
                  <span className={s.tileName}>{n.nombre}</span>
                </span>
                <span className={s.tileCount}>{ideas.length}</span>
              </button>
              <div className={s.dots}>
                {ideas.map((i) => (
                  <button
                    key={i.id}
                    type="button"
                    className={`${s.dot} ${i.ranking ? s.rk : ""}`}
                    style={i.ranking ? cv(NIVEL_COLOR[i.ranking.nivel], NIVEL_FG[i.ranking.nivel]) : undefined}
                    title={`${i.codigo} ${i.nombre}${i.estrella ? " ★" : ""}${i.ranking ? ` · #${i.ranking.puesto} ${i.ranking.nivel}` : ""}`}
                    aria-label={`Idea ${i.codigo}: ${i.nombre}`}
                    onClick={() => onIdea(i)}
                  >
                    {i.estrella ? "★" : ""}
                  </button>
                ))}
              </div>
              <div className={s.tileFoot}>
                <span>
                  {estrellas > 0 && <>{estrellas} ★ · </>}
                  {rk} en ranking
                </span>
                <ModLink ruta={n.ruta}>
                  {nombreModulo(n.ruta)}
                  {rutas.size > 1 ? ` +${rutas.size - 1}` : ""} →
                </ModLink>
              </div>
            </div>
          );
        })}
      </div>
      <div className={s.legend}>
        <span><i style={{ background: NIVEL_COLOR.Excelente }} />Excelente</span>
        <span><i style={{ background: NIVEL_COLOR["Muy buena"] }} />Muy buena</span>
        <span><i style={{ background: NIVEL_COLOR.Buena }} />Buena</span>
        <span><i style={{ background: "var(--panel-3)", border: "1px solid var(--line-2)" }} />Fuera del ranking</span>
        <span><i style={{ background: NIVEL_COLOR.Excelente }}>★</i>Marcada con ★ en el documento</span>
      </div>
    </div>
  );
}
