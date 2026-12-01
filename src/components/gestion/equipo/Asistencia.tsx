"use client";

// Fichaje con QR de la sede (el reloj fichador y la tarjeta de cartón donde
// queda estampada cada hora) y calendario de turnos y guardias.

import { useEffect, useState, type CSSProperties } from "react";
import s from "@/app/(panel)/equipo/equipo.module.css";
import { Bandera } from "@/components/carrera";
import { BarsH, Pill, QR } from "@/components/ui";
import { AsiFunciona, Avatar, Bloque, COLOR_PERSONA, nombrePersona } from "@/components/gestion/comun";
import { EQUIPO } from "@/lib/data";
import { DIAS_SEMANA, HORAS_SEMANA, TURNOS_INICIALES, type Fichaje } from "@/lib/data/gestion";
import { HOY, fmt, horaAhora } from "@/lib/format";
import { useStore } from "@/lib/store";

const minutos = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3, 5);
/** Giro chico y fijo de cada sello (no al azar: igual en servidor y cliente). */
const giro = (i: number, k: number) => `${(((i * 7 + k * 3) % 5) - 2) * 0.7}deg`;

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

  const abierto = fichajes.some((f) => f.persona === quien && !f.salida);

  const escanear = () => {
    const hora = horaAhora();
    const fila = fichajes.find((f) => f.persona === quien && !f.salida);
    if (fila) {
      setFichajes((l) => l.map((f) => (f === fila ? { ...f, salida: hora } : f)));
      addAudit("Fichaje", `${nombrePersona(quien)} registró su salida a las ${hora}`);
      toast(`Salida registrada: ${nombrePersona(quien)} ${hora}`);
    } else {
      setFichajes((l) => [...l, { persona: quien, entrada: hora }]);
      addAudit("Fichaje", `${nombrePersona(quien)} registró su entrada a las ${hora}`);
      toast(`Entrada registrada: ${nombrePersona(quien)} ${hora}`);
    }
  };

  const enSede = fichajes.filter((f) => !f.salida).length;
  // La última marca del reloj (entrada o salida), para su pantalla
  const marcas = fichajes.flatMap((f) => [{ persona: f.persona, hora: f.entrada, tipo: "ENT" }, ...(f.salida ? [{ persona: f.persona, hora: f.salida, tipo: "SAL" }] : [])]);
  const ultimo = [...marcas].sort((a, b) => b.hora.localeCompare(a.hora))[0];
  const horas = EQUIPO.map((p) => ({ label: p.nombre, value: (HORAS_SEMANA[p.id] ?? []).reduce((a, b) => a + b, 0), color: "var(--etiqueta)" }));

  return (
    <Bloque titulo="Fichaje con QR" idea="Fichaje con QR" className="etq" accion={<Pill tone="ok">{enSede} en la sede</Pill>}>
      <div className={s.fichaje}>
        {/* El reloj fichador de la sede: QR que cambia y pantalla con la última marca */}
        <div className={s.fichador}>
          <span className={s.fichadorMarca}><span>Holistic</span><span>Sede</span></span>
          <QR value={`HOLISTIC|FICHAJE|SEDE|${HOY}|T${token}`} size={118} />
          <span className={s.fichadorPantalla} aria-hidden="true">
            <span><span>QR NUEVO EN</span><span>{String(seg).padStart(2, "0")} S</span></span>
            <span className={s.cuenta} aria-hidden="true"><i style={{ width: `${Math.round((seg / 30) * 100)}%` }} /></span>
            {ultimo && <span><span>{ultimo.tipo} {nombrePersona(ultimo.persona).split(" ")[0].toUpperCase()}</span><span>{ultimo.hora}</span></span>}
          </span>
        </div>
        <div className={s.fichajeControles}>
          <div>
            <label htmlFor="fich-quien">Simular escaneo con el celular de</label>
            <select id="fich-quien" value={quien} onChange={(e) => setQuien(e.target.value)}>
              {EQUIPO.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </div>
          <button type="button" className="btn green" onClick={escanear}>{abierto ? "Escanear: registrar salida" : "Escanear: registrar entrada"}</button>
          <span className="tiny muted">El celular valida que estás en la sede y que el QR es el de este momento.</span>
        </div>
      </div>

      {/* La tarjeta de fichaje: cada hora queda estampada */}
      <div className={s.tarjeta}>
        <div className={s.tarjetaHead}><b>Tarjeta de fichaje</b><span>Sáb 28/11 · sede del club</span></div>
        <div role="table" aria-label="Tarjeta de fichaje de hoy">
          <div className={`${s.tarjetaFila} ${s.tarjetaCols}`} role="row">
            <span role="columnheader">Persona</span><span role="columnheader">Entrada</span><span role="columnheader">Salida</span><span role="columnheader">Hoy</span>
          </div>
          {fichajes.map((f, i) => (
            <div key={`${f.persona}-${i}`} className={s.tarjetaFila} role="row">
              <span className={s.tarjetaPersona} role="cell"><Avatar nombre={nombrePersona(f.persona)} color={COLOR_PERSONA[f.persona]} size={22} /><span>{nombrePersona(f.persona)}</span></span>
              <span role="cell" className={s.celdaSello}><span className={s.sello} style={{ "--giro": giro(i, 0), animationDelay: `${i * 60}ms` } as CSSProperties}>{f.entrada}</span></span>
              <span role="cell" className={s.celdaSello}>
                {f.salida
                  ? <span key={f.salida} className={s.sello} style={{ "--giro": giro(i, 1) } as CSSProperties}>{f.salida}</span>
                  : <span className={s.selloVacio}>—</span>}
              </span>
              <span role="cell">
                {f.salida
                  ? <span className={`${s.tarjetaHoy} ${s.mono}`}>{fmt((minutos(f.salida) - minutos(f.entrada)) / 60, 1)} h</span>
                  : <span className={s.tarjetaHoy}><i className={`${s.luz} ${s.luzOn}`} aria-hidden="true" />En la sede</span>}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className={s.horas}>
        <span className="rotulo">Horas de lunes a viernes</span>
        <div style={{ marginTop: 8 }}><BarsH rows={horas} unit=" h" height={6} /></div>
      </div>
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
          <div key={d.fecha} className={`${s.dia} ${i === hoyIdx ? s.hoyCol : ""}`}><b>{d.dia}</b><span>{+d.fecha.slice(8)}</span></div>
        ))}
        {fila("Mañana", (i) => turnos[i].manana)}
        {fila("Tarde", (i) => turnos[i].tarde)}
        {/* La guardia recibe las alarmas: lleva la bandera amarilla de atención */}
        <div className={s.rotulo}><Bandera tipo="amarilla" size={13} />Guardia</div>
        {DIAS_SEMANA.map((d, i) => (
          <div key={d.fecha} className={`${s.guardia} ${i === hoyIdx ? s.hoyCol : ""}`}>
            <button type="button" className={s.guardiaBtn} onClick={() => cambiarGuardia(i)} title="Tocá para cambiar la guardia" aria-label={`Guardia del ${d.dia}: ${nombrePersona(turnos[i].guardia)}. Cambiar`}>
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
