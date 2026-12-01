"use client";

import { Kpi, PageHead, Pill } from "@/components/ui";
import { Bloque, Seccion } from "@/components/gestion/comun";
import { AcademiaCursos } from "@/components/gestion/academia/Cursos";
import { Charlas, EventosEntrada, Mentoria, Talleres } from "@/components/gestion/academia/Agenda";
import { Biblioteca, FaqQueAprenden, ForoModerado } from "@/components/gestion/academia/Conocimiento";
import { ContenidoRedes, Embajadores } from "@/components/gestion/academia/Comunidad";
import { CURSOS, FAQS_INICIALES, TALLERES_INICIALES } from "@/lib/data/gestion";
import { fmt } from "@/lib/format";
import { useStore } from "@/lib/store";

export default function Academia() {
  const { socios } = useStore();
  const alumnos = CURSOS.reduce((a, c) => a + c.alumnos, 0);
  const lugares = TALLERES_INICIALES.reduce((a, t) => a + t.cupo - t.inscriptos.length, 0);
  const enCasa = socios.filter((x) => x.cultivaEnCasa).length;
  const respondidas = FAQS_INICIALES.reduce((a, f) => a + f.veces, 0);

  return (
    <>
      <PageHead
        fase="Gestión · Academia y comunidad"
        titulo="Aprender con Holistic"
        lead="Cursos cortos con certificado, talleres con cupo, mentoría para quien cultiva en casa y una comunidad que se cuida sola. Gratis para socios; el público paga y suma ingresos."
      >
        <Pill tone="violeta">Nueva fuente de ingresos</Pill>
      </PageHead>

      <div className="grid g4">
        <Kpi lab="Alumnos en la academia" val={fmt(alumnos)} sub={`${CURSOS.length} cursos con certificado`} />
        <Kpi lab="Talleres de diciembre" val={TALLERES_INICIALES.length} sub={`${lugares} lugares libres`} />
        <Kpi lab="Socios que cultivan en casa" val={enCasa} sub="pueden pedir mentoría" />
        <Kpi lab="Dudas respondidas solas" val={fmt(respondidas)} sub="con preguntas frecuentes" tone="ok" />
      </div>

      <Bloque titulo="Academia Holistic" idea="Academia Holistic" hl style={{ marginTop: 14 }}>
        <AcademiaCursos />
      </Bloque>

      <Seccion titulo="Talleres, eventos y charlas" sub="Inscripción, cupo, recordatorio y entrada con QR." />
      <div className="grid g2" style={{ alignItems: "start" }}>
        <Talleres />
        <div className="stack" style={{ minWidth: 0 }}>
          <EventosEntrada />
          <Charlas />
        </div>
      </div>

      <Seccion titulo="Conocimiento" sub="Lo que sabe el club, ordenado y a mano." />
      <Biblioteca />
      <div className="grid g2 mt" style={{ alignItems: "start" }}>
        <FaqQueAprenden />
        <ForoModerado />
      </div>

      <Seccion titulo="Comunidad" sub="Socios que acompañan a socios y contenido listo para compartir." />
      <ContenidoRedes />
      <div className="grid g2 mt" style={{ alignItems: "start" }}>
        <Mentoria />
        <Embajadores />
      </div>
    </>
  );
}
