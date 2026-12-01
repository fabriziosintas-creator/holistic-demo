"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { PageHead } from "@/components/ui";
import { GENETICAS } from "@/lib/data";
import { PERSONAJES, PROMPT_PERSONAJES } from "@/lib/data/personajes";
import { useStore } from "@/lib/store";
import s from "./tipos.module.css";

export default function TiposPage() {
  const { toast } = useStore();
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(PROMPT_PERSONAJES);
      toast("Prompt copiado");
    } catch {
      toast("No se pudo copiar: seleccioná el texto a mano");
    }
  };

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

      <section className={`card ${s.prompt}`}>
        <div className="card-head">
          <div>
            <h2>Prompt de estilo</h2>
            <p className="muted small" style={{ margin: "4px 0 0" }}>El análisis de la referencia y el prompt para sumar más cepas con el mismo estilo, a mano o con un generador de imágenes.</p>
          </div>
          <button type="button" className="btn ghost sm" onClick={copiar}>Copiar prompt</button>
        </div>
        <pre>{PROMPT_PERSONAJES}</pre>
      </section>
    </>
  );
}
