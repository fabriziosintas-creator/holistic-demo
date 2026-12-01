"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { PageHead } from "@/components/ui";
import { GENETICAS } from "@/lib/data";
import { PERSONAJES } from "@/lib/data/personajes";
import s from "./tipos.module.css";

export default function TiposPage() {
  return (
    <>
      <PageHead
        fase="Marca Holistic · catálogo · tipos de planta"
        titulo="Cuatro tipos, cuatro pegues"
        lead="Cada tipo de planta tiene su personaje: un cogollo con textura de grumos, ojos amarillos con párpado pesado, boca torcida, doble contorno violeta y el nombre hecho de cogollo. La silueta y la expresión cambian según la planta y el efecto."
      />

      <div className={s.grid}>
        {PERSONAJES.map((p, i) => {
          const delClub = p.tipoGenetica ? GENETICAS.filter((g) => g.tipo === p.tipoGenetica) : [];
          return (
            <article key={p.id} className={s.card} style={{ "--c": p.color } as CSSProperties}>
              <div className={s.escenario}>
                <Image src={p.imagen} alt={`Personaje ${p.nombre}: ${p.personaje.split(".")[0].toLowerCase()}`} width={420} height={490} sizes="(max-width: 700px) 90vw, 300px" preload={i < 2} />
              </div>
              <div className={s.top}>
                <span className={s.nombre}>{p.nombre}</span>
                <span className={s.chip}>{p.etiqueta}</span>
              </div>
              <dl className={s.datos}>
                <dt>La planta</dt>
                <dd>{p.planta}</dd>
                <dt>Efecto</dt>
                <dd>{p.efecto}</dd>
                <dt>Personaje</dt>
                <dd>{p.personaje}</dd>
                <dt>En el club</dt>
                <dd>
                  {delClub.length ? (
                    <span className={s.gens}>
                      {delClub.map((g) => (
                        <span key={g.id} className={s.gen}><i style={{ background: g.color }} />{g.nombre}{!g.disponible && <span className="muted"> · llega en febrero</span>}</span>
                      ))}
                    </span>
                  ) : (
                    "Ninguna genética del club es ruderalis: es la base de las autoflorecientes."
                  )}
                </dd>
              </dl>
              <div className={s.bajar}>
                <a href={p.imagen} download={`holistic-${p.id}.png`}>Descargar PNG</a>
              </div>
            </article>
          );
        })}
      </div>

    </>
  );
}
