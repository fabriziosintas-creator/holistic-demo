"use client";

// Equipo. Arriba el tablero del día (tareas, quién está en la sede, guardia y
// acciones firmadas); después la hoja de boxes con las tareas de cada persona y
// su celular; asistencia con el reloj fichador; permisos legibles; aprender.

import { useState, type CSSProperties, type ReactNode } from "react";
import { BarraLiquida, Odometro } from "@/components/marca2/Instrumentos";
import { PageHead, Pill } from "@/components/ui";
import { iniciales, nombrePersona } from "@/components/gestion/comun";
import { TareasDelDia, type TareaUI } from "@/components/gestion/equipo/TareasDelDia";
import { DelegacionTemporal, QuienHizoQue, RolesPermisos } from "@/components/gestion/equipo/Permisos";
import { FichajeQR, TurnosGuardias, type Turnos } from "@/components/gestion/equipo/Asistencia";
import { ManualModal, ManualesVivos, Onboarding, Reconocimientos } from "@/components/gestion/equipo/Aprender";
import { EQUIPO } from "@/lib/data";
import { COMENTARIOS_INICIALES, FICHAJES_INICIALES, MANUALES, TAREAS_INICIALES, TURNOS_INICIALES, DIAS_SEMANA, type Comentario, type Fichaje } from "@/lib/data/gestion";
import { HOY } from "@/lib/format";
import { useStore } from "@/lib/store";
import s from "./equipo.module.css";

/* Un instrumento del tablero: rótulo, número, su indicador y el detalle. */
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

/** Separador de tramo de la página (el título en la letra chica de la etiqueta). */
function Tramo({ titulo, sub }: { titulo: string; sub?: string }) {
  return (
    <div className={s.tramo}>
      <div className="phase">{titulo}</div>
      {sub && <p>{sub}</p>}
    </div>
  );
}

// Franja de 7 a 20 h para las acciones del día
const HORAS = Array.from({ length: 14 }, (_, k) => k + 7);

