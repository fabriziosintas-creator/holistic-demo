"use client";

import type { ReactNode } from "react";
import { IdeaTag } from "@/components/ui";
import s from "./marca.module.css";

/** Tarjeta compacta "así funcionaría": título, idea de origen, texto corto y un visual de ejemplo. */
export function Tarjeta({ titulo, idea, texto, children, accion }: { titulo: string; idea: string; texto: ReactNode; children: ReactNode; accion?: ReactNode }) {
  return (
    <div className={`card ${s.idea}`}>
      <div>
        <h3 style={{ margin: "0 0 6px" }}>{titulo}</h3>
        <IdeaTag>{idea}</IdeaTag>
      </div>
      <p>{texto}</p>
      <div className={s.ideaVis}>{children}</div>
      {accion && <div className="row">{accion}</div>}
    </div>
  );
}
