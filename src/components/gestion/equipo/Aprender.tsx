"use client";

// Manuales vivos (con video corto: un cuadro de la sala en duotono de la
// etiqueta), onboarding de voluntarios y reconocimientos.

import { useEffect, useRef, useState } from "react";
import s from "@/app/(panel)/equipo/equipo.module.css";
import { BarraLiquida } from "@/components/marca2/Instrumentos";
import { PanelFoto } from "@/components/marca2/PanelFoto";
import { Modal, Pill } from "@/components/ui";
import { AsiFunciona, Avatar, Bloque, COLOR_PERSONA, nombrePersona } from "@/components/gestion/comun";
import { EQUIPO, enRango } from "@/lib/data";
import { MANUALES, ONBOARDING, type Manual } from "@/lib/data/gestion";
import { FOTOS, type Foto } from "@/lib/fotos";
import { useStore } from "@/lib/store";
import type { TareaUI } from "./TareasDelDia";

/** El cuadro del video de cada manual: dónde se filma el procedimiento. */
const FOTO_MANUAL: Record<string, Foto> = {
  riego: FOTOS.salaLed,
  ec: FOTOS.laboratorio,
  clima: FOTOS.salaLed,
  secado: FOTOS.tricomas,
  poda: FOTOS.plantinManos,
  esquejes: FOTOS.raices,
  boveda: FOTOS.laboratorio,
  envasado: FOTOS.laboratorio,
  retiro: FOTOS.laboratorio,
};

/** Play y pausa dibujados (sin glifos). */
function IcoVideo({ pausa, size = 16 }: { pausa?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      {pausa ? <path d="M4 2.5h2.6v11H4zM9.4 2.5H12v11H9.4z" fill="currentColor" /> : <path d="M4.5 2.3v11.4L13.2 8z" fill="currentColor" />}
    </svg>
  );
}

export function ManualModal({ manual, onClose }: { manual: Manual | null; onClose: () => void }) {
  const [avance, setAvance] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const cerrar = () => {
    if (timer.current) clearInterval(timer.current);
    setAvance(0);
    onClose();
  };

  const reproducir = () => {
    if (!manual) return;
    if (timer.current) clearInterval(timer.current);
    let a = 0;
    setAvance(0);
    timer.current = setInterval(() => {
      a = Math.min(100, a + 4);
      setAvance(a);
      if (a >= 100 && timer.current) clearInterval(timer.current);
    }, 120);
  };

  const paso = manual ? Math.min(manual.pasos.length - 1, Math.floor((avance / 100) * manual.pasos.length)) : 0;

  return (
    <Modal open={!!manual} onClose={cerrar} title={manual ? manual.titulo : ""}>
      {manual && (
        <div className="stack">
          <PanelFoto foto={FOTO_MANUAL[manual.id] ?? FOTOS.salaLed} linea="etiqueta" sizes="(max-width: 680px) 100vw, 600px" className={s.video}>
            <button type="button" className={s.play} onClick={reproducir} aria-label={avance > 0 && avance < 100 ? "Reproduciendo el video" : "Reproducir video"}><IcoVideo pausa={avance > 0 && avance < 100} size={18} /></button>
            <span className={s.fotoSello}>Video corto · {manual.minutos} min · {avance > 0 ? manual.pasos[paso] : "tocá para ver"}</span>
            <div className={s.progreso}><i style={{ width: `${avance}%` }} /></div>
          </PanelFoto>
          <ol className="stack tight" style={{ paddingLeft: 18, margin: 0 }}>
            {manual.pasos.map((p, k) => (
              <li key={p} className="small" style={{ color: avance > 0 && k === paso ? "var(--verde)" : undefined }}>{p}</li>
            ))}
          </ol>
          <p className="note" style={{ margin: 0 }}>Se abre desde la tarea misma. Si el procedimiento cambia, se actualiza acá y todas las tareas lo muestran nuevo.</p>
        </div>
      )}
    </Modal>
  );
}

export function ManualesVivos({ onAbrir, tareas }: { onAbrir: (id: string) => void; tareas: TareaUI[] }) {
  return (
    <Bloque titulo="Manuales vivos" idea="Manuales vivos">
      <div className="stack tight">
        {MANUALES.map((m) => {
          const usos = tareas.filter((t) => t.manual === m.id).length;
          return (
            <button key={m.id} type="button" className={s.manual} onClick={() => onAbrir(m.id)}>
              <PanelFoto foto={FOTO_MANUAL[m.id] ?? FOTOS.salaLed} linea="etiqueta" sizes="60px" className={s.manualThumb}><IcoVideo size={13} /></PanelFoto>
              <span style={{ minWidth: 0, flex: 1 }}>
                <b className="small">{m.titulo}</b>
                <span className="tiny muted" style={{ display: "block" }}>{m.pasos.length} pasos · video de {m.minutos} min{usos ? ` · en ${usos} tareas de hoy` : ""}</span>
              </span>
            </button>
          );
        })}
      </div>
    </Bloque>
  );
}

