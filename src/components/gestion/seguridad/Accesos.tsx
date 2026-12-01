"use client";

// ★ Accesos con credencial a cada sala, sobre el plano de la sede: cada puerta
// es una luz (apagada = cerrada, verde = abrió, roja = acceso denegado).
// Cámaras con eventos cruzados con los accesos.

import { useEffect, useRef, useState } from "react";
import s from "@/app/(panel)/seguridad/seguridad.module.css";
import { Bandera, type TipoBandera } from "@/components/carrera";
import { Pill } from "@/components/ui";
import { AsiFunciona, Avatar, Bloque, COLOR_PERSONA, nombrePersona } from "@/components/gestion/comun";
import { EQUIPO } from "@/lib/data";
import { CAMARAS, HORARIO, MOVIMIENTOS, PUERTAS, type Acceso, type Movimiento } from "@/lib/data/gestion";
import { HOY, fechaDiaMes, horaAhora } from "@/lib/format";
import { useStore } from "@/lib/store";

const nombrePuerta = (id: string) => PUERTAS.find((p) => p.id === id)?.nombre ?? id;
const min = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3, 5);

export type EstadoLuz = "apagada" | "abierta" | "negada" | "alerta";
const TEXTO_LUZ: Record<EstadoLuz, string> = { apagada: "cerrada", abierta: "abierta", negada: "acceso denegado", alerta: "para revisar" };

/** Luz de estado: el color solo dice algo (abrió, denegado, para revisar). */
export function Luz({ estado, etiqueta, className }: { estado: EstadoLuz; etiqueta: string; className?: string }) {
  return <span className={`${s.luz} ${estado !== "apagada" ? s[`luz_${estado}`] : ""} ${className ?? ""}`} role="img" aria-label={etiqueta} />;
}

/* Cómo se dibuja cada puerta en el plano: nombre corto, qué es y hacia dónde abre. */
const PLANO: Record<string, { nombre: string; sub: string; puerta: "abajo" | "arriba" | "calle" }> = {
  s1: { nombre: "Sala 1", sub: "Flora", puerta: "abajo" },
  s2: { nombre: "Sala 2", sub: "Vege", puerta: "abajo" },
  s3: { nombre: "Sala 3", sub: "Madres", puerta: "abajo" },
  s4: { nombre: "Sala 4", sub: "Secado", puerta: "abajo" },
  ingreso: { nombre: "Ingreso", sub: "Puerta a la calle", puerta: "calle" },
  dispensa: { nombre: "Dispensa", sub: "Atención", puerta: "arriba" },
  boveda: { nombre: "Bóveda", sub: "Stock", puerta: "arriba" },
  oficina: { nombre: "Oficina", sub: "Y archivo", puerta: "arriba" },
};
const CLASE_PUERTA = { abajo: s.puertaAbajo, arriba: s.puertaArriba, calle: s.puertaCalle };

