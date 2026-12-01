"use client";

// ★ Tareas del día en el celular, vistas como la hoja de boxes: una fila por
// persona (como la torre de tiempos del muro de boxes) con la última tarea
// hecha, la que toca ahora y las que siguen, siempre con la hora en mono.
// Tocá una fila y abajo aparece el celular de esa persona: ve solo lo suyo,
// ordenado por sala, y lo marca hecho con una foto. Comentarios dentro de la tarea.

import { useState, type CSSProperties } from "react";
import s from "@/app/(panel)/equipo/equipo.module.css";
import { Bandera } from "@/components/carrera";
import { Icono } from "@/components/Icono";
import { PanelFoto } from "@/components/marca2/PanelFoto";
import { IdeaTag } from "@/components/ui";
import { COLOR_PERSONA, iniciales, nombrePersona } from "@/components/gestion/comun";
import { EQUIPO, enRango } from "@/lib/data";
import { MANUALES, type Comentario, type Tarea } from "@/lib/data/gestion";
import { horaAhora } from "@/lib/format";
import { FOTOS, type Foto } from "@/lib/fotos";
import { useStore } from "@/lib/store";

const ORDEN_SALAS = ["Sala 1", "Sala 2", "Sala 3", "Sala 4", "Bóveda", "Dispensa", "Oficina"];
/** Hora de la demo (la misma que marca el celular): sábado 28/11 a las 17:05. */
const AHORA = "17:05";

