"use client";

import { NIVEL_COLOR, etapaNombre, type Idea } from "@/lib/data/ideas";
import { IrAlModulo, NivelBadge, colorEtapa, cv } from "./comun";
import s from "./ideas.module.css";

/** Ficha de una idea. La chapa con el código lleva el color de su etapa, igual que su auto en la grilla. */
export function IdeaCard({ idea, foco }: { idea: Idea; foco?: boolean }) {
  return (
    <article id={`idea-${idea.id}`} className={`${s.idea} ${foco ? s.foco : ""}`} style={cv(colorEtapa(idea.etapa))}>
      <div className={s.ideaTop}>
        <span className={s.chapa} title={etapaNombre(idea.etapa)}>
          <span>{idea.codigo}</span>
        </span>
        <NivelBadge idea={idea} />
      </div>
      <h3>
        {idea.nombre}
        {idea.estrella && <span className={s.star} title="Marcada con ★ en el documento"> ★</span>}
      </h3>
      <p className={s.desc}>{idea.descripcion}</p>
      {idea.ranking && (
        <p className={s.why} style={{ borderLeftColor: NIVEL_COLOR[idea.ranking.nivel] }}>
          <b>Por qué:</b> {idea.ranking.porque}
        </p>
      )}
      <div className={s.ideaFoot}>
        <span className={s.etapaTag}>
          <i style={{ background: colorEtapa(idea.etapa) }} />
          {etapaNombre(idea.etapa)}
        </span>
        <IrAlModulo ruta={idea.ruta} />
      </div>
    </article>
  );
}
