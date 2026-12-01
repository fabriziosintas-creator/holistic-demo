"use client";

// ★ Tareas del día en el celular: cada persona ve solo lo suyo, ordenado por
// sala, y lo marca hecho con una foto. Comentarios y fotos dentro de la tarea.

import { useState } from "react";
import s from "@/app/(panel)/equipo/equipo.module.css";
import { Bar, IdeaTag, Pill } from "@/components/ui";
import { Avatar, COLOR_PERSONA, nombrePersona } from "@/components/gestion/comun";
import { EQUIPO, enRango } from "@/lib/data";
import { MANUALES, type Comentario, type Tarea } from "@/lib/data/gestion";
import { horaAhora } from "@/lib/format";
import { useStore } from "@/lib/store";

const ORDEN_SALAS = ["Sala 1", "Sala 2", "Sala 3", "Sala 4", "Bóveda", "Dispensa", "Oficina"];

export interface TareaUI extends Tarea {
  foto?: boolean;
}

export function TareasDelDia({ tareas, setTareas, comentarios, setComentarios, persona, setPersona, onManual }: {
  tareas: TareaUI[];
  setTareas: (f: (t: TareaUI[]) => TareaUI[]) => void;
  comentarios: Record<string, Comentario[]>;
  setComentarios: (f: (c: Record<string, Comentario[]>) => Record<string, Comentario[]>) => void;
  persona: string;
  setPersona: (id: string) => void;
  onManual: (id: string) => void;
}) {
  const { salas, usuario, addAudit, toast } = useStore();
  const [sel, setSel] = useState<string | null>(null);
  const [camara, setCamara] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  const [texto, setTexto] = useState("");

  const s1 = salas[0];
  const warn = s1.plantas.filter((p) => p.estado === "warn").length;
  const humOk = enRango(s1.h, s1.obj.h);
  // Algunas tareas se ajustan solas con lo que pasa en las salas
  const ajustar = (t: TareaUI): TareaUI => {
    if (t.id === "t2" || t.id === "t20") return { ...t, titulo: t.id === "t2" ? `Medir EC en las ${warn} plantas con puntas quemadas` : `Diagnóstico de las ${warn} plantas marcadas`, };
    if (t.id === "t3") return { ...t, detalle: humOk ? `A las 16:20 la sala llegó a 61%. Ahora está en ${s1.h}%: confirmar y cerrar.` : `La sala está en ${s1.h}% (objetivo ${s1.obj.h[0]} a ${s1.obj.h[1]}%). El deshumidificador ya está prendido.` };
    return t;
  };

  const mias = tareas
    .filter((t) => t.persona === persona)
    .map(ajustar)
    .sort((a, b) => ORDEN_SALAS.indexOf(a.sala) - ORDEN_SALAS.indexOf(b.sala) || a.hora.localeCompare(b.hora));
  const hechas = mias.filter((t) => t.hecha).length;
  const salasDe = [...new Set(mias.map((t) => t.sala))];
  const actual = mias.find((t) => t.id === sel) ?? mias.find((t) => !t.hecha) ?? mias[0];
  const hilo = actual ? comentarios[actual.id] ?? [] : [];
  const manual = actual?.manual ? MANUALES.find((m) => m.id === actual.manual) : undefined;
  const quien = nombrePersona(persona);

  const sacarFoto = () => {
    if (!camara) return;
    const t = mias.find((x) => x.id === camara);
    setFlash(true);
    const hora = horaAhora();
    setTimeout(() => {
      setFlash(false);
      setTareas((l) => l.map((x) => (x.id === camara ? { ...x, hecha: hora, foto: true } : x)));
      setComentarios((c) => ({ ...c, [camara]: [...(c[camara] ?? []), { quien, hora, texto: "Tarea hecha. Foto adjunta.", foto: true }] }));
      if (t) addAudit("Tarea hecha", `${quien}: ${t.titulo} (${t.sala}), con foto`);
      toast(`Hecha: ${t?.titulo ?? "tarea"}`);
      setSel(camara);
      setCamara(null);
    }, 350);
  };

  const comentar = () => {
    if (!actual || !texto.trim()) return;
    const c: Comentario = { quien: usuario, hora: horaAhora(), texto: texto.trim() };
    setComentarios((m) => ({ ...m, [actual.id]: [...(m[actual.id] ?? []), c] }));
    setTexto("");
    toast(`Comentario enviado a ${quien} dentro de la tarea`);
  };

  return (
    <div>
      <div className="chips" style={{ marginBottom: 14 }}>
        {EQUIPO.map((p) => (
          <button key={p.id} type="button" className={`chip ${persona === p.id ? "on" : ""}`} onClick={() => { setPersona(p.id); setSel(null); setCamara(null); }}>
            {p.nombre} <span className="muted">· {tareas.filter((t) => t.persona === p.id && !t.hecha).length}</span>
          </button>
        ))}
      </div>
      <div className={s.tareasWrap}>
        <div className={s.phone}>
          <div className={s.screen}>
            <div className={s.notch} />
            <div className={s.statusBar}><span>17:05</span><span>Holistic · Equipo</span></div>
            <div className={s.appHead}>
              <span className="muted tiny">Hola, {quien.split(" ")[0]}</span>
              <b>Tus tareas de hoy</b>
              <div className="row between tiny" style={{ marginTop: 4 }}>
                <span className="muted">{hechas} de {mias.length} hechas</span>
                <span className="muted">{salasDe.join(" · ")}</span>
              </div>
            </div>
            <div className={s.lista}>
              {salasDe.map((sala) => (
                <div key={sala} className="stack tight">
                  <div className={s.salaTitle}>{sala}</div>
                  {mias.filter((t) => t.sala === sala).map((t) => (
                    <button key={t.id} type="button" className={`${s.tarea} ${t.hecha ? s.hecha : ""} ${actual?.id === t.id ? s.sel : ""}`} onClick={() => setSel(t.id)}>
                      <span className={s.circ}>{t.hecha ? "✓" : ""}</span>
                      <span style={{ minWidth: 0 }}>
                        <span className={s.tit}>{t.titulo}</span>
                        <span className="row tiny muted" style={{ gap: 6, marginTop: 2 }}>
                          <span className="mono">{t.hecha ? `Hecha ${t.hecha}` : t.hora}</span>
                          {t.manual && <span>· manual</span>}
                          {(comentarios[t.id]?.length ?? 0) > 0 && <span>· {comentarios[t.id].length} mensajes</span>}
                          {t.foto && <span className="ok-text">· foto</span>}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
            {camara && (
              <div className={s.camara}>
                <div className="row between" style={{ padding: "12px 14px 0", color: "#fff" }}>
                  <span className="small">Foto de la tarea</span>
                  <button type="button" className="btn ghost sm" style={{ color: "#fff", borderColor: "rgba(255, 255, 255, 0.4)" }} onClick={() => setCamara(null)}>Cancelar</button>
                </div>
                <div className={`${s.visor} ${s.foto} ${flash ? s.flash : ""}`}>
                  <span className={s.fotoSello}>{mias.find((t) => t.id === camara)?.sala} · encuadrá la planta o el equipo</span>
                </div>
                <button type="button" className={s.disparador} aria-label="Sacar foto" onClick={sacarFoto} />
              </div>
            )}
          </div>
        </div>

        {actual ? (
          <div className="stack">
            <div className="card flat">
              <div className="row between">
                <div className="row" style={{ gap: 8 }}>
                  <Avatar nombre={quien} color={COLOR_PERSONA[persona]} />
                  <div>
                    <b>{actual.titulo}</b>
                    <div className="muted small">{actual.sala} · {actual.hora} · {quien}</div>
                  </div>
                </div>
                {actual.hecha ? <Pill tone="ok">Hecha {actual.hecha}</Pill> : <Pill tone="warn">Pendiente</Pill>}
              </div>
              <p className="small" style={{ margin: "10px 0" }}>{actual.detalle}</p>
              <div className="row">
                {!actual.hecha && <button type="button" className="btn green sm" onClick={() => setCamara(actual.id)}>Marcar hecha con foto</button>}
                {manual && <button type="button" className="btn ghost sm" onClick={() => onManual(manual.id)}>Abrir manual: {manual.titulo} ({manual.minutos} min)</button>}
              </div>
              {actual.foto && (
                <div className="row" style={{ marginTop: 10 }}>
                  <div className={`${s.thumb} ${s.foto}`}><span className={s.fotoSello}>{actual.hecha}</span></div>
                  <span className="small muted">Foto guardada en la tarea, en la historia de la sala y en el registro.</span>
                </div>
              )}
            </div>

            <div className="card flat">
              <div className="card-head" style={{ marginBottom: 8 }}>
                <h2 style={{ fontSize: 13 }}>Conversación de la tarea</h2>
                <IdeaTag>Comunicación interna por tarea</IdeaTag>
              </div>
              <div className={s.hilo}>
                {hilo.length === 0 && <span className="muted small">Sin mensajes. Lo que se hable de esta tarea queda acá, no en un grupo de WhatsApp.</span>}
                {hilo.map((c, i) => (
                  <div key={i} className={`${s.burbuja} ${c.quien === "Sistema" ? s.sist : ""}`}>
                    <div className="row between tiny muted"><b style={{ color: "var(--fg)" }}>{c.quien}</b><span className="mono">{c.hora}</span></div>
                    <div className="row nowrap" style={{ alignItems: "flex-start", marginTop: 2 }}>
                      {c.foto && <div className={`${s.thumb} ${s.foto}`} style={{ width: 56, height: 42 }} />}
                      <span>{c.texto}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="row nowrap" style={{ marginTop: 10 }}>
                <input type="text" placeholder={`Escribile a ${quien.split(" ")[0]} sobre esta tarea…`} value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === "Enter" && comentar()} />
                <button type="button" className="btn sm" onClick={comentar}>Enviar</button>
              </div>
            </div>

            <div className="card flat">
              <h2 style={{ fontSize: 13 }}>Avance del equipo hoy</h2>
              <div className="stack tight">
                {EQUIPO.map((p) => {
                  const suyas = tareas.filter((t) => t.persona === p.id);
                  const ok = suyas.filter((t) => t.hecha).length;
                  return (
                    <button key={p.id} type="button" className="row nowrap small" style={{ background: "none", border: 0, padding: 0, textAlign: "left" }} onClick={() => { setPersona(p.id); setSel(null); }}>
                      <Avatar nombre={p.nombre} color={COLOR_PERSONA[p.id]} size={22} />
                      <span style={{ width: 86, flex: "none" }}>{p.nombre}</span>
                      <span style={{ flex: 1 }}><Bar value={ok} max={suyas.length} color={ok === suyas.length ? "var(--verde)" : "var(--celeste)"} /></span>
                      <span className="mono muted tiny" style={{ width: 34, textAlign: "right" }}>{ok}/{suyas.length}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="empty">Sin tareas para hoy.</div>
        )}
      </div>
    </div>
  );
}