const minutos = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3, 5);
const duracion = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min` : `${m} min`);

/** La foto que sacaría el celular según dónde se hace la tarea. */
const fotoDe = (sala: string): Foto =>
  sala === "Sala 3" ? FOTOS.plantinManos : sala === "Sala 4" ? FOTOS.tricomas : sala.startsWith("Sala") ? FOTOS.salaLed : FOTOS.laboratorio;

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
    if (t.id === "t2" || t.id === "t20") return { ...t, titulo: t.id === "t2" ? `Medir EC en las ${warn} plantas con puntas quemadas` : `Diagnóstico de las ${warn} plantas marcadas` };
    if (t.id === "t3") return { ...t, detalle: humOk ? `A las 16:20 la sala llegó a 61%. Ahora está en ${s1.h}%: confirmar y cerrar.` : `La sala está en ${s1.h}% (objetivo ${s1.obj.h[0]} a ${s1.obj.h[1]}%). El deshumidificador ya está prendido.` };
    return t;
  };
  const todas = tareas.map(ajustar);
  const hechasTot = todas.filter((t) => t.hecha).length;

  const mias = todas
    .filter((t) => t.persona === persona)
    .sort((a, b) => ORDEN_SALAS.indexOf(a.sala) - ORDEN_SALAS.indexOf(b.sala) || a.hora.localeCompare(b.hora));
  const hechas = mias.filter((t) => t.hecha).length;
  const salasDe = [...new Set(mias.map((t) => t.sala))];
  const actual = mias.find((t) => t.id === sel) ?? mias.find((t) => !t.hecha) ?? mias[0];
  const hilo = actual ? comentarios[actual.id] ?? [] : [];
  const manual = actual?.manual ? MANUALES.find((m) => m.id === actual.manual) : undefined;
  const quien = nombrePersona(persona);
  const atrasadaActual = actual && !actual.hecha && actual.hora < AHORA;

  const elegir = (id: string) => {
    setPersona(id);
    setSel(null);
    setCamara(null);
  };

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
    <section className={`etq ${s.boxes}`} aria-labelledby="hoja-boxes">
      <div className={s.boxesHead}>
        <div>
          <span className="rotulo">Hoja de boxes · sáb 28/11 · {AHORA} · {hechasTot} de {todas.length} hechas</span>
          <h2 id="hoja-boxes">Tareas del día</h2>
        </div>
        <div className={s.boxesDer}>
          <IdeaTag>Tareas del día en el celular</IdeaTag>
        </div>
      </div>

      {/* ---------- La torre: una fila por persona ---------- */}
      <div className={s.torre}>
        <div className={s.torreCabeza} aria-hidden="true">
          <span>Piloto</span>
          <span>Última hecha</span>
          <span>Ahora</span>
          <span>Lo que sigue</span>
          <span>Hoy</span>
        </div>
        <ul className={s.pilotos}>
          {EQUIPO.map((p) => {
            const suyas = todas.filter((t) => t.persona === p.id).sort((a, b) => a.hora.localeCompare(b.hora));
            const ok = suyas.filter((t) => t.hecha);
            const ultima = [...ok].sort((a, b) => (b.hecha ?? "").localeCompare(a.hecha ?? ""))[0];
            const pend = suyas.filter((t) => !t.hecha);
            const ahora = pend[0];
            const sigue = pend.slice(1);
            const atrasada = ahora ? ahora.hora < AHORA : false;
            const dif = ahora ? Math.abs(minutos(AHORA) - minutos(ahora.hora)) : 0;
            const estado = ahora ? (atrasada ? `Atrasada ${duracion(dif)}` : dif === 0 ? "Ahora" : `En ${duracion(dif)}`) : "";
            const lleno = suyas.length > 0 && ok.length === suyas.length;
            const resumen = `${p.nombre}, ${p.puesto}: ${ok.length} de ${suyas.length} hechas. ${ahora ? `Ahora: ${ahora.hora}, ${ahora.titulo}, ${estado.toLowerCase()}.` : "Todo hecho."} Ver su celular.`;
            return (
              <li key={p.id}>
                <button type="button" className={`${s.piloto} ${persona === p.id ? s.pilotoOn : ""}`} onClick={() => elegir(p.id)} aria-pressed={persona === p.id} aria-label={resumen}>
                  <span className={s.colPiloto}>
                    <span className={s.chapa} style={{ "--c": COLOR_PERSONA[p.id] } as CSSProperties}>{iniciales(p.nombre)}</span>
                    <span>
                      <b>{p.nombre}</b>
                      <small>{p.puesto}</small>
                    </span>
                  </span>
                  <span className={`${s.dato} ${s.colUltima}`}>
                    <span className={s.celdaRot}>Última hecha</span>
                    {ultima ? (
                      <span className={s.linea}><span className={s.hora}>{ultima.hecha}</span><span className={`${s.que} muted`}>{ultima.titulo}</span></span>
                    ) : (
                      <span className={s.nada}>Todavía nada</span>
                    )}
                  </span>
                  <span className={`${s.dato} ${s.colAhora}`}>
                    <span className={s.celdaRot}>Ahora</span>
                    {ahora ? (
                      <span className={s.ahora}>
                        {atrasada ? <Bandera tipo="amarilla" size={18} /> : <span className={s.hueco} />}
                        <span className={s.dato}>
                          <span className={s.linea}><span className={s.hora}>{ahora.hora}</span><span className={s.que}>{ahora.titulo}</span></span>
                          <span className={`${s.estado} ${atrasada ? s.estadoWarn : ""}`}>{estado} · {ahora.sala}</span>
                        </span>
                      </span>
                    ) : (
                      <span className={s.ahora}>
                        <Bandera tipo="cuadros" size={18} />
                        <span className={`${s.estado} ${s.estadoOk}`}>Todo hecho por hoy</span>
                      </span>
                    )}
                  </span>
                  <span className={`${s.dato} ${s.colDespues}`}>
                    <span className={s.celdaRot}>Lo que sigue</span>
                    {sigue.length ? (
                      <span className={s.siguientes}>{sigue.map((t) => <span key={t.id} title={`${t.hora} · ${t.titulo} (${t.sala})`}>{t.hora}</span>)}</span>
                    ) : (
                      <span className={s.nada}>—</span>
                    )}
                  </span>
                  <span className={s.colHoy}>
                    <span className={s.hora}>{ok.length}<span>/{suyas.length}</span></span>
                    <span className={`${s.tubo} ${lleno ? s.tuboLleno : ""}`}><i style={{ width: `${Math.round((ok.length / (suyas.length || 1)) * 100)}%` }} /></span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className={s.leyenda} aria-hidden="true">
          <span><Bandera tipo="amarilla" size={13} />Atrasada contra la hora</span>
          <span><Bandera tipo="cuadros" size={13} />Todo hecho</span>
          <span>Tocá una fila para ver su celular</span>
        </div>
      </div>

      {/* ---------- La cabina: el celular de la persona elegida ---------- */}
      <div className={s.cabina}>
        <span className={`rotulo ${s.cabinaRot}`}>En el celular de {quien} · {hechas} de {mias.length} hechas</span>
        <div className={s.phone}>
          <div className={s.screen}>
            <div className={s.notch} />
            <div className={s.statusBar}><span>{AHORA}</span><span>Holistic · Equipo</span></div>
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
                    <button key={t.id} type="button" className={`${s.tarea} ${t.hecha ? s.hecha : ""} ${actual?.id === t.id ? s.sel : ""}`} onClick={() => setSel(t.id)} aria-pressed={actual?.id === t.id}>
                      <span className={s.circ} aria-hidden="true">{t.hecha && <Icono nombre="check" size={12} />}</span>
                      <span style={{ minWidth: 0 }}>
                        <span className={s.tit}>{t.titulo}</span>
                        <span className={s.tareaMeta}>
                          {t.hecha && <span>Hecha {t.hecha}</span>}
                          {t.manual && <span>· manual</span>}
                          {(comentarios[t.id]?.length ?? 0) > 0 && <span>· {comentarios[t.id].length} mensajes</span>}
                          {t.foto && <span className="ok-text">· foto</span>}
                        </span>
                      </span>
                      <span className={s.tareaHora}>{t.hora}</span>
                    </button>
                  ))}
                </div>
              ))}
              {mias.length === 0 && <div className="empty">Sin tareas para hoy.</div>}
            </div>
            {camara && (
              <div className={s.camara}>
                <div className={s.camaraTop}>
                  <span className="small">Foto de la tarea</span>
                  <button type="button" className="btn ghost sm" onClick={() => setCamara(null)}>Cancelar</button>
                </div>
                <PanelFoto foto={fotoDe(mias.find((t) => t.id === camara)?.sala ?? "")} linea="etiqueta" sizes="300px" enfoque="50% 45%" className={`${s.visor} ${flash ? s.flash : ""}`}>
                  <span className={s.fotoSello}>{mias.find((t) => t.id === camara)?.sala} · encuadrá la planta o el equipo</span>
                </PanelFoto>
                <button type="button" className={s.disparador} aria-label="Sacar foto" onClick={sacarFoto} />
              </div>
            )}
          </div>
        </div>

        {actual ? (
          <div className="stack" style={{ minWidth: 0 }}>
            {/* Parte de box: la tarea elegida, con sus datos en mono */}
            <div className={s.parte}>
              <div className={s.parteHead}>
                <div>
                  <span className="rotulo">Parte de box · {actual.sala}</span>
                  <h3 className={s.parteTitulo}>{actual.titulo}</h3>
                </div>
                {actual.hecha ? (
                  <span className={`${s.parteEstado} ok-text`}><Bandera tipo="cuadros" size={18} />Hecha {actual.hecha}</span>
                ) : atrasadaActual ? (
                  <span className={`${s.parteEstado} warn-text`}><Bandera tipo="amarilla" size={18} />Atrasada</span>
                ) : (
                  <span className={`${s.parteEstado} muted`}>Pendiente</span>
                )}
              </div>
              <dl className={s.parteDatos}>
                <div><dt>Hora</dt><dd>{actual.hora}</dd></div>
                <div><dt>Box</dt><dd>{actual.sala}</dd></div>
                <div><dt>Quién</dt><dd>{quien}</dd></div>
                {manual && <div><dt>Manual</dt><dd>{manual.minutos} min</dd></div>}
              </dl>
              <p className={s.parteTexto}>{actual.detalle}</p>
              <div className="row">
                {!actual.hecha && <button type="button" className="btn green sm" onClick={() => setCamara(actual.id)}>Marcar hecha con foto</button>}
                {manual && <button type="button" className="btn ghost sm" onClick={() => onManual(manual.id)}>Abrir manual: {manual.titulo} ({manual.minutos} min)</button>}
              </div>
              {actual.foto && (
                <div className={s.parteFoto}>
                  <PanelFoto foto={fotoDe(actual.sala)} linea="etiqueta" sizes="96px" className={s.thumb}>
                    <span className={s.fotoSello}>{actual.hecha}</span>
                  </PanelFoto>
                  <span>Foto guardada en la tarea, en la historia de la sala y en el registro.</span>
                </div>
              )}
            </div>

            <div className={s.charla}>
              <div className="card-head" style={{ marginBottom: 8 }}>
                <h2 style={{ fontSize: 13 }}>Conversación de la tarea</h2>
                <IdeaTag>Comunicación interna por tarea</IdeaTag>
              </div>
              <div className={s.hilo}>
                {hilo.length === 0 && <span className="muted small">Sin mensajes. Lo que se hable de esta tarea queda acá, no en un grupo de WhatsApp.</span>}
                {hilo.map((c, i) => (
                  <div key={i} className={`${s.burbuja} ${c.quien === "Sistema" ? s.sist : ""}`}>
                    <div className={s.burbujaHead}><b>{c.quien}</b><span>{c.hora}</span></div>
                    <div className="row nowrap" style={{ alignItems: "flex-start", marginTop: 2 }}>
                      {c.foto && <PanelFoto foto={fotoDe(actual.sala)} linea="etiqueta" sizes="60px" className={`${s.thumb} ${s.thumbChica}`} />}
                      <span>{c.texto}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="row nowrap" style={{ marginTop: 10 }}>
                <input type="text" aria-label="Mensaje dentro de la tarea" placeholder={`Escribile a ${quien.split(" ")[0]} sobre esta tarea…`} value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === "Enter" && comentar()} />
                <button type="button" className="btn sm" onClick={comentar}>Enviar</button>
              </div>
            </div>
          </div>
        ) : (
          <div className="empty">Sin tareas para hoy.</div>
        )}
      </div>
    </section>
  );
}
