"use client";

// ★ Accesos con credencial a cada sala y cámaras con eventos cruzados con los accesos.

import { useEffect, useRef, useState } from "react";
import s from "@/app/(panel)/seguridad/seguridad.module.css";
import { Pill } from "@/components/ui";
import { AsiFunciona, Avatar, Bloque, COLOR_PERSONA, nombrePersona } from "@/components/gestion/comun";
import { EQUIPO } from "@/lib/data";
import { CAMARAS, HORARIO, MOVIMIENTOS, PUERTAS, type Acceso, type Movimiento } from "@/lib/data/gestion";
import { HOY, fechaDiaMes, horaAhora } from "@/lib/format";
import { useStore } from "@/lib/store";

const nombrePuerta = (id: string) => PUERTAS.find((p) => p.id === id)?.nombre ?? id;
const min = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3, 5);

export function AccesosSalas({ accesos, setAccesos }: { accesos: Acceso[]; setAccesos: (f: (a: Acceso[]) => Acceso[]) => void }) {
  const { addAudit, toast } = useStore();
  const [persona, setPersona] = useState("gaston");
  const [puerta, setPuerta] = useState("s1");
  const [metodo, setMetodo] = useState<"Celular" | "Tarjeta">("Celular");
  const [estado, setEstado] = useState<{ puerta: string; ok: boolean } | null>(null);
  const [filtro, setFiltro] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const abrir = () => {
    const p = EQUIPO.find((x) => x.id === persona)!;
    const pu = PUERTAS.find((x) => x.id === puerta)!;
    const ok = pu.roles.includes(p.rol);
    const hora = horaAhora();
    const a: Acceso = { id: `ac${Date.now()}`, fecha: HOY, hora, persona, puerta, metodo, ok, nota: ok ? undefined : `${p.puesto}: sin permiso para ${pu.nombre}` };
    setAccesos((l) => [a, ...l]);
    setEstado({ puerta, ok });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setEstado(null), 4000);
    if (ok) {
      addAudit("Acceso a sala", `${p.nombre} abrió ${pu.nombre} con ${metodo.toLowerCase()}`);
      toast(`${pu.nombre}: abierta para ${p.nombre}. Se cierra sola en 10 s.`);
    } else {
      addAudit("Acceso denegado", `${p.nombre} intentó abrir ${pu.nombre} con ${metodo.toLowerCase()}`, true);
      toast(`Acceso denegado: ${p.nombre} no tiene permiso para ${pu.nombre}. Aviso a la presidencia.`);
    }
  };

  const hoy = accesos.filter((a) => a.fecha === HOY);
  const lista = accesos.filter((a) => !filtro || a.puerta === filtro);

  return (
    <div className="grid g2" style={{ alignItems: "start" }}>
      <div className="stack">
        <div className={s.puertas}>
          {PUERTAS.map((p) => {
            const ult = accesos.find((a) => a.puerta === p.id && a.ok);
            const ab = estado?.puerta === p.id;
            return (
              <button key={p.id} type="button" className={`${s.puerta} ${puerta === p.id ? s.sel : ""} ${ab ? (estado!.ok ? s.abierta : s.negada) : ""}`} onClick={() => setPuerta(p.id)}>
                <span className={s.candado} aria-hidden />
                <b className="small">{p.nombre}</b>
                <span className="tiny muted">{ab ? (estado!.ok ? "Abierta" : "Denegado") : ult ? `Última: ${ult.hora} · ${nombrePersona(ult.persona).split(" ")[0]}` : "Sin accesos"}</span>
              </button>
            );
          })}
        </div>
        <div className="card flat">
          <b className="small">Simular una apertura</b>
          <div className="grid g3" style={{ marginTop: 8, alignItems: "end" }}>
            <div>
              <label htmlFor="acc-persona">Quién</label>
              <select id="acc-persona" value={persona} onChange={(e) => setPersona(e.target.value)}>
                {EQUIPO.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="acc-puerta">Puerta</label>
              <select id="acc-puerta" value={puerta} onChange={(e) => setPuerta(e.target.value)}>
                {PUERTAS.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="acc-metodo">Con</label>
              <select id="acc-metodo" value={metodo} onChange={(e) => setMetodo(e.target.value as "Celular" | "Tarjeta")}>
                <option>Celular</option>
                <option>Tarjeta</option>
              </select>
            </div>
          </div>
          <button type="button" className="btn green" style={{ marginTop: 10, width: "100%" }} onClick={abrir}>Acercar credencial</button>
          <p className="tiny muted" style={{ margin: "8px 0 0" }}>Cada puerta abre solo para los roles que la necesitan. Presidencia entra a todas.</p>
        </div>
      </div>

      <div>
        <div className="row between" style={{ marginBottom: 8 }}>
          <span className="small"><b>{hoy.length}</b> accesos hoy · <span className={hoy.some((a) => !a.ok) ? "crit-text" : "muted"}>{hoy.filter((a) => !a.ok).length} denegados</span></span>
          <select aria-label="Filtrar por puerta" value={filtro} onChange={(e) => setFiltro(e.target.value)} style={{ width: "auto", padding: "5px 8px" }}>
            <option value="">Todas las puertas</option>
            {PUERTAS.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
        <div className="tablewrap" style={{ maxHeight: 420, overflowY: "auto" }}>
          <table>
            <thead><tr><th>Cuándo</th><th>Quién y dónde</th><th></th></tr></thead>
            <tbody>
              {lista.slice(0, 30).map((a) => (
                <tr key={a.id}>
                  <td className="mono small">{a.fecha === HOY ? "" : `${fechaDiaMes(a.fecha)} `}{a.hora}</td>
                  <td style={{ whiteSpace: "normal" }}>
                    <span className="row nowrap" style={{ gap: 6, alignItems: "flex-start" }}>
                      <Avatar nombre={nombrePersona(a.persona)} color={COLOR_PERSONA[a.persona]} size={20} />
                      <span className="small">{nombrePersona(a.persona)} · {nombrePuerta(a.puerta)}<span className="tiny muted" style={{ display: "block" }}>{a.metodo}{a.nota ? ` · ${a.nota}` : ""}</span></span>
                    </span>
                  </td>
                  <td>{a.ok ? <Pill tone="ok">Abrió</Pill> : <Pill tone="crit">Denegado</Pill>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const fueraDeHorario = (h: string) => h < HORARIO.abre || h >= HORARIO.cierra;

export interface EventoCamara {
  m: Movimiento;
  fuera: boolean;
  acceso?: Acceso;
  nivel: "ok" | "warn" | "crit" | "info";
  texto: string;
}

export function cruzarEventos(accesos: Acceso[]): EventoCamara[] {
  return MOVIMIENTOS.map((m) => {
    const cam = CAMARAS.find((c) => c.id === m.camara)!;
    const fuera = fueraDeHorario(m.hora);
    const acceso = accesos.find((a) => a.ok && a.puerta === cam.puerta && a.fecha === m.fecha && min(m.hora) - min(a.hora) >= 0 && min(m.hora) - min(a.hora) <= 10);
    if (!fuera) return { m, fuera, acceso, nivel: "info" as const, texto: acceso ? `En horario. Coincide con ${nombrePersona(acceso.persona)} (${acceso.hora}).` : "En horario de atención." };
    if (acceso?.nota?.includes("Guardia")) return { m, fuera, acceso, nivel: "ok" as const, texto: `Fuera de horario, justificado: ${nombrePersona(acceso.persona)} entró a las ${acceso.hora} (${acceso.nota.toLowerCase()}).` };
    if (acceso) return { m, fuera, acceso, nivel: "warn" as const, texto: `Fuera de horario con credencial válida de ${nombrePersona(acceso.persona)} (${acceso.hora}). Pedir motivo.` };
    return { m, fuera, nivel: "crit" as const, texto: "Movimiento fuera de horario sin ningún acceso registrado." };
  });
}

export function Camaras({ accesos }: { accesos: Acceso[] }) {
  const { addAudit, toast } = useStore();
  const [revisados, setRevisados] = useState<Record<string, string>>({});
  const eventos = cruzarEventos(accesos);
  const ultimo = (camId: string) => eventos.find((e) => e.m.camara === camId);

  const revisar = (e: EventoCamara, conclusion: string) => {
    setRevisados((r) => ({ ...r, [e.m.id]: conclusion }));
    addAudit("Revisión de cámara", `${CAMARAS.find((c) => c.id === e.m.camara)?.nombre} ${e.m.hora}: ${conclusion}`, true);
    toast("Evento revisado y anotado en el registro");
  };

  return (
    <Bloque titulo="Cámaras con eventos" idea="Cámaras con eventos" accion={<Pill tone={eventos.some((e) => e.nivel === "crit" && !revisados[e.m.id]) ? "crit" : "ok"}>{eventos.filter((e) => e.fuera).length} movimientos fuera de horario</Pill>}>
      <div className={s.camaras}>
        {CAMARAS.map((c, i) => {
          const ev = ultimo(c.id);
          const alerta = ev && ev.nivel === "crit" && !revisados[ev.m.id];
          return (
            <div key={c.id} className={`${s.feed} ${alerta ? s.alerta : ""}`}>
              <span className={s.feedForma} style={{ left: `${10 + i * 7}%`, width: "28%", height: `${30 + i * 6}%` }} />
              <span className={s.feedForma} style={{ right: "12%", width: "22%", height: `${22 + i * 4}%` }} />
              {alerta && <span className={s.caja} style={{ left: "42%", top: "34%", width: "16%", height: "40%" }} />}
              <span className={s.rec}>REC · {c.nombre}</span>
              <span className={s.feedPie}><span>CAM {i + 1}</span><span>{ev ? `${ev.m.fecha === HOY ? "" : fechaDiaMes(ev.m.fecha) + " "}${ev.m.hora}` : "en vivo"}</span></span>
            </div>
          );
        })}
      </div>
      <div className="stack tight" style={{ marginTop: 12 }}>
        {eventos.map((e) => {
          const cam = CAMARAS.find((c) => c.id === e.m.camara)!;
          const rev = revisados[e.m.id];
          return (
            <div key={e.m.id} className={`alert ${rev ? "ok" : e.nivel === "warn" ? "" : e.nivel}`} style={{ alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                <b>{cam.nombre} · {e.m.fecha === HOY ? "hoy" : fechaDiaMes(e.m.fecha)} {e.m.hora} · movimiento de {e.m.duracion}</b>
                <span>{rev ? `Revisado: ${rev}` : e.texto}</span>
              </div>
              {!rev && e.nivel !== "info" && e.nivel !== "ok" && (
                <div className="row" style={{ gap: 6 }}>
                  <button type="button" className="btn ghost sm" onClick={() => revisar(e, e.acceso ? "motivo informado: conteo extra de stock" : "grabación revisada, sin intrusión")}>Marcar revisado</button>
                  <button type="button" className="btn danger sm" onClick={() => { toast("Aviso enviado a la directiva y al servicio de seguridad con el clip del evento"); addAudit("Alerta de cámara", `${cam.nombre} ${e.m.hora}: aviso a la directiva`, true); }}>Avisar</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <AsiFunciona>fuera de {HORARIO.abre} a {HORARIO.cierra}, cada movimiento se cruza con el registro de accesos. Si nadie entró, avisa al instante con el clip.</AsiFunciona>
    </Bloque>
  );
}
