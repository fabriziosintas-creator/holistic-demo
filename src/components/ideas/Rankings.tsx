"use client";

import { NICHO_IDEAS, NIVEL_COLOR, type Idea, type NivelRanking } from "@/lib/data/ideas";
import { ModLink, cv, nombreModulo } from "./comun";
import s from "./ideas.module.css";

const NIVELES: NivelRanking[] = ["Excelente", "Muy buena", "Buena"];

/** Ranking como clasificación: tres columnas por nivel con los colores del PDF y el puesto
 *  en una chapa cortada a 15°. El primer puesto lleva el dorado de Elite (P1). */
export function Ranking({ titulo, criterio, ideas }: { titulo: string; criterio: string; ideas: Idea[] }) {
  return (
    <section className={`card ${s.rk}`}>
      <div className={s.rkHead}>
        <div>
          <span className="rotulo">Clasificación · {ideas.length} puestos</span>
          <h2>{titulo}</h2>
        </div>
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
                  <span className={`numero ${s.rkPos} ${i.ranking!.puesto === 1 ? s.rkP1 : ""}`}>{i.ranking!.puesto}</span>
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
    </section>
  );
}
