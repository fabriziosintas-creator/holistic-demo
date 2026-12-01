"use client";

// Mapa de las 205 ideas como grilla de largada. Cada nicho larga en su casilla
// (dos columnas escalonadas, como la grilla de la F1, con el puesto pintado en
// cursiva expandida) y cada idea es un auto con el color de la etapa del roadmap
// en la que entra: las cuatro partes del plan (verde, celeste, violeta, rosa) y
// el verde de la etiqueta para la marca. Las etapas, arriba, son la leyenda y
// el filtro a la vez.

import type { CSSProperties } from "react";
import {
  ETAPAS_IDEA, IDEAS, NICHOS_IDEAS, etapaNombre, ideasDe,
  type EtapaIdea, type Idea, type NichoIdeaId, type NichoIdeas,
} from "@/lib/data/ideas";
import { ETAPA_COLOR, ModLink, colorEtapa, cv, nombreModulo, posicion } from "./comun";
import s from "./ideas.module.css";

const POR_ETAPA = ETAPAS_IDEA.map((e) => ({ ...e, n: IDEAS.filter((i) => i.etapa === e.id).length }));
const MAX_ETAPA = Math.max(...POR_ETAPA.map((e) => e.n));
const CLUB = NICHOS_IDEAS.filter((n) => n.documento === "160");
const FERT = NICHOS_IDEAS.filter((n) => n.documento === "fertilizantes");

interface Grilla {
  sel: NichoIdeaId | "todos";
  etapa: EtapaIdea | "todas";
  foco?: string | null;
  onNicho: (n: NichoIdeaId) => void;
  onIdea: (i: Idea) => void;
}

export function MapaIdeas({ onEtapa, ...g }: Grilla & { onEtapa: (e: EtapaIdea) => void }) {
  return (
    <section className={`etq ${s.grilla}`} aria-labelledby="grilla-titulo">
      <div className={s.grillaHead}>
        <div>
          <span className="rotulo">Mapa por nicho y área · {NICHOS_IDEAS.length} casillas</span>
          <h2 id="grilla-titulo">Grilla de largada</h2>
        </div>
        <p className={s.grillaLead}>Cada casilla es un nicho y cada auto, una idea, con el color de la etapa en la que entra. Tocá un auto para verla; tocá el nombre para filtrar.</p>
      </div>

      {/* Las etapas del roadmap: leyenda de colores y filtro */}
      <p className={`rotulo ${s.etapasRot}`}>Dónde entra en el roadmap · tocá una etapa para filtrar</p>
      <div className={s.etapas} role="group" aria-label="Filtrar por etapa del roadmap">
        {POR_ETAPA.map((e) => (
          <button key={String(e.id)} type="button" className={`${s.etapa} ${g.etapa === e.id ? s.etapaOn : ""}`} style={cv(colorEtapa(e.id))} onClick={() => onEtapa(e.id)} aria-pressed={g.etapa === e.id}>
            <span className={s.etapaTop}>
              <i className={s.etapaMuestra} aria-hidden="true" />
              <b>{e.nombre}</b>
              <span className={`numero ${s.etapaN}`}>{e.n}</span>
            </span>
            <small>{e.id === "marca" ? "Fertilizantes" : e.detalle}</small>
            <span className={s.etapaPista} aria-hidden="true">
              <i style={{ width: `${Math.round((e.n / MAX_ETAPA) * 100)}%` }} />
            </span>
          </button>
        ))}
      </div>

      <Parrilla titulo={`${CLUB.reduce((a, n) => a + ideasDe(n.id).length, 0)} ideas del club · ${CLUB.length} nichos`} nichos={CLUB} {...g} />
      <Parrilla titulo={`${FERT.reduce((a, n) => a + ideasDe(n.id).length, 0)} ideas de fertilizantes · ${FERT.length} áreas`} nichos={FERT} {...g} />

      <div className={s.leyenda}>
        <span><i className={s.legAuto} style={cv(ETAPA_COLOR["1"])} />Cada auto es una idea, con el color de su etapa</span>
        <span><i className={`${s.legAuto} ${s.autoRk}`} />Con borde: está en el ranking</span>
        <span><b className={s.legStar} aria-hidden="true">★</b>Marcada con ★ en el documento</span>
        {g.etapa !== "todas" && <span><i className={`${s.legAuto} ${s.autoOff}`} />Apagado: fuera de la etapa elegida</span>}
      </div>
      <p className="note mt" style={{ marginBottom: 0 }}>
        Etapas del sistema real en unos seis meses: primero socios y dispensas, después cultivo y stock, clima y riego, y por último IA y growshop. Las de fertilizantes se suman como línea propia de la marca.
      </p>
    </section>
  );
}

