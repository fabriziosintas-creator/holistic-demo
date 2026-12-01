"use client";

// Asistente de la directiva = radio de boxes. Cada pregunta sale del rol elegido
// en "Ver como" hacia el box, y el box contesta con los datos vivos del club.
// Cada parte de radio lleva su rótulo ("BOX → PRESIDENCIA"), número y hora;
// mientras el box piensa, la onda de la radio se mueve.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SUGERENCIAS, responder, type Respuesta } from "@/components/operacion/asistenteMotor";
import { IdeaTag, PageHead } from "@/components/ui";
import { ROLES, type Rol } from "@/lib/data";
import { horaAhora, seeded } from "@/lib/format";
import { useStore } from "@/lib/store";
import s from "./asistente.module.css";

interface Mensaje {
  id: number;
  de: "me" | "ai";
  texto: string;
  hora: string;
  /** Rol de quien preguntaba en ese momento: si después cambiás "Ver como", el parte queda como fue. */
  rol: Rol;
  resp?: Respuesta;
}

const TONO: Record<string, string> = { ok: "var(--ok)", warn: "var(--warn)", crit: "var(--crit)" };
const EJEMPLO = "¿Cómo están las salas?";
/** El saludo, la pregunta de ejemplo y su respuesta son los partes 1 a 3. */
const FIJOS = 3;

const nombreRol = (r: Rol) => ROLES.find((x) => x.id === r)?.nombre ?? r;
const nro = (n: number) => `#${String(n).padStart(2, "0")}`;

/* ---------- La onda de la radio ---------- */
const ONDA_ALTO = 20;
const ONDA_PASO = 5;

/** Barras de audio inclinadas a 15°. Quietas son la huella del mensaje (alturas con semilla,
 *  iguales en servidor y cliente); vivas, el box está hablando. */
function Onda({ semilla, barras, viva = false, className }: { semilla: number; barras: number; viva?: boolean; className?: string }) {
  const r = seeded(semilla);
  const alturas = Array.from({ length: barras }, () => Math.round((0.2 + r() * 0.8) * ONDA_ALTO * 10) / 10);
  return (
    <svg className={`${s.onda} ${viva ? s.ondaViva : ""} ${className ?? ""}`} viewBox={`0 0 ${barras * ONDA_PASO} ${ONDA_ALTO}`} preserveAspectRatio="none" aria-hidden="true">
      {alturas.map((h, i) => (
        <rect
          key={i}
          x={i * ONDA_PASO + 1.4}
          y={Math.round(((ONDA_ALTO - h) / 2) * 10) / 10}
          width="2.2"
          height={h}
          rx=".6"
          style={viva ? { animationDelay: `${-(((i * 7) % 11) * 7) / 100}s` } : undefined}
        />
      ))}
    </svg>
  );
}

/* ---------- Un parte de radio ---------- */
function Parte({ m, numero, meta, preguntar, deshabilitado }: { m: Mensaje; numero: number; meta: string; preguntar: (q: string) => void; deshabilitado: boolean }) {
  const rol = nombreRol(m.rol);
  const box = m.de === "ai";
  return (
    <article className={`${s.parte} ${box ? s.parteBox : s.parteYo}`}>
      <header className={s.parteHead}>
        <span className={`rotulo ${s.de}`}>{box ? `Box → ${rol}` : `${rol} → Box`}</span>
        {box && <Onda semilla={numero * 37 + 11} barras={14} className={s.ondaParte} />}
        <span className={`rotulo ${s.nro}`}>{nro(numero)}{meta ? ` · ${meta}` : ""}</span>
      </header>
      <p className={s.texto}>{m.texto}</p>
      {m.resp?.filas && m.resp.filas.length > 0 && (
        <div className={s.filas}>
          {m.resp.filas.map((f, i) => (
            <div key={i} className={s.fila}>
              <span>{f.color && <span className="swatch" style={{ background: f.color }} />}{f.label}</span>
              <span style={f.tono ? { color: TONO[f.tono] } : undefined}>{f.valor}</span>
            </div>
          ))}
        </div>
      )}
      {m.resp?.sugerencias && m.resp.sugerencias.length > 0 && (
        <div className={s.teclas}>
          {m.resp.sugerencias.map((q) => (
            <button key={q} type="button" className={s.tecla} onClick={() => preguntar(q)} disabled={deshabilitado}>
              <span className={s.teclaN} aria-hidden="true">{String(SUGERENCIAS.indexOf(q) + 1).padStart(2, "0")}</span>
              <span className={s.teclaTxt}>{q}</span>
            </button>
          ))}
        </div>
      )}
      {m.resp?.link && (
        <div className={s.accion}>
          <Link href={m.resp.link.href} className="btn ghost sm">{m.resp.link.label} →</Link>
        </div>
      )}
    </article>
  );
}