export default function Equipo() {
  const { usuario, auditoria, rol } = useStore();
  const [tareas, setTareas] = useState<TareaUI[]>(() => TAREAS_INICIALES.map((t) => ({ ...t, foto: !!t.hecha })));
  const [comentarios, setComentarios] = useState<Record<string, Comentario[]>>(COMENTARIOS_INICIALES);
  const [fichajes, setFichajes] = useState<Fichaje[]>(FICHAJES_INICIALES);
  const [elegida, setElegida] = useState<string | null>(null);
  const [manual, setManual] = useState<string | null>(null);
  const [turnos, setTurnos] = useState<Turnos>(TURNOS_INICIALES);

  const yo = EQUIPO.find((p) => p.nombre === usuario)?.id ?? "laura";
  // Presidencia no tiene tareas de sala: arranca mostrando las del cultivador responsable
  const persona = elegida ?? (rol === "presidencia" ? "gaston" : yo);
  const hechas = tareas.filter((t) => t.hecha).length;
  const enSede = new Set(fichajes.filter((f) => !f.salida).map((f) => f.persona));
  const hoyIdx = DIAS_SEMANA.findIndex((d) => d.fecha === HOY);
  const guardia = turnos[hoyIdx]?.guardia ?? "gaston";
  const accionesHoy = auditoria.filter((a) => a.fecha === HOY && a.usuario !== "Sistema");
  const porHora = HORAS.map((h) => accionesHoy.filter((a) => +a.hora.slice(0, 2) === h).length);
  const maxHora = Math.max(1, ...porHora);

  return (
    <div className={s.pagina}>
      <PageHead
        fase="Gestión · Equipo"
        titulo="Cada uno sabe qué hacer hoy"
        lead="Tareas en el celular, permisos a medida de cada rol, fichaje con QR y guardias. Todo queda firmado con nombre y hora."
      >
        <Pill tone="info">Viendo como {usuario}</Pill>
      </PageHead>

      {/* ---------- Tablero del día ---------- */}
      <section className={`etq ${s.tablero}`} aria-label="Indicadores del equipo">
        <Instrumento rotulo="Tareas de hoy"
          valor={<><Odometro valor={hechas} /><span className={s.instrDe}>/ {tareas.length}</span></>}
          indicador={<BarraLiquida valor={hechas / (tareas.length || 1)} titulo={`${hechas} de ${tareas.length} tareas hechas`} alto={16} />}
          detalle={hechas === tareas.length ? <span className="ok-text">Todas hechas, con foto</span> : "hechas, cada una con su foto"} />
        <Instrumento rotulo="En la sede ahora"
          valor={<><Odometro valor={enSede.size} /><span className={s.instrDe}>/ {EQUIPO.length}</span></>}
          indicador={
            <span className={s.luces}>
              {EQUIPO.map((p) => {
                const esta = enSede.has(p.id);
                return (
                  <span key={p.id} className={`${s.luzPersona} ${esta ? s.on : ""}`} role="img" aria-label={`${p.nombre}: ${esta ? "en la sede" : "fuera de la sede"}`}>
                    <i className={`${s.luz} ${esta ? s.luzOn : ""}`} />
                    {iniciales(p.nombre)}
                  </span>
                );
              })}
            </span>
          }
          detalle="según el fichaje con QR de la sede" />
        <Instrumento rotulo="Guardia de alarmas"
          valor={<span className={s.instrNombre}>{nombrePersona(guardia)}</span>}
          detalle={
            <>
              <span className={s.semanaMini} role="img" aria-label={`Guardias de la semana: ${DIAS_SEMANA.map((d, i) => `${d.dia} ${nombrePersona(turnos[i].guardia)}`).join(", ")}`}>
                {DIAS_SEMANA.map((d, i) => (
                  <span key={d.fecha} className={i === hoyIdx ? s.hoy : ""}>
                    {d.dia.slice(0, 2)}
                    <b>{iniciales(nombrePersona(turnos[i].guardia))}</b>
                  </span>
                ))}
              </span>
              recibe primero los avisos de las salas
            </>
          } />
        <Instrumento rotulo="Acciones registradas hoy"
          valor={<Odometro valor={accionesHoy.length} />}
          indicador={
            <span className={s.tiras} role="img" aria-label={`Acciones firmadas hoy por hora, de 7 a 20 h: ${accionesHoy.length} en total`}>
              {porHora.map((n, k) => (
                <i key={HORAS[k]} className={n ? "" : s.vacia} title={`${HORAS[k]} h: ${n}`} style={{ height: `${Math.max(8, Math.round((n / maxHora) * 100))}%`, animationDelay: `${250 + k * 40}ms` } as CSSProperties} />
              ))}
            </span>
          }
          detalle="firmadas con nombre y hora" />
      </section>

      {/* ---------- Hoja de boxes + celular ---------- */}
      <TareasDelDia tareas={tareas} setTareas={setTareas} comentarios={comentarios} setComentarios={setComentarios} persona={persona} setPersona={setElegida} onManual={setManual} />

      <Tramo titulo="Asistencia y guardias" sub="Quién entró, a qué hora, y quién atiende las alarmas esta semana." />
      <div className={s.dos}>
        <FichajeQR fichajes={fichajes} setFichajes={setFichajes} />
        <TurnosGuardias turnos={turnos} setTurnos={setTurnos} />
      </div>

      <Tramo titulo="Permisos" sub="Cada rol ve y toca solo lo suyo." />
      <div className={s.dos}>
        <RolesPermisos />
        <div className="stack" style={{ minWidth: 0 }}>
          <DelegacionTemporal />
          <QuienHizoQue />
        </div>
      </div>

      <Tramo titulo="Aprender y reconocer" />
      <div className={s.tres}>
        <ManualesVivos onAbrir={setManual} tareas={tareas} />
        <Onboarding />
        <Reconocimientos tareas={tareas} />
      </div>

      <ManualModal manual={MANUALES.find((m) => m.id === manual) ?? null} onClose={() => setManual(null)} />
    </div>
  );
}
