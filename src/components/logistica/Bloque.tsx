"use client";

import type { ReactNode } from "react";
import { NivelBadge } from "@/components/ideas/comun";
import { IdeaTag } from "@/components/ui";
import { ideaPorNombre } from "@/lib/data/ideas";
import s from "./logistica.module.css";

/** Tarjeta de una idea: etiqueta de la idea (y su puesto si está en el ranking), título y contenido.
 *  Con `etq` es una etiqueta pegada (lo que se lee primero); si no, una tarjeta plana. */
export function Bloque({ idea, titulo, sub, accion, children, className, id, etq }: { idea: string; titulo: ReactNode; sub?: ReactNode; accion?: ReactNode; children: ReactNode; className?: string; id?: string; etq?: boolean }) {
  const i = ideaPorNombre(idea);
  return (
    <div className={`${etq ? `etq ${s.bloqueEtq}` : "card"} ${className ?? ""}`} id={id}>
      <div className={s.head}>
        <div style={{ minWidth: 0, flex: "1 1 260px" }}>
          <div className={s.tags}>
            <IdeaTag>{idea}</IdeaTag>
            {i && <NivelBadge idea={i} />}
          </div>
          <h2>{titulo}</h2>
          {sub && <p className="small muted">{sub}</p>}
        </div>
        {accion && <div className="row">{accion}</div>}
      </div>
      {children}
    </div>
  );
}