export default function Asistente() {
  const store = useStore();
  const nombre = store.usuario.split(" ")[0];
  const rolActual = store.rol;
  const rolInfo = ROLES.find((r) => r.id === rolActual);
  const [msgs, setMsgs] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  const storeRef = useRef(store);
  useEffect(() => {
    storeRef.current = store;
  });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Baja al último parte
  useEffect(() => {
    const c = caja.current;
    if (c && (msgs.length > 0 || pensando)) c.scrollTo({ top: c.scrollHeight, behavior: "smooth" });
  }, [msgs.length, pensando]);

  const preguntar = (q: string) => {
    const t = q.trim();
    if (!t || pensando) return;
    const id = ++seq.current;
    const pregunta: Mensaje = { id, de: "me", texto: t, hora: horaAhora(), rol: store.rol };
    setMsgs((m) => [...m, pregunta]);
    setTexto("");
    setPensando(true);
    timers.current.push(
      setTimeout(() => {
        const st = storeRef.current;
        const r = responder(t, st);
        const respuesta: Mensaje = { id: ++seq.current, de: "ai", texto: r.texto, hora: horaAhora(), rol: pregunta.rol, resp: r };
        setMsgs((m) => [...m, respuesta]);
        setPensando(false);
      }, 650),
    );
  };

  // Ejemplo inicial: se recalcula con los datos vivos (los sensores cambian cada pocos segundos)
  const ejemplo = responder(EJEMPLO, store);
  const ultimaPregunta = [...msgs].reverse().find((m) => m.de === "me");
  const ultimaRespuesta = [...msgs].reverse().find((m) => m.de === "ai");
  const total = FIJOS + msgs.length;

  return (
    <>
      <PageHead fase="General · Datos e IA" titulo="Asistente de la directiva" lead="Preguntá como le preguntarías a alguien del club. Responde al instante con los datos del sistema, sin abrir planillas." />

      <div className={s.pagina}>
        <section className={`etq ${s.radio}`} aria-labelledby="radio-titulo">
          <div className={s.radioHead}>
            <div>
              <span className="rotulo">Radio de boxes · canal de la directiva</span>
              <h2 id="radio-titulo">Chat con el box</h2>
            </div>
            <IdeaTag>Asistente de la directiva</IdeaTag>
          </div>

          {/* El display del enlace: con quién hablás, la onda y el estado del canal */}
          <div className={s.display}>
            <span className={s.enlace}>
              <span className={s.displayLab}>Enlace</span>
              <b>Box → {rolInfo?.nombre ?? rolActual}</b>
              <small>{rolInfo?.descripcion}</small>
            </span>
            <Onda semilla={7} barras={44} viva={pensando} className={s.ondaDisplay} />
            <span className={s.estado} role="status">
              <span className={s.displayLab}>Canal</span>
              <b>{pensando ? "Transmitiendo" : "En escucha"}</b>
              <small className={s.displayLab}>{total} partes</small>
            </span>
          </div>

          <div ref={caja} className={s.transcripcion} aria-live="polite">
            <Parte
              m={{ id: -3, de: "ai", rol: rolActual, hora: "", texto: `Hola, ${nombre}. Soy el asistente del club. Puedo decirte quiénes deben la cuota, qué genética va a faltar, cómo están las salas y mucho más. Tocá una pregunta o escribí la tuya.` }}
              numero={1}
              meta="canal abierto"
              preguntar={preguntar}
              deshabilitado={pensando}
            />
            <Parte m={{ id: -2, de: "me", rol: rolActual, hora: "", texto: EJEMPLO }} numero={2} meta="pregunta de ejemplo" preguntar={preguntar} deshabilitado={pensando} />
            <Parte m={{ id: -1, de: "ai", rol: rolActual, hora: "", texto: ejemplo.texto, resp: ejemplo }} numero={3} meta="datos en vivo" preguntar={preguntar} deshabilitado={pensando} />
            {msgs.map((m, i) => (
              <Parte
                key={m.id}
                m={m}
                numero={FIJOS + i + 1}
                meta={m.de === "ai" ? `${m.hora} · datos en vivo` : m.hora}
                preguntar={preguntar}
                deshabilitado={pensando}
              />
            ))}
            {pensando && (
              <article className={`${s.parte} ${s.parteBox}`} aria-label="El box está preparando la respuesta">
                <header className={s.parteHead}>
                  <span className={`rotulo ${s.de}`}>Box → {rolInfo?.nombre ?? rolActual}</span>
                  <span className={`rotulo ${s.nro}`}>{nro(total + 1)} · procesando</span>
                </header>
                <div className={s.pensando}>
                  <Onda semilla={total * 13 + 5} barras={26} viva className={s.ondaPensando} />
                  <span>Buscando en los datos del club</span>
                </div>
              </article>
            )}
          </div>

          <div className={s.botonera}>
            <span className="rotulo">Botonera · preguntas rápidas</span>
            <div className={s.teclas}>
              {SUGERENCIAS.map((q, i) => (
                <button key={q} type="button" className={s.tecla} onClick={() => preguntar(q)} disabled={pensando}>
                  <span className={s.teclaN} aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <span className={s.teclaTxt}>{q}</span>
                </button>
              ))}
            </div>
          </div>

          <form
            className={s.ptt}
            onSubmit={(e) => {
              e.preventDefault();
              preguntar(texto);
            }}
          >
            <div className={s.pttCampo}>
              <label htmlFor="pregunta-box" className="rotulo">Tu mensaje al box</label>
              <input id="pregunta-box" type="text" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribí tu pregunta, por ejemplo: ¿cuánto stock queda de Blue Dream?" />
            </div>
            <button type="submit" className="btn green" disabled={!texto.trim() || pensando}>Preguntar</button>
          </form>
        </section>

        <div className={s.lado}>
          <div className="card">
            <div className="card-head">
              <h2>También por WhatsApp</h2>
            </div>
            <div className={s.wa}>
              <div className={s.waHead}>
                <span className={s.waAvatar} aria-hidden="true">H</span>
                <div>
                  <div className="small"><b>Asistente Holistic</b></div>
                  <div className="tiny muted">solo para la comisión directiva</div>
                </div>
              </div>
              <div className={`${s.waMsg} ${s.waYo}`}>{ultimaPregunta?.texto ?? EJEMPLO}</div>
              <div className={`${s.waMsg} ${s.waBox}`}>
                {(ultimaRespuesta?.resp ?? ejemplo).texto}
                {(ultimaRespuesta?.resp ?? ejemplo).filas?.slice(0, 4).map((f) => `\n• ${f.label}: ${f.valor}`).join("")}
              </div>
            </div>
          </div>

          <div className="card flat">
            <h2>Cómo responde</h2>
            <p className="small muted">
              En esta demo las respuestas salen de los datos vivos del prototipo: si registrás un retiro o cobrás una cuota, la próxima respuesta ya lo tiene en cuenta.
            </p>
            <p className="small muted">
              En el sistema real responde <b style={{ color: "var(--fg)" }}>Claude</b> con los datos en vivo del club, entiende preguntas con cualquier redacción y también funciona por WhatsApp. Solo ve lo que el rol de quien pregunta puede ver.
            </p>
            <div className={`small ${s.reglas}`}>
              <span className="pill">Socios</span>
              <span className="pill">Cuotas</span>
              <span className="pill">Stock y lotes</span>
              <span className="pill">Salas</span>
              <span className="pill">Retiros</span>
              <span className="pill">Costos</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
