"use client";

// Academia y comunidad. Arriba el tablero (alumnos por categoría, talleres,
// quién cultiva en casa, dudas resueltas); después los cursos como las cuatro
// partes del ciclo con la palanca del alumno; agenda, conocimiento y comunidad.

import type { ReactNode } from "react";
import { BarraLiquida, Liquido, Odometro } from "@/components/marca2/Instrumentos";
import { PageHead, Pill } from "@/components/ui";
import { AcademiaCursos, CATEGORIAS } from "@/components/gestion/academia/Cursos";
import { Charlas, EventosEntrada, Mentoria, Talleres } from "@/components/gestion/academia/Agenda";
import { Biblioteca, FaqQueAprenden, ForoModerado } from "@/components/gestion/academia/Conocimiento";
import { ContenidoRedes, Embajadores } from "@/components/gestion/academia/Comunidad";
import { CURSOS, FAQS_INICIALES, TALLERES_INICIALES } from "@/lib/data/gestion";
import { useStore } from "@/lib/store";
import s from "./academia.module.css";

function Instrumento({ rotulo, valor, indicador, detalle }: { rotulo: string; valor: ReactNode; indicador?: ReactNode; detalle: ReactNode }) {
  return (
    <div className={s.instr}>
      <span className="rotulo">{rotulo}</span>
      <span className={s.instrCuerpo}>
        <span className={`numero ${s.instrVal}`}>{valor}</span>
        {indicador && <span className={s.instrInd}>{indicador}</span>}
      </span>
      <span className={s.instrDet}>{detalle}</span>
    </div>
  );
}

function Tramo({ titulo, sub }: { titulo: string; sub?: string }) {
  return (
    <div className={s.tramo}>
      <div className="phase">{titulo}</div>
      {sub && <p>{sub}</p>}
    </div>
  );
}

export default function Academia() {
  const { socios } = useStore();
  const alumnos = CURSOS.reduce((a, c) => a + c.alumnos, 0);
  const maxAlumnos = Math.max(...CURSOS.map((c) => c.alumnos));
  const cupo = TALLERES_INICIALES.reduce((a, t) => a + t.cupo, 0);
  const lugares = TALLERES_INICIALES.reduce((a, t) => a + t.cupo - t.inscriptos.length, 0);
  const enCasa = socios.filter((x) => x.cultivaEnCasa).length;
  const respondidas = FAQS_INICIALES.reduce((a, f) => a + f.veces, 0);

  return (
    <div className={s.pagina}>
      <PageHead
        fase="Gestión · Academia y comunidad"
        titulo="Aprender con Holistic"
        lead="Cursos cortos con certificado, talleres con cupo, mentoría para quien cultiva en casa y una comunidad que se cuida sola. Gratis para socios; el público paga y suma ingresos."
      >
        <Pill tone="violeta">Nueva fuente de ingresos</Pill>
      </PageHead>

      <section className={`etq ${s.tablero}`} aria-label="Indicadores de la academia">
        <Instrumento rotulo="Alumnos en la academia"
          valor={<Odometro valor={alumnos} />}
          indicador={
            <span className={s.partesMini}>
              {/* Una columna por categoría, en el color de su parte */}
              <Liquido alto={42} items={CATEGORIAS.map((p) => {
                const c = CURSOS.find((x) => x.id === p.curso)!;
                return { id: p.curso, valor: c.alumnos / maxAlumnos, color: p.color, titulo: `Part ${p.parte}, ${c.titulo}: ${c.alumnos} alumnos` };
              })} />
              <span className={s.partesEje} aria-hidden="true">{CATEGORIAS.map((p) => <span key={p.parte}>P{p.parte}</span>)}</span>
            </span>
          }
          detalle={`${CURSOS.length} categorías con certificado`} />
        <Instrumento rotulo="Talleres de diciembre"
          valor={TALLERES_INICIALES.length}
          indicador={<BarraLiquida valor={(cupo - lugares) / cupo} titulo={`Cupo de talleres: ${cupo - lugares} de ${cupo} lugares ocupados`} alto={16} />}
          detalle={<><b>{lugares}</b> lugares libres de {cupo}</>} />
        <Instrumento rotulo="Socios que cultivan en casa"
          valor={<Odometro valor={enCasa} />}
          detalle="pueden pedir mentoría" />
        <Instrumento rotulo="Dudas respondidas solas"
          valor={<Odometro valor={respondidas} />}
          detalle={<span className="ok-text">con preguntas frecuentes</span>} />
      </section>

      <AcademiaCursos />

      <Tramo titulo="Talleres, eventos y charlas" sub="Inscripción, cupo, recordatorio y entrada con QR." />
      <div className={s.dos}>
        <Talleres />
        <div className="stack" style={{ minWidth: 0 }}>
          <EventosEntrada />
          <Charlas />
        </div>
      </div>

      <Tramo titulo="Conocimiento" sub="Lo que sabe el club, ordenado y a mano." />
      <Biblioteca />
      <div className={s.dos}>
        <FaqQueAprenden />
        <ForoModerado />
      </div>

      <Tramo titulo="Comunidad" sub="Socios que acompañan a socios y contenido listo para compartir." />
      <ContenidoRedes />
      <div className={s.dos}>
        <Mentoria />
        <Embajadores />
      </div>

    </div>
  );
}
