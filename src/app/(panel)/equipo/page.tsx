"use client";

import { useState } from "react";
import { Kpi, PageHead, Pill } from "@/components/ui";
import { Bloque, Seccion } from "@/components/gestion/comun";
import { TareasDelDia, type TareaUI } from "@/components/gestion/equipo/TareasDelDia";
import { DelegacionTemporal, QuienHizoQue, RolesPermisos } from "@/components/gestion/equipo/Permisos";
import { FichajeQR, TurnosGuardias, type Turnos } from "@/components/gestion/equipo/Asistencia";
import { ManualModal, ManualesVivos, Onboarding, Reconocimientos } from "@/components/gestion/equipo/Aprender";
import { EQUIPO } from "@/lib/data";
import { COMENTARIOS_INICIALES, FICHAJES_INICIALES, MANUALES, TAREAS_INICIALES, TURNOS_INICIALES, DIAS_SEMANA, type Comentario, type Fichaje } from "@/lib/data/gestion";
import { HOY } from "@/lib/format";
import { useStore } from "@/lib/store";
import { nombrePersona } from "@/components/gestion/comun";

export default function Equipo() {
  const { usuario, auditoria, rol } = useStore();
  const [tareas, setTareas] = useState<TareaUI[]>(() => TAREAS_INICIALES.map((t) => ({ ...t, foto: !!t.hecha })));
  const [comentarios, setComentarios] = useState<Record<string, Comentario[]>>(COMENTARIOS_INICIALES);
  const [fichajes, setFichajes] = useState<Fichaje[]>(FICHAJES_INICIALES);
  const [elegida, setElegida] = useState<string | null>(null);
  const [manual, setManual] = useState<string | null>(null);
  const [turnos, setTurnos] = useState<Turnos>(TURNOS_INICIALES);

  const yo = EQUIPO.find((p) => p.nombre === usuario)?.id ?? "gonzalo";
  // Presidencia no tiene tareas de sala: arranca mostrando las del cultivador responsable
  const persona = elegida ?? (rol === "presidencia" ? "gaston" : yo);
  const hechas = tareas.filter((t) => t.hecha).length;
  const enSede = fichajes.filter((f) => !f.salida).length;
  const guardia = turnos[DIAS_SEMANA.findIndex((d) => d.fecha === HOY)]?.guardia ?? "gaston";
  const accionesHoy = auditoria.filter((a) => a.fecha === HOY && a.usuario !== "Sistema").length;

  return (
    <>
      <PageHead
        fase="Gestión · Equipo"
        titulo="Cada uno sabe qué hacer hoy"
        lead="Tareas en el celular, permisos a medida de cada rol, fichaje con QR y guardias. Todo queda firmado con nombre y hora."
      >
        <Pill tone="info">Viendo como {usuario}</Pill>
      </PageHead>

      <div className="grid g4">
        <Kpi lab="Tareas de hoy" val={`${hechas}/${tareas.length}`} sub="hechas, con foto" tone={hechas === tareas.length ? "ok" : undefined} />
        <Kpi lab="En la sede ahora" val={enSede} sub={`de ${EQUIPO.length} personas del equipo`} />
        <Kpi lab="Guardia de alarmas" val={nombrePersona(guardia)} sub="recibe primero los avisos" />
        <Kpi lab="Acciones registradas hoy" val={accionesHoy} sub="firmadas con nombre y hora" />
      </div>

      <Bloque titulo="Tareas del día en el celular" idea="Tareas del día en el celular" hl style={{ marginTop: 14 }}>
        <TareasDelDia tareas={tareas} setTareas={setTareas} comentarios={comentarios} setComentarios={setComentarios} persona={persona} setPersona={setElegida} onManual={setManual} />
      </Bloque>

      <Seccion titulo="Permisos" sub="Cada rol ve y toca solo lo suyo." />
      <div className="grid g2" style={{ alignItems: "start" }}>
        <RolesPermisos />
        <div className="stack" style={{ minWidth: 0 }}>
          <DelegacionTemporal />
          <QuienHizoQue />
        </div>
      </div>

      <Seccion titulo="Asistencia y guardias" />
      <div className="grid g2" style={{ alignItems: "start" }}>
        <FichajeQR fichajes={fichajes} setFichajes={setFichajes} />
        <TurnosGuardias turnos={turnos} setTurnos={setTurnos} />
      </div>

      <Seccion titulo="Aprender y reconocer" />
      <div className="grid g3" style={{ alignItems: "start" }}>
        <ManualesVivos onAbrir={setManual} tareas={tareas} />
        <Onboarding />
        <Reconocimientos tareas={tareas} />
      </div>

      <ManualModal manual={MANUALES.find((m) => m.id === manual) ?? null} onClose={() => setManual(null)} />
    </>
  );
}
