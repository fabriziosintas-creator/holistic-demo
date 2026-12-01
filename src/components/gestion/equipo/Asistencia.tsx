"use client";

// Fichaje con QR de la sede y calendario de turnos y guardias.

import { useEffect, useState } from "react";
import s from "@/app/(panel)/equipo/equipo.module.css";
import { BarsH, Pill, QR } from "@/components/ui";
import { AsiFunciona, Avatar, Bloque, COLOR_PERSONA, nombrePersona } from "@/components/gestion/comun";
import { EQUIPO } from "@/lib/data";
import { DIAS_SEMANA, HORAS_SEMANA, TURNOS_INICIALES, type Fichaje } from "@/lib/data/gestion";
import { HOY, fmt, horaAhora } from "@/lib/format";
import { useStore } from "@/lib/store";

const minutos = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3, 5);

export function FichajeQR({ fichajes, setFichajes }: { fichajes: Fichaje[]; setFichajes: (f: (x: Fichaje[]) => Fichaje[]) => void }) {
  const { addAudit, toast } = useStore();
  const [quien, setQuien] = useState("mariela");
  const [seg, setSeg] = useState(30);
  const [token, setToken] = useState(1);

  // El QR cambia cada 30 segundos para que no se pueda fichar con una foto
  useEffect(() => {
    const id = setInterval(() => {
      const r = 30 - (Math.floor(Date.now() / 1000) % 30);
      setSeg(r);
      if (r === 30) setToken((t) => t + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const escanear = () => {
    const hora = horaAhora();
    const abierto = fichajes.find((f) => f.persona === quien && !f.salida);
    if (abierto) {
      setFichajes((l) => l.map((f) => (f === abierto ? { ...f, salida: hora } : f)));
      addAudit("Fichaje", `${nombrePersona(quien)} registró su salida a las ${hora}`);
      toast(`Salida registrada: ${nombrePersona(quien)} ${hora}`);
    } else {
      setFichajes((l) => [...l, { persona: quien, entrada: hora }]);
      addAudit("Fichaje", `${nombrePersona(quien)} registró su entrada a las ${hora}`);
      toast(`Entrada registrada: ${nombrePersona(quien)} ${hora}`);
    }
  };

  const enSede = fichajes.filter((f) => !f.salida).length;
  const horas = EQUIPO.map((p) => ({ label: p.nombre, value: (HORAS_SEMANA[p.id] ?? []).reduce((a, b) => a + b, 0), color: "var(--violeta)" }));

  return (
    <Bloque titulo="Fichaje con QR" idea="Fichaje con QR" accion={<Pill tone="ok">{enSede} en la sede</Pill>}>
      <div className="row" style={{ alignItems: "flex-start", gap: 16 }}>
        <div style={{ textAlign: "center" }}>
          <QR value={`HOLISTIC|FICHAJE|SEDE|${HOY}|T${token}`} size={124} />
          <div className="tiny muted" style={{ marginTop: 4 }}>QR de la sede · cambia en {seg} s</div>
        </div>
        <div className="stack" style={{ flex: "1 1 200px", minWidth: 0 }}>
          <div>
            <label htmlFor="fich-quien">Simular escaneo con el celular de</label>
            <select id="fich-quien" value={quien} onChange={(e) => setQuien(e.target.value)}>
              {EQUIPO.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </div>
          <button type="button" className="btn green" onClick={escanear}>{fichajes.some((f) => f.persona === quien && !f.salida) ? "Escanear: registrar salida" : "Escanear: registrar entrada"}</button>
          <span className="tiny muted">El celular valida que estás en la sede y que el QR es el de este momento.</span>
        </div>
      </div>
      <div className="tablewrap" style={{ marginTop: 12 }}>
        <table>
          <thead><tr><th>Persona</th><th>Entrada</th><th>Salida</th><th>Hoy</th></tr></thead>
          <tbody>
            {fichajes.map((f, i) => (
              <tr key={`${f.persona}-${i}`}>
                <td><span className="row nowrap" style={{ gap: 6 }}><Avatar nombre={nombrePersona(f.persona)} color={COLOR_PERSONA[f.persona]} size={22} />{nombrePersona(f.persona)}</span></td>
                <td className="mono">{f.entrada}</td>
                <td className="mono">{f.salida ?? "—"}</td>
                <td>{f.salida ? `${fmt((minutos(f.salida) - minutos(f.entrada)) / 60, 1)} h` : <Pill tone="ok">En la sede</Pill>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="divider" />
      <b className="small">Horas de lunes a viernes</b>
      <div style={{ marginTop: 8 }}><BarsH rows={horas} unit=" h" height={6} /></div>
    </Bloque>
  );
}

export type Turnos = typeof TURNOS_INICIALES;

export function TurnosGuardias({ turnos, setTurnos }: { turnos: Turnos; setTurnos: (f: (t: Turnos) => Turnos) => void }) {
  const { addAudit, toast } = useStore();
  const cultivo = EQUIPO.filter((p) => p.rol === "cultivo").map((p) => p.id);
  const hoyIdx = DIAS_SEMANA.findIndex((d) => d.fecha === HOY);

  const cambiarGuardia = (i: number) => {
    const actual = turnos[i].guardia;
    const sig = cultivo[(cultivo.indexOf(actual) + 1) % cultivo.length];
    setTurnos((t) => t.map((x, k) => (k === i ? { ...x, guardia: sig } : x)));
    addAudit("Cambio de guardia", `Guardia del ${DIAS_SEMANA[i].dia} ${DIAS_SEMANA[i].fecha.slice(8)}: ${nombrePersona(actual)} → ${nombrePersona(sig)}`);
    toast(`Guardia del ${DIAS_SEMANA[i].dia}: ${nombrePersona(sig)}. Se le avisó por WhatsApp.`);
  };

  const fila = (titulo: string, get: (i: number) => string[]) => (
    <>
      <div className={s.rotulo}>{titulo}</div>
      {DIAS_SEMANA.map((d, i) => (
        <div key={d.fecha} className={i === hoyIdx ? s.hoyCol : undefined}>
          {get(i).map((p) => <Avatar key={p} nombre={nombrePersona(p)} color={COLOR_PERSONA[p]} size={22} />)}
        </div>
      ))}
    </>
  );

  return (
    <Bloque titulo="Turnos y guardias" idea="Turnos y guardias" accion={<Pill tone="info">Guardia hoy: {nombrePersona(turnos[hoyIdx].guardia)}</Pill>}>
      <div className={s.semana}>
        <div className={s.rotulo} />
        {DIAS_SEMANA.map((d, i) => (
          <div key={d.fecha} className={`${s.dia} ${i === hoyIdx ? s.hoyCol : ""}`}><b>{d.dia}</b><span className="tiny">{+d.fecha.slice(8)}</span></div>
        ))}
        {fila("Mañana", (i) => turnos[i].manana)}
        {fila("Tarde", (i) => turnos[i].tarde)}
        <div className={s.rotulo}>Guardia</div>
        {DIAS_SEMANA.map((d, i) => (
          <div key={d.fecha} className={i === hoyIdx ? s.hoyCol : undefined} style={{ background: "color-mix(in srgb, var(--violeta) 9%, var(--panel))" }}>
            <button type="button" className={s.guardiaBtn} onClick={() => cambiarGuardia(i)} title="Tocá para cambiar la guardia">
              <Avatar nombre={nombrePersona(turnos[i].guardia)} color={COLOR_PERSONA[turnos[i].guardia]} size={22} />
            </button>
          </div>
        ))}
      </div>
      <div className="legend" style={{ marginTop: 10 }}>
        {EQUIPO.map((p) => <span key={p.id}><i style={{ background: COLOR_PERSONA[p.id], borderRadius: "50%", border: "1px solid var(--line-2)" }} />{p.nombre}</span>)}
      </div>
      <AsiFunciona>la guardia recibe primero las alarmas de las salas; si no responde en 10 minutos, escala a la siguiente persona. Tocá un avatar de la fila de guardia para cambiarla.</AsiFunciona>
    </Bloque>
  );
}
