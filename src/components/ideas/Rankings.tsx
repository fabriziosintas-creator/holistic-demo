"use client";

import { NICHO_IDEAS, NIVEL_COLOR, type Idea, type NivelRanking } from "@/lib/data/ideas";
import { ModLink, cv, nombreModulo } from "./comun";
import s from "./ideas.module.css";

const NIVELES: NivelRanking[] = ["Excelente", "Muy buena", "Buena"];

/** Ranking en tres columnas por nivel, con los colores del PDF. */
export function Ranking({ titulo, criterio, ideas }: { titulo: string; criterio: string; ideas: Idea[] }) {
  return (
    <div className="card">
      <div className={s.rkHead}>
        <h2 style={{ margin: 0 }}>{titulo}</h2>
        <span className="small muted">{criterio}</span>
      </div>
      <div className={s.rkCols}>
        {NIVELES.map((nv) => {
          const lista = ideas.filter((i) => i.ranking?.nivel === nv);
          if (!lista.length) return null;
          return (
            <div key={nv} className={s.rkCol} style={cv(NIVEL_COLOR[nv])}>
              <div className={s.rkColHead}>
                {nv}
                <span>#{lista[0].ranking!.puesto} a #{lista[lista.length - 1].ranking!.puesto}</span>
              </div>
              {lista.map((i) => (
                <ModLink key={i.id} ruta={i.ruta} className={s.rkItem} title={`${i.nombre}: ver en ${nombreModulo(i.ruta)}`}>
                  <span className={s.rkPos}>{i.ranking!.puesto}</span>
                  <span style={{ minWidth: 0 }}>
                    <span className={s.rkName}>
                      {i.ranking!.nombre}
                      {i.estrella && <span className="star"> ★</span>}
                    </span>
                    <span className={s.rkMeta} style={{ display: "block" }}>
                      {NICHO_IDEAS[i.nicho].nombre === nombreModulo(i.ruta) ? NICHO_IDEAS[i.nicho].nombre : `${NICHO_IDEAS[i.nicho].nombre} · en ${nombreModulo(i.ruta)}`} →
                    </span>
                    <span className={s.rkWhy} style={{ display: "block" }}>{i.ranking!.porque}</span>
                  </span>
                </ModLink>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
