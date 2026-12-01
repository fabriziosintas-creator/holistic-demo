"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { horaAhora } from "@/lib/format";
import { useStore } from "@/lib/store";
import { IdeaTag, PageHead } from "@/components/ui";
import { SUGERENCIAS, responder, type Respuesta } from "@/components/operacion/asistenteMotor";
import s from "@/components/operacion/operacion.module.css";

interface Mensaje {
  id: number;
  de: "me" | "ai";
  texto: string;
  hora: string;
  resp?: Respuesta;
}

const TONO: Record<string, string> = { ok: "var(--ok)", warn: "var(--warn)", crit: "var(--crit)" };
const EJEMPLO = "¿Cómo están las salas?";

function Burbuja({ m, preguntar }: { m: Mensaje; preguntar: (q: string) => void }) {
  return (
    <div className={`msg ${m.de}`}>
      {m.texto}
      {m.resp?.filas && m.resp.filas.length > 0 && (
        <div className={s.chatRows}>
          {m.resp.filas.map((f, i) => (
            <div key={i} className={s.chatRow}>
              <span>{f.color && <span className="swatch" style={{ background: f.color }} />}{f.label}</span>
              <span style={f.tono ? { color: TONO[f.tono] } : undefined}>{f.valor}</span>
            </div>
          ))}
        </div>
      )}
      {m.resp?.sugerencias && m.resp.sugerencias.length > 0 && (
        <div className="chips" style={{ marginTop: 8 }}>
          {m.resp.sugerencias.map((q) => (
            <button key={q} type="button" className="chip" onClick={() => preguntar(q)}>{q}</button>
          ))}
        </div>
      )}
      {m.resp?.link && (
        <div style={{ marginTop: 8 }}>
          <Link href={m.resp.link.href} className="btn ghost sm">{m.resp.link.label} →</Link>
        </div>
      )}
      <span className="meta">{m.de === "ai" ? `Asistente${m.hora ? ` · ${m.hora}` : ""} · datos en vivo` : m.hora}</span>
    </div>
  );
}

export default function Asistente() {
  const store = useStore();
  const nombre = store.usuario.split(" ")[0];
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

  // Baja al último mensaje
  useEffect(() => {
    const c = caja.current;
    if (c && (msgs.length > 0 || pensando)) c.scrollTo({ top: c.scrollHeight, behavior: "smooth" });
  }, [msgs.length, pensando]);

  const preguntar = (q: string) => {
    const t = q.trim();
    if (!t || pensando) return;
    const hora = horaAhora();
    setMsgs((m) => [...m, { id: ++seq.current, de: "me", texto: t, hora }]);
    setTexto("");
    setPensando(true);
    timers.current.push(
      setTimeout(() => {
        const r = responder(t, storeRef.current);
        setMsgs((m) => [...m, { id: ++seq.current, de: "ai", texto: r.texto, hora: horaAhora(), resp: r }]);
        setPensando(false);
      }, 650),
    );
  };

  // Ejemplo inicial: se recalcula con los datos vivos (los sensores cambian cada pocos segundos)
  const ejemplo = responder(EJEMPLO, store);
  const ultimaPregunta = [...msgs].reverse().find((m) => m.de === "me");
  const ultimaRespuesta = [...msgs].reverse().find((m) => m.de === "ai");

  return (
    <>
      <PageHead fase="General · Datos e IA" titulo="Asistente de la directiva" lead="Preguntá como le preguntarías a alguien del club. Responde al instante con los datos del sistema, sin abrir planillas." />

      <div className="grid g3">
        <div className="card span2">
          <div className="card-head">
            <h2>Chat</h2>
            <IdeaTag>Asistente de la directiva</IdeaTag>
          </div>

          <div ref={caja} className={`chat ${s.chatBox}`} aria-live="polite">
            <div className="msg ai">
              Hola, {nombre}. Soy el asistente del club. Puedo decirte quiénes deben la cuota, qué genética va a faltar, cómo están las salas y mucho más. Tocá una pregunta o escribí la tuya.
            </div>
            <div className="msg me">{EJEMPLO}<span className="meta">pregunta de ejemplo</span></div>
            <Burbuja m={{ id: 0, de: "ai", texto: ejemplo.texto, hora: "", resp: ejemplo }} preguntar={preguntar} />
            {msgs.map((m) => (
              <Burbuja key={m.id} m={m} preguntar={preguntar} />
            ))}
            {pensando && (
              <div className="msg ai" aria-label="Escribiendo">
                <span className={s.typing}><i /><i /><i /></span>
              </div>
            )}
          </div>

          <div className="chips" style={{ marginTop: 12 }}>
            {SUGERENCIAS.map((q) => (
              <button key={q} type="button" className="chip" onClick={() => preguntar(q)} disabled={pensando}>{q}</button>
            ))}
          </div>

          <form
            className={s.chatForm}
            onSubmit={(e) => {
              e.preventDefault();
              preguntar(texto);
            }}
          >
            <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribí tu pregunta, por ejemplo: ¿cuánto stock queda de Blue Dream?" aria-label="Pregunta" />
            <button type="submit" className="btn green" disabled={!texto.trim() || pensando}>Preguntar</button>
          </form>
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-head">
              <h2>También por WhatsApp</h2>
            </div>
            <div className={s.wa}>
              <div className={s.waHead}>
                <span className={s.waAvatar}>H</span>
                <div>
                  <div className="small"><b>Asistente Holistic</b></div>
                  <div className="tiny muted">solo para la comisión directiva</div>
                </div>
              </div>
              <div className={`${s.waMsg} ${s.me}`}>{ultimaPregunta?.texto ?? EJEMPLO}</div>
              <div className={`${s.waMsg} ${s.ai}`}>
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
            <div className="row small" style={{ gap: 6 }}>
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