export function Onboarding() {
  const { toast } = useStore();
  const [hechos, setHechos] = useState<number[]>([0, 1]);
  const total = ONBOARDING.reduce((a, p) => a + p.min, 0);
  const pct = Math.round((hechos.length / ONBOARDING.length) * 100);

  const marcar = (i: number) => {
    const ya = hechos.includes(i);
    const n = ya ? hechos.filter((x) => x !== i) : [...hechos, i];
    setHechos(n);
    if (!ya && n.length === ONBOARDING.length) toast("Recorrido completo: el voluntario ya puede usar el sistema");
  };

  return (
    <Bloque titulo="Onboarding de voluntarios" idea="Onboarding de voluntarios" accion={<Pill tone={pct === 100 ? "ok" : "info"}>{pct}%</Pill>}>
      <div className="row between small" style={{ marginBottom: 6 }}>
        <span><b>Voluntario nuevo</b> <span className="muted">· empezó hoy</span></span>
        <span className="muted">{Math.round(total / 60 * 10) / 10} h en total</span>
      </div>
      <BarraLiquida valor={pct / 100} titulo={`Recorrido del voluntario: ${pct}%`} alto={12} />
      <div className="stack tight" style={{ marginTop: 10 }}>
        {ONBOARDING.map((p, i) => (
          <label key={p.paso} className="row nowrap small" style={{ margin: 0, color: "var(--fg)", cursor: "pointer" }}>
            <input type="checkbox" checked={hechos.includes(i)} onChange={() => marcar(i)} />
            <span style={{ flex: 1, textDecoration: hechos.includes(i) ? "line-through" : undefined, color: hechos.includes(i) ? "var(--muted)" : undefined }}>{p.paso}</span>
            <span className="muted tiny">{p.min} min</span>
          </label>
        ))}
      </div>
      <AsiFunciona>un recorrido guiado dentro de la app; en una tarde aprende lo necesario y queda con permisos de práctica hasta terminarlo.</AsiFunciona>
    </Bloque>
  );
}

export function Reconocimientos({ tareas }: { tareas: TareaUI[] }) {
  const { salas, auditoria, toast, addAudit } = useStore();
  const porPersona = EQUIPO.map((p) => ({ p, n: tareas.filter((t) => t.persona === p.id && t.hecha).length, total: tareas.filter((t) => t.persona === p.id).length }));
  const top = [...porPersona].sort((a, b) => b.n / (b.total || 1) - a.n / (a.total || 1))[0];
  const salaEstable = salas.filter((x) => x.etapa !== "Secado").find((x) => enRango(x.h, x.obj.h) && enRango(x.t, x.obj.t) && x.id !== "s1") ?? salas[1];
  const respSala = salaEstable.responsable;
  const retiros = auditoria.filter((a) => a.accion === "Retiro" && a.usuario === "Iván T.").length;

  const premios = [
    { titulo: "Más tareas completadas hoy", quien: top.p.id, dato: `${top.n} de ${top.total} tareas` },
    { titulo: "Sala más estable", quien: respSala, dato: `${salaEstable.nombre}: clima en rango todo el día` },
    { titulo: "Dispensa sin errores", quien: "ivan", dato: `${retiros} retiros hoy, cero diferencias en la bóveda` },
  ];

  return (
    <Bloque titulo="Reconocimientos" idea="Reconocimientos">
      <div className="stack tight">
        {premios.map((r, i) => (
          <div key={r.titulo} className={s.premio}>
            <span className={s.premioN} aria-hidden="true">{i + 1}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="tiny muted">{r.titulo}</div>
              <div className="row nowrap" style={{ gap: 6 }}><Avatar nombre={nombrePersona(r.quien)} color={COLOR_PERSONA[r.quien]} size={20} /><b className="small">{nombrePersona(r.quien)}</b></div>
              <div className="tiny muted">{r.dato}</div>
            </div>
            <button type="button" className="btn ghost sm" onClick={() => { toast(`Reconocimiento enviado a ${nombrePersona(r.quien)} en el grupo del equipo`); addAudit("Reconocimiento", `${nombrePersona(r.quien)}: ${r.titulo}`); }}>Felicitar</button>
          </div>
        ))}
      </div>
      <AsiFunciona>se calcula solo con las tareas hechas y los datos de cada sala; se comparte el viernes con todo el equipo.</AsiFunciona>
    </Bloque>
  );
}