/** Cámara dibujada a trazo, para marcar en el plano dónde hay una. */
function IcoCamara() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7h12v10H3z" />
      <path d="M15 10.5l6-3v9l-6-3" />
    </svg>
  );
}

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
    <>
      {/* ---------- Plano de la sede ---------- */}
      <div className={s.plano}>
        <div className={s.planoGrilla}>
          {PUERTAS.map((p) => {
            const d = PLANO[p.id] ?? { nombre: p.nombre, sub: "", puerta: "abajo" as const };
            const ult = accesos.find((a) => a.puerta === p.id && a.ok);
            const rechazos = hoy.filter((a) => a.puerta === p.id && !a.ok).length;
            const ab = estado?.puerta === p.id ? estado : null;
            const luz: EstadoLuz = ab ? (ab.ok ? "abierta" : "negada") : "apagada";
            const cam = CAMARAS.findIndex((c) => c.puerta === p.id);
            const resumen = `${p.nombre}: puerta ${TEXTO_LUZ[luz]}. ${ult ? `Última apertura ${ult.fecha === HOY ? "" : fechaDiaMes(ult.fecha) + " "}${ult.hora}, ${nombrePersona(ult.persona)}.` : "Sin accesos."}${rechazos ? ` ${rechazos} ${rechazos === 1 ? "intento denegado" : "intentos denegados"} hoy.` : ""}${cam >= 0 ? ` Con cámara ${cam + 1}.` : ""} Elegir para simular.`;
            return (
              <button
                key={p.id}
                type="button"
                style={{ gridArea: p.id }}
                className={`${s.ambiente} ${puerta === p.id ? s.ambienteSel : ""} ${luz === "abierta" ? s.ambienteAbierta : luz === "negada" ? s.ambienteNegada : ""}`}
                onClick={() => setPuerta(p.id)}
                aria-pressed={puerta === p.id}
                aria-label={resumen}
              >
                <span className={s.ambienteNombre}><b>{d.nombre}</b><span>{d.sub}</span></span>
                {cam >= 0 && <span className={s.cam}><IcoCamara />CAM {cam + 1}</span>}
                <span className={s.ambienteDato}>
                  {luz !== "apagada"
                    ? <span className={s.ambienteEstado}>{luz === "abierta" ? "Abierta" : "Denegado"}</span>
                    : ult
                      ? <span><b>{ult.fecha === HOY ? "" : `${fechaDiaMes(ult.fecha)} `}{ult.hora}</b> · {nombrePersona(ult.persona).split(" ")[0]}</span>
                      : <span>Sin accesos</span>}
                  {rechazos > 0 && <span className={s.rechazos}>{rechazos} {rechazos === 1 ? "denegado" : "denegados"} hoy</span>}
                </span>
                <Luz estado={luz} etiqueta={`Puerta de ${p.nombre}: ${TEXTO_LUZ[luz]}`} className={`${s.puerta} ${CLASE_PUERTA[d.puerta]}`} />
              </button>
            );
          })}
          <div className={s.pasillo} style={{ gridArea: "pasillo" }} aria-hidden="true">Pasillo</div>
        </div>
        <div className={s.planoPie}>
          <span className={s.calle} aria-hidden="true">Calle</span>
          <span className={s.leyenda} aria-hidden="true">
            <span><span className={s.luz} />Cerrada</span>
            <span><span className={`${s.luz} ${s.luz_abierta}`} />Abrió</span>
            <span><span className={`${s.luz} ${s.luz_negada}`} />Denegado</span>
            <span><IcoCamara />Cámara</span>
          </span>
        </div>
      </div>

      {/* ---------- Lector y registro ---------- */}
      <div className={s.lector}>
        <div className={s.simular}>
          <span className="rotulo">Lector de credenciales · {nombrePuerta(puerta)}</span>
          <div className={s.simularCampos}>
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
          <button type="button" className="btn green" style={{ marginTop: 12, width: "100%" }} onClick={abrir}>Acercar credencial</button>
          <p className="tiny muted" style={{ margin: "8px 0 0" }}>Cada puerta abre solo para los roles que la necesitan. Presidencia entra a todas. También podés elegir la puerta tocándola en el plano.</p>
        </div>

        <div>
          <div className="row between" style={{ marginBottom: 8 }}>
            <span className="small"><b>{hoy.length}</b> accesos hoy · <span className={hoy.some((a) => !a.ok) ? "crit-text" : "muted"}>{hoy.filter((a) => !a.ok).length} denegados</span></span>
            <select aria-label="Filtrar por puerta" value={filtro} onChange={(e) => setFiltro(e.target.value)} style={{ width: "auto", padding: "5px 8px" }}>
              <option value="">Todas las puertas</option>
              {PUERTAS.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </div>
          <div className={`tablewrap ${s.registro}`}>
            <table>
              <thead><tr><th>Cuándo</th><th>Quién y dónde</th><th>Puerta</th></tr></thead>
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
                    <td>
                      <span className={`${s.registroEstado} ${a.ok ? "" : "crit-text"}`}>
                        <Luz estado={a.ok ? "abierta" : "negada"} etiqueta={a.ok ? "Abrió" : "Acceso denegado"} />
                        {a.ok ? "Abrió" : "Denegado"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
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

// Bandera de cada evento: roja = urgente, amarilla = atención, verde = en orden; revisado = a cuadros.
const BANDERA_NIVEL: Record<EventoCamara["nivel"], TipoBandera | null> = { crit: "roja", warn: "amarilla", ok: "verde", info: null };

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
            <div key={c.id} className={`${s.feed} ${alerta ? s.alerta : ""}`} role="img" aria-label={`Cámara ${i + 1}, ${c.nombre}: ${alerta ? "movimiento sin acceso registrado, para revisar" : "en línea"}`}>
              <span className={s.feedForma} style={{ left: `${10 + i * 7}%`, width: "28%", height: `${30 + i * 6}%` }} />
              <span className={s.feedForma} style={{ right: "12%", width: "22%", height: `${22 + i * 4}%` }} />
              {alerta && <span className={s.caja} style={{ left: "42%", top: "34%", width: "16%", height: "40%" }} />}
              <span className={s.rec}>REC · {c.nombre}</span>
              <span className={s.feedPie}><span>CAM {i + 1}</span><span>{ev ? `${ev.m.fecha === HOY ? "" : fechaDiaMes(ev.m.fecha) + " "}${ev.m.hora}` : "en vivo"}</span></span>
            </div>
          );
        })}
      </div>
      <ul className={s.eventos}>
        {eventos.map((e) => {
          const cam = CAMARAS.find((c) => c.id === e.m.camara)!;
          const rev = revisados[e.m.id];
          const bandera: TipoBandera | null = rev ? "cuadros" : BANDERA_NIVEL[e.nivel];
          return (
            <li key={e.m.id} className={s.evento}>
              <span>{bandera && <Bandera tipo={bandera} size={18} />}</span>
              <div>
                <b>{cam.nombre} · {e.m.fecha === HOY ? "hoy" : fechaDiaMes(e.m.fecha)} <span className={s.eventoHora}>{e.m.hora}</span> · movimiento de {e.m.duracion}</b>
                <span>{rev ? `Revisado: ${rev}` : e.texto}</span>
              </div>
              {!rev && e.nivel !== "info" && e.nivel !== "ok" ? (
                <div className={s.eventoAcciones}>
                  <button type="button" className="btn ghost sm" onClick={() => revisar(e, e.acceso ? "motivo informado: conteo extra de stock" : "grabación revisada, sin intrusión")}>Marcar revisado</button>
                  <button type="button" className="btn danger sm" onClick={() => { toast("Aviso enviado a la directiva y al servicio de seguridad con el clip del evento"); addAudit("Alerta de cámara", `${cam.nombre} ${e.m.hora}: aviso a la directiva`, true); }}>Avisar</button>
                </div>
              ) : <span />}
            </li>
          );
        })}
      </ul>
      <AsiFunciona>fuera de {HORARIO.abre} a {HORARIO.cierra}, cada movimiento se cruza con el registro de accesos. Si nadie entró, avisa al instante con el clip.</AsiFunciona>
    </Bloque>
  );
}