/** Una grilla: los nichos en dos columnas escalonadas, puesto 1 adelante a la izquierda. */
function Parrilla({ titulo, nichos, ...g }: Grilla & { titulo: string; nichos: NichoIdeas[] }) {
  return (
    <div className={s.parrillaBloque}>
      <p className={`rotulo ${s.parrillaRot}`}>{titulo}</p>
      <ol className={s.parrilla}>
        {nichos.map((n, k) => (
          <Casilla key={n.id} n={n} k={k} {...g} />
        ))}
      </ol>
    </div>
  );
}

/** La casilla de un nicho: línea pintada adelante, puesto, nombre y sus autos. */
function Casilla({ n, k, sel, etapa, foco, onNicho, onIdea }: Grilla & { n: NichoIdeas; k: number }) {
  const ideas = ideasDe(n.id);
  const estrellas = ideas.filter((i) => i.estrella).length;
  const rk = ideas.filter((i) => i.ranking).length;
  const rutas = new Set(ideas.map((i) => i.ruta));
  const fert = n.documento === "fertilizantes";
  const on = sel === n.id;
  return (
    <li className={`${s.casilla} ${k % 2 ? s.derecha : s.izquierda} ${on ? s.casillaOn : ""}`} style={{ "--fila": k + 1, animationDelay: `${k * 35}ms` } as CSSProperties}>
      <button type="button" className={s.casillaHead} onClick={() => onNicho(n.id)} aria-pressed={on}>
        <span className={`numero ${s.pos}`} aria-hidden="true">{posicion(n)}</span>
        <span className={s.casillaNombre}>
          <span className="rotulo">{fert ? `Fertilizantes · área ${n.numero}` : `Nicho ${n.numero}`} · {ideas.length} ideas</span>
          <b>{n.nombre}</b>
        </span>
      </button>
      <div className={s.autos}>
        {ideas.map((i) => (
          <Auto key={i.id} idea={i} apagado={etapa !== "todas" && i.etapa !== etapa} foco={foco === i.id} onIdea={onIdea} />
        ))}
      </div>
      <div className={s.casillaPie}>
        <span>
          {estrellas > 0 && <>{estrellas} ★ · </>}
          {rk} en ranking
        </span>
        <ModLink ruta={n.ruta}>
          {nombreModulo(n.ruta)}
          {rutas.size > 1 ? ` +${rutas.size - 1}` : ""} →
        </ModLink>
      </div>
    </li>
  );
}

/** Una idea = un auto en la grilla, con el número de la idea pintado. */
function Auto({ idea: i, apagado, foco, onIdea }: { idea: Idea; apagado: boolean; foco: boolean; onIdea: (i: Idea) => void }) {
  const detalle = [
    etapaNombre(i.etapa),
    i.ranking ? `puesto ${i.ranking.puesto} del ranking, ${i.ranking.nivel.toLowerCase()}` : "",
    i.estrella ? "marcada con ★" : "",
  ].filter(Boolean).join(", ");
  return (
    <button
      type="button"
      className={`${s.auto} ${i.ranking ? s.autoRk : ""} ${apagado ? s.autoOff : ""} ${foco ? s.autoFoco : ""}`}
      style={cv(colorEtapa(i.etapa))}
      title={`${i.codigo} ${i.nombre}${i.estrella ? " ★" : ""}${i.ranking ? ` · #${i.ranking.puesto} ${i.ranking.nivel}` : ""}`}
      aria-label={`Idea ${i.codigo}: ${i.nombre}. ${detalle}.`}
      onClick={() => onIdea(i)}
    >
      <span className={s.autoN}>{i.n}</span>
      {i.estrella && <span className={s.autoStar} aria-hidden="true">★</span>}
    </button>
  );
}
