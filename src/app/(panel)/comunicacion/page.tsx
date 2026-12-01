"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar, LuzDot, SocioSelect } from "@/components/club/piezas";
import { marcarEnviado, useClub } from "@/components/club/useClub";
import { Bar, IdeaTag, Kpi, PageHead, Pill } from "@/components/ui";
import { GEN, GENETICAS_DISPONIBLES, type GeneticaId, type Socio } from "@/lib/data";
import {
  BANDEJA_INICIAL, OPCIONES_ENCUESTA, PLANTILLAS_URGENCIA, TALLERES, TRANSCRIPCION_ROSA, cuotaAdeudada, primerNombre, responderAsistente,
  resultadosEncuesta, semaforo, type Canal, type Conversacion, type Mensaje, type RespuestaAsistente,
} from "@/lib/data/club";
import { HOY, dias, fechaCorta, fechaDiaMes, fmt, horaAhora, money } from "@/lib/format";
import { useStore } from "@/lib/store";
import css from "./comunicacion.module.css";

export default function ComunicacionPage() {
  const [bandeja, setBandeja] = useState<Conversacion[]>(BANDEJA_INICIAL);
  const derivar = (c: Conversacion) => setBandeja((b) => [c, ...b]);
  return (
    <>
      <PageHead fase="Club · comunicación" titulo="Comunicación" lead="Un asistente que responde solo con los datos reales del club, una bandeja para todos los canales y mensajes que llegan a quien les interesa." />
      <Asistente onDerivar={derivar} />
      <Bandeja bandeja={bandeja} setBandeja={setBandeja} />
      <div className="grid g2 mt">
        <LlegoTuGenetica />
        <Segmentadas />
      </div>
      <div className="grid g2 mt">
        <Encuestas />
        <Newsletter />
      </div>
      <div className="grid g2 mt">
        <Cartelera />
        <div className="stack">
          <MensajesVoz />
          <Urgencia />
        </div>
      </div>
    </>
  );
}

/* ---------------- Asistente de WhatsApp 24 h ---------------- */

const PREGUNTAS = ["¿Cuánto cupo me queda?", "¿Cuándo vence mi REPROCANN?", "¿Hay Blue Dream?", "Quiero un turno a las 18", "¿Debo la cuota?", "¿Cuánto tengo que tomar?", "Quiero hablar con una persona"];

interface Linea { de: "socio" | "asistente"; texto: string; hora: string; audio?: boolean; r?: RespuestaAsistente }

function Asistente({ onDerivar }: { onDerivar: (c: Conversacion) => void }) {
  const [n, setN] = useState(1023);
  return <AsistenteChat key={n} n={n} setN={setN} onDerivar={onDerivar} />;
}

function AsistenteChat({ n, setN, onDerivar }: { n: number; setN: (n: number) => void; onDerivar: (c: Conversacion) => void }) {
  const st = useStore();
  const s = st.socio(n) ?? st.socios[0];
  const [lineas, setLineas] = useState<Linea[]>(() => [
    { de: "asistente", texto: `¡Hola ${primerNombre(s.nombre)}! Soy el asistente del club, estoy las 24 h. Preguntame por tu cupo, tu REPROCANN, la cuota, qué hay en stock o pedime un turno.`, hora: "" },
    { de: "socio", texto: "¿Cuánto cupo me queda?", hora: "16:58" },
    { de: "asistente", texto: responderAsistente("¿Cuánto cupo me queda?", s, st.stock).texto, hora: "16:58", r: responderAsistente("¿Cuánto cupo me queda?", s, st.stock) },
  ]);
  const [texto, setTexto] = useState("");
  const [escribiendo, setEscribiendo] = useState(false);
  const [grabando, setGrabando] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lineas, escribiendo]);

  const preguntar = (q: string, audio = false) => {
    if (!q.trim() || escribiendo) return;
    const hora = horaAhora();
    setLineas((l) => [...l, { de: "socio", texto: q, hora, audio }]);
    setTexto("");
    setEscribiendo(true);
    setTimeout(() => {
      const r = responderAsistente(q, s, st.stock);
      setLineas((l) => [...l, { de: "asistente", texto: r.texto, hora: horaAhora(), r }]);
      setEscribiendo(false);
      if (r.derivar) {
        onDerivar({ id: `C-${Date.now()}`, canal: "WhatsApp", socio: s.n, tema: "derivada", estado: "Derivada", mensajes: [{ de: "socio", texto: q, hora }, { de: "asistente", texto: r.texto, hora: horaAhora() }] });
        st.toast(`El asistente derivó a ${s.nombre} a la bandeja del equipo`);
      }
      if (r.intencion === "Turno reservado") st.addAudit("Reserva por WhatsApp", `El asistente reservó un turno para ${s.nombre} (#${s.n})`);
    }, 700);
  };

  const audio = () => {
    if (grabando || escribiendo) return;
    setGrabando(true);
    setTimeout(() => {
      setGrabando(false);
      preguntar(s.cuidador ? "¿Puede ir mi hijo a retirar en mi lugar?" : "Hola, ¿cuánto me queda de cupo este mes?", true);
    }, 1400);
  };

  const respuestas = lineas.filter((l) => l.r);
  const solas = respuestas.filter((l) => !l.r?.derivar).length;
  const derivadas = respuestas.length - solas;

  return (
    <div className="card hl">
      <div className="card-head">
        <h2>Asistente de WhatsApp 24 h</h2>
        <IdeaTag>Asistente de WhatsApp 24 h</IdeaTag>
      </div>
      <div className={css.asist}>
        <div className={css.wa}>
          <div className={css.waHead}>
            <span className={css.waLogo}>H</span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <b>Holistic Club</b>
              <div className="tiny" style={{ opacity: 0.8 }}>{escribiendo ? "escribiendo…" : "en línea · responde al instante"}</div>
            </div>
            <SocioSelect value={s.n} onChange={setN} label="" soloDestacados style={{ width: 150 }} />
          </div>
          <div className={css.waBody} ref={scroller}>
            {lineas.map((l, i) => (
              <div key={i} className={`${css.burbuja} ${l.de === "socio" ? css.yo : css.bot}`}>
                {l.audio && <span className={css.audioTag}>Audio transcripto</span>}
                {l.texto}
                {l.hora && <span className={css.hora}>{l.hora}{l.de === "socio" ? " ✓✓" : ""}</span>}
              </div>
            ))}
            {escribiendo && <div className={`${css.burbuja} ${css.bot}`}><span className={css.dots}><i /><i /><i /></span></div>}
            {grabando && <div className={`${css.burbuja} ${css.yo}`}><span className={css.grabando}>● Grabando audio…</span></div>}
          </div>
          <div className={css.sugeridas}>
            {PREGUNTAS.map((p) => <button key={p} type="button" className="chip" onClick={() => preguntar(p)}>{p}</button>)}
          </div>
          <form className={css.waInput} onSubmit={(e) => { e.preventDefault(); preguntar(texto); }}>
            <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={`Escribí como ${s.nombre}…`} aria-label="Mensaje" />
            <button type="button" className={css.mic} onClick={audio} aria-label="Mandar audio" title="Mandar un audio"><IconoMic /></button>
            <button type="submit" className="btn green sm" disabled={!texto.trim()}>Enviar</button>
          </form>
        </div>

        <div className="stack">
          <div className="grid g3" style={{ gap: 8 }}>
            <Kpi lab="Respondidas solas" val={respuestas.length ? `${Math.round((solas / respuestas.length) * 100)}%` : "87%"} sub={respuestas.length ? `${solas} de ${respuestas.length}` : "promedio del mes"} tone="ok" />
            <Kpi lab="A una persona" val={derivadas} sub="en esta charla" />
            <Kpi lab="Respuesta" val="2 s" sub="día y noche" />
          </div>
          <div className="card flat">
            <h2>Qué datos usó</h2>
            {respuestas.length === 0 && <div className="empty small">Escribí o tocá una pregunta: acá vas a ver de dónde sale cada respuesta.</div>}
            <div className="stack tight">
              {respuestas.slice(-6).reverse().map((l, i) => (
                <div key={i} className={css.log}>
                  <Pill tone={l.r?.derivar ? "warn" : l.r?.intencion.startsWith("Salud") ? "violeta" : "ok"}>{l.r?.intencion}</Pill>
                  <span className="small muted">{l.r?.derivar ? "Pasó a la bandeja del equipo" : l.r?.datos ?? "Respuesta general"}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="note">Usa los datos del sistema en vivo: cupo, vencimiento, stock de cada lote, turnos y cuota. Lo complejo, los reclamos y lo médico pasan a una persona o al médico. Nunca da indicaciones de salud.</div>
          <div className="row small">
            <IdeaTag>Mensajes con voz</IdeaTag>
            <span className="muted">Tocá el micrófono para mandar un audio: el asistente lo transcribe y responde.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function IconoMic() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </svg>
  );
}

/* ---------------- Bandeja unificada ---------------- */

const CANAL_COLOR: Record<Canal, string> = { WhatsApp: "#258a4e", Instagram: "#c8447e", Mail: "#217fae" };

function sugerida(c: Conversacion, s: Socio, stock: Record<GeneticaId, number>, usuario: string): string {
  const nombre = primerNombre(s.nombre);
  const resto = Math.max(0, s.cupo - s.usado);
  const d = dias(s.vence);
  switch (c.tema) {
    case "reprocann":
      return `Hola ${nombre}, tu REPROCANN vence el ${fechaCorta(s.vence)} (en ${d} días). El paso a paso: 1) turno con un médico de la red, 2) el médico carga la indicación, 3) subís la constancia nueva con una foto. ¿Te saco turno con la Dra. Inés C. el lunes 30/11 a las 10:30?`;
    case "stock":
      return `¡Hola ${nombre}! Sí, hay ${stock.bluedream} g de Blue Dream del lote L-2611-BD, envasado el 24/11. Te quedan ${resto} g de cupo este mes. ¿Te reservo 5 g para hoy de 18 a 19?`;
    case "cuidador":
      return `Hola ${nombre}, sí: ${s.cuidador ?? "tu cuidador"} está autorizado y puede retirar dentro de tu cupo (te quedan ${resto} g). Que traiga su credencial en el celular. ¡Que te vaya muy bien en kinesio!`;
    case "cuota":
      return `Hola ${nombre}, gracias por escribir. Adeudás ${money(cuotaAdeudada(s))} (${s.cuota.toLowerCase()}, precio de ejemplo). Podés pagarlo en dos partes: te mando un link de MercadoPago hoy y otro el 10/12. Con el primer pago ya podés volver a retirar.`;
    case "cupo":
      return `Hola ${nombre}, tu cupo de noviembre está completo (${s.usado} de ${s.cupo} g). Se renueva el 1 de diciembre y ese día te aviso.`;
    default:
      return `Hola ${nombre}, soy ${usuario} del club. Ya vi tu mensaje y tu historial: lo resolvemos ahora. ¿Me contás un poco más?`;
  }
}

function Bandeja({ bandeja, setBandeja }: { bandeja: Conversacion[]; setBandeja: React.Dispatch<React.SetStateAction<Conversacion[]>> }) {
  const st = useStore();
  const [selId, setSelId] = useState(bandeja[0]?.id);
  const [filtro, setFiltro] = useState<Canal | "Todos">("Todos");
  const [borrador, setBorrador] = useState<Record<string, string>>({});
  const [transcripto, setTranscripto] = useState<Record<string, boolean>>({});
  const lista = bandeja.filter((c) => filtro === "Todos" || c.canal === filtro);
  const c = bandeja.find((x) => x.id === selId) ?? bandeja[0];
  const s = c ? st.socio(c.socio) : undefined;
  if (!c || !s) return null;
  const texto = borrador[c.id] ?? sugerida(c, s, st.stock, st.usuario);
  const sem = semaforo(s);
  const ultimos = st.retiros.filter((r) => r.socio === s.n && !r.anulado).slice(0, 3);

  const enviar = () => {
    const m: Mensaje = { de: "equipo", texto, hora: horaAhora() };
    setBandeja((b) => b.map((x) => (x.id === c.id ? { ...x, estado: "Respondida", mensajes: [...x.mensajes, m] } : x)));
    setBorrador((b) => ({ ...b, [c.id]: "" }));
    st.toast(`Respuesta enviada a ${s.nombre} por ${c.canal}`);
  };

  return (
    <div className="card mt">
      <div className="card-head">
        <h2>Bandeja unificada</h2>
        <div className="row">
          <IdeaTag>Bandeja unificada</IdeaTag>
          <IdeaTag>Respuestas sugeridas al equipo</IdeaTag>
        </div>
      </div>
      <div className={css.bandeja}>
        <div className={css.convs}>
          <div className="chips" style={{ marginBottom: 8 }}>
            {(["Todos", "WhatsApp", "Instagram", "Mail"] as const).map((f) => (
              <button key={f} type="button" className={`chip ${filtro === f ? "on" : ""}`} onClick={() => setFiltro(f)}>{f}</button>
            ))}
          </div>
          {lista.map((x) => {
            const so = st.socio(x.socio);
            const ult = x.mensajes[x.mensajes.length - 1];
            return (
              <button key={x.id} type="button" className={`${css.conv} ${x.id === c.id ? css.convOn : ""}`} onClick={() => setSelId(x.id)}>
                <Avatar nombre={so?.nombre ?? "?"} n={x.socio} size={32} />
                <span style={{ minWidth: 0, flex: 1, textAlign: "left" }}>
                  <span className="row between nowrap"><b className="small">{so?.nombre}</b><span className="tiny muted">{x.mensajes[0].hora}</span></span>
                  <span className={css.preview}>{ult.audio ? `▶ Mensaje de voz ${ult.audio}` : ult.texto}</span>
                  <span className="row nowrap" style={{ gap: 6, marginTop: 3 }}>
                    <span className={css.canal} style={{ color: CANAL_COLOR[x.canal], borderColor: CANAL_COLOR[x.canal] }}>{x.canal}</span>
                    <span className={`tiny ${x.estado === "Respondida" ? "ok-text" : x.estado === "Derivada" ? "warn-text" : "info-text"}`}>{x.estado}</span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className={css.hilo}>
          <div className="row between" style={{ marginBottom: 10 }}>
            <span className="row nowrap" style={{ gap: 8 }}>
              <b>{s.nombre}</b>
              <span className={css.canal} style={{ color: CANAL_COLOR[c.canal], borderColor: CANAL_COLOR[c.canal] }}>{c.canal}</span>
            </span>
            <span className="tiny muted">Hoy</span>
          </div>
          <div className={css.mensajes}>
            {c.mensajes.map((m, i) => (
              <div key={i} className={`${css.burbuja} ${m.de === "socio" ? css.bot : css.yo}`}>
                {m.de !== "socio" && <span className={css.audioTag}>{m.de === "asistente" ? "Asistente" : st.usuario}</span>}
                {m.audio ? (
                  <span className="stack tight">
                    <span className={css.audio}>
                      <span>▶</span><span className={css.onda} /><span className="mono tiny">{m.audio}</span>
                    </span>
                    {transcripto[c.id] ? <span className="small"><span className={css.audioTag}>Transcripción</span>«{TRANSCRIPCION_ROSA}»</span> : <button type="button" className="btn ghost sm" onClick={() => setTranscripto((t) => ({ ...t, [c.id]: true }))}>Transcribir audio</button>}
                  </span>
                ) : m.texto}
                <span className={css.hora}>{m.hora}</span>
              </div>
            ))}
          </div>
          <div className={css.sugerencia}>
            <div className="row between" style={{ marginBottom: 6 }}>
              <span className="small"><b>Respuesta sugerida</b> <span className="muted">con los datos de {primerNombre(s.nombre)}</span></span>
              {c.estado === "Respondida" && <Pill tone="ok">Respondida</Pill>}
            </div>
            <textarea value={texto} onChange={(e) => setBorrador((b) => ({ ...b, [c.id]: e.target.value }))} rows={4} aria-label="Respuesta" />
            <div className="row" style={{ marginTop: 8 }}>
              <button type="button" className="btn green sm" disabled={!texto.trim()} onClick={enviar}>Revisar y enviar</button>
              <button type="button" className="btn ghost sm" onClick={() => setBorrador((b) => ({ ...b, [c.id]: sugerida(c, s, st.stock, st.usuario) }))}>Volver a sugerir</button>
            </div>
          </div>
        </div>

        <aside className={css.lado}>
          <div className="row nowrap" style={{ gap: 10 }}>
            <Avatar nombre={s.nombre} n={s.n} size={40} />
            <div>
              <b>{s.nombre}</b>
              <div className="tiny muted">Socio #{s.n} · {s.nivel}</div>
            </div>
          </div>
          <div className="row nowrap small" style={{ gap: 8 }}><LuzDot luz={sem.luz} />{sem.resumen}</div>
          <div>
            <div className="row between tiny"><span className="muted">Cupo del mes</span><span>{s.usado}/{s.cupo} g</span></div>
            <Bar value={s.usado} max={s.cupo} color={s.usado >= s.cupo ? "var(--crit)" : undefined} />
          </div>
          <div className="sensor"><span className="tiny muted">REPROCANN</span><span className="small">{fechaCorta(s.vence)}</span></div>
          <div className="sensor"><span className="tiny muted">Cuota</span><span className={`small ${s.cuota === "Al día" ? "ok-text" : "warn-text"}`}>{s.cuota}</span></div>
          <div className="sensor"><span className="tiny muted">Objetivo</span><span className="small">{s.objetivo}</span></div>
          {s.cuidador && <div className="sensor"><span className="tiny muted">Cuidador</span><span className="small">{s.cuidador}</span></div>}
          <div>
            <div className="tiny muted" style={{ marginBottom: 4 }}>Últimos retiros</div>
            {ultimos.map((r) => <div key={r.id} className="row between tiny"><span><span className="swatch" style={{ background: GEN[r.gen].color }} />{GEN[r.gen].nombre}</span><span className="muted">{r.gramos} g · {fechaDiaMes(r.fecha)}</span></div>)}
          </div>
          <Link href={`/socios?n=${s.n}`} className="btn ghost sm">Abrir ficha</Link>
        </aside>
      </div>
    </div>
  );
}

/* ---------------- Llegó tu genética ---------------- */

function LlegoTuGenetica() {
  const st = useStore();
  const club = useClub();
  const [gen, setGen] = useState<GeneticaId>("bluedream");
  const lote = st.lotes.filter((l) => l.gen === gen && l.estado === "Disponible").sort((a, b) => (b.envasado ?? "").localeCompare(a.envasado ?? ""))[0];
  const dest = st.socios.filter((s) => s.fav.includes(gen) && s.cuota !== "Debe 2 meses" && s.usado < s.cupo);
  const clave = `llego-${gen}`;
  const enviado = club.enviados[clave];
  return (
    <div className="card">
      <div className="card-head">
        <h2>Llegó tu genética</h2>
        <IdeaTag>Aviso de «llegó tu genética»</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>Cuando se libera un lote, avisa solo a quienes la tienen entre sus favoritas y todavía tienen cupo.</p>
      <div className="chips" style={{ marginBottom: 10 }}>
        {GENETICAS_DISPONIBLES.map((g) => <button key={g.id} type="button" className={`chip ${gen === g.id ? "on" : ""}`} onClick={() => setGen(g.id)}><span className="swatch" style={{ background: g.color }} />{g.nombre}</button>)}
      </div>
      <div className={css.preview2}>
        <div className="tiny muted" style={{ marginBottom: 4 }}>Vista previa · WhatsApp</div>
        <div className={`${css.burbuja} ${css.bot}`} style={{ maxWidth: "100%" }}>
          ¡Llegó {GEN[gen].nombre}! 🌿 Lote {lote?.id ?? "nuevo"}{lote?.envasado ? `, envasado el ${fechaDiaMes(lote.envasado)}` : ""}{lote?.analisis ? `, THC ${lote.analisis.thc}%` : ""}. Hay {st.stock[gen]} g. Reservá desde la app antes de que se termine.
        </div>
      </div>
      <div className="row between" style={{ marginTop: 10 }}>
        <span className="small"><b>{dest.length}</b> destinatarios <span className="muted">({dest.slice(0, 3).map((s) => s.nombre).join(", ")}{dest.length > 3 ? "…" : ""})</span></span>
        <button type="button" className="btn green sm" disabled={!!enviado || !dest.length} onClick={() => { marcarEnviado(clave, horaAhora()); st.addAudit("Aviso de genética", `Llegó ${GEN[gen].nombre}: aviso a ${dest.length} socios`); st.toast(`Aviso enviado a ${dest.length} socios que prefieren ${GEN[gen].nombre}`); }}>{enviado ? `Enviado ${enviado}` : "Enviar aviso"}</button>
      </div>
    </div>
  );
}

/* ---------------- Novedades segmentadas ---------------- */

const SEGMENTOS: { id: string; label: string; f: (s: Socio) => boolean; texto: string }[] = [
  { id: "casa", label: "Cultivan en casa", f: (s) => s.cultivaEnCasa, texto: "Hola {nombre}, el sábado 5/12 hay taller de cultivo en casa con Línea Pro. Los socios tienen 10% en el growshop esa semana." },
  { id: "dolor", label: "Objetivo: dolor crónico", f: (s) => s.objetivo === "Dolor crónico", texto: "Hola {nombre}, el jueves charlamos con un médico de la red sobre dolor crónico y cannabis medicinal. ¿Te anotamos?" },
  { id: "dormir", label: "Objetivo: dormir mejor", f: (s) => s.objetivo === "Dormir mejor", texto: "Hola {nombre}, volvió Northern Lights con lote nuevo. Te dejamos una guía de hábitos para dormir mejor." },
  { id: "cuota", label: "Deben la cuota", f: (s) => s.cuota !== "Al día", texto: "Hola {nombre}, te recordamos la cuota pendiente. Podés pagarla en un toque con MercadoPago desde la app." },
  { id: "reprocann", label: "REPROCANN vence en 60 días", f: (s) => dias(s.vence) <= 60, texto: "Hola {nombre}, tu REPROCANN vence pronto. Te acompañamos con el paso a paso y turno con un médico de la red." },
  { id: "cosecha", label: "Nivel Cosecha", f: (s) => s.nivel === "Cosecha", texto: "Hola {nombre}, como socio Cosecha te invitamos a la cata de fin de año el 19/12." },
  { id: "todos", label: "Todos los socios", f: () => true, texto: "Hola {nombre}, novedades del club: lotes nuevos, votación abierta y talleres de diciembre." },
];

function Segmentadas() {
  const st = useStore();
  const [seg, setSeg] = useState(SEGMENTOS[0].id);
  const [textos, setTextos] = useState<Record<string, string>>({});
  const S = SEGMENTOS.find((x) => x.id === seg)!;
  const texto = textos[seg] ?? S.texto;
  const dest = st.socios.filter(S.f);
  return (
    <div className="card">
      <div className="card-head">
        <h2>Novedades segmentadas</h2>
        <IdeaTag>Novedades segmentadas</IdeaTag>
      </div>
      <div className="chips" style={{ marginBottom: 10 }}>
        {SEGMENTOS.map((x) => <button key={x.id} type="button" className={`chip ${seg === x.id ? "on" : ""}`} onClick={() => setSeg(x.id)}>{x.label} <span className="muted">{st.socios.filter(x.f).length}</span></button>)}
      </div>
      <textarea value={texto} onChange={(e) => setTextos((t) => ({ ...t, [seg]: e.target.value }))} rows={3} aria-label="Mensaje" />
      <div className="tiny muted" style={{ margin: "4px 0 10px" }}>{"{nombre}"} se reemplaza por el nombre de cada socio. Ejemplo: «{texto.replace("{nombre}", dest[0] ? primerNombre(dest[0].nombre) : "Lucía")}»</div>
      <div className="row between">
        <div className="row" style={{ gap: 4 }}>
          <span className={css.cuantos}>{dest.length}</span>
          <span className="small muted">destinatarios salen del padrón</span>
        </div>
        <button type="button" className="btn green sm" disabled={!dest.length} onClick={() => { st.addAudit("Novedad segmentada", `«${S.label}»: ${dest.length} socios`); st.toast(`Mensaje enviado a ${dest.length} socios (${S.label.toLowerCase()})`); }}>Enviar a {dest.length}</button>
      </div>
      <div className="chips" style={{ marginTop: 10 }}>
        {dest.slice(0, 8).map((s) => <span key={s.n} className="pill">{s.nombre}</span>)}
        {dest.length > 8 && <span className="pill">+{dest.length - 8}</span>}
      </div>
    </div>
  );
}

/* ---------------- Encuestas de un toque ---------------- */

function Encuestas() {
  const st = useStore();
  const base = resultadosEncuesta();
  const [extra, setExtra] = useState<Record<string, number>>({});
  const [respondida, setRespondida] = useState<string | null>(null);
  const hoy = st.retiros.filter((r) => r.fecha === HOY && !r.anulado);
  const ultimo = hoy[0];
  const so = ultimo ? st.socio(ultimo.socio) : undefined;
  const responder = (op: string) => {
    if (!ultimo || respondida) return;
    setExtra((x) => ({ ...x, [`${ultimo.gen}-${op}`]: (x[`${ultimo.gen}-${op}`] ?? 0) + 1 }));
    setRespondida(op);
    st.sumarPuntos(ultimo.socio, 5, `${so?.nombre} respondió la encuesta`);
  };
  return (
    <div className="card">
      <div className="card-head">
        <h2>Encuestas de un toque</h2>
        <IdeaTag>Encuestas de un toque</IdeaTag>
      </div>
      <div className={css.encuesta}>
        <div className={css.preview2}>
          <div className="tiny muted" style={{ marginBottom: 4 }}>Después del retiro de {so?.nombre ?? "un socio"} · {ultimo?.hora}</div>
          <div className={`${css.burbuja} ${css.bot}`} style={{ maxWidth: "100%" }}>
            Hola {so ? primerNombre(so.nombre) : ""}, ¿cómo te fue con la {ultimo ? GEN[ultimo.gen].nombre : "flor"} que llevaste hoy?
          </div>
          <div className={css.opciones}>
            {OPCIONES_ENCUESTA.map((o) => (
              <button key={o.id} type="button" className={respondida === o.id ? css.opOn : ""} disabled={!!respondida && respondida !== o.id} onClick={() => responder(o.id)}>
                <span style={{ fontSize: 18 }}>{o.emoji}</span>{o.label}
              </button>
            ))}
          </div>
          <div className="tiny muted" style={{ marginTop: 6 }}>{respondida ? "¡Gracias! Suma 5 puntos y mejora su perfil." : "Tocá una respuesta como si fueras el socio."}</div>
        </div>
        <div>
          <div className="small muted" style={{ marginBottom: 8 }}>Resultados por genética</div>
          <div className="stack tight">
            {GENETICAS_DISPONIBLES.map((g) => {
              const r = base[g.id];
              const v = OPCIONES_ENCUESTA.map((o) => (r[o.id] ?? 0) + (extra[`${g.id}-${o.id}`] ?? 0));
              const tot = v.reduce((a, b) => a + b, 0) || 1;
              const bien = Math.round(((v[0] + v[1]) / tot) * 100);
              return (
                <div key={g.id}>
                  <div className="row between tiny"><span>{g.nombre}</span><span className="muted">{bien}% bien o muy bien · {tot}</span></div>
                  <div className={css.stack100}>
                    {v.map((x, i) => <i key={i} style={{ width: `${(x / tot) * 100}%`, background: ["var(--verde)", "#3f9a66", "var(--warn)", "var(--crit)"][i] }} />)}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="legend" style={{ marginTop: 8 }}>
            {OPCIONES_ENCUESTA.map((o, i) => <span key={o.id}><i style={{ background: ["var(--verde)", "#3f9a66", "var(--warn)", "var(--crit)"][i] }} />{o.label}</span>)}
          </div>
          <div className="tiny muted" style={{ marginTop: 6 }}>Hoy se mandaron {hoy.length} encuestas, una por retiro.</div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Newsletter ---------------- */

function Newsletter() {
  const st = useStore();
  const [tono, setTono] = useState<"cercano" | "formal">("cercano");
  const mes = st.retiros.filter((r) => r.fecha.startsWith(HOY.slice(0, 7)) && !r.anulado);
  const gramos = mes.reduce((a, r) => a + r.gramos, 0);
  const sociosMes = new Set(mes.map((r) => r.socio)).size;
  const porGen = GENETICAS_DISPONIBLES.map((g) => ({ g, v: mes.filter((r) => r.gen === g.id).reduce((a, r) => a + r.gramos, 0) })).sort((a, b) => b.v - a.v);
  const nuevos = st.lotes.filter((l) => l.envasado && l.envasado.startsWith(HOY.slice(0, 7)) && l.estado === "Disponible");
  const altas = st.socios.filter((s) => s.alta.startsWith(HOY.slice(0, 7)) || s.n > 1500).length;
  const generar = () => {
    const saludo = tono === "cercano" ? "¡Hola, comunidad Holistic!" : "Estimados socios:";
    return [
      `${saludo} Este es el resumen de noviembre.`,
      ``,
      `• Entre ${sociosMes} socios se retiraron ${fmt(gramos)} g. La más elegida fue ${porGen[0].g.nombre}, seguida por ${porGen[1].g.nombre}.`,
      `• Lotes nuevos: ${nuevos.map((l) => `${GEN[l.gen].nombre} (${l.id})`).join(", ") || "sin lotes nuevos"}. Todos con análisis de laboratorio.`,
      `• Purple Punch, la ganadora de la votación, entra en febrero. Ya está abierta la nueva ronda: votá desde la app hasta el 15/12.`,
      `• Talleres de diciembre: ${TALLERES.map((t) => `${t.titulo} (${fechaDiaMes(t.fecha)})`).join("; ")}.`,
      altas ? `• Damos la bienvenida a ${altas} socio${altas === 1 ? "" : "s"} nuevo${altas === 1 ? "" : "s"}.` : `• La lista de espera avanza: se liberó un lugar este mes.`,
      ``,
      tono === "cercano" ? "Gracias por ser parte. ¡Nos vemos en la sede!" : "Saludos cordiales, la comisión directiva.",
    ].join("\n");
  };
  const [texto, setTexto] = useState<string | null>(null);
  const valor = texto ?? generar();
  return (
    <div className="card">
      <div className="card-head">
        <h2>Newsletter que se escribe sola</h2>
        <IdeaTag>Newsletter que se escribe sola</IdeaTag>
      </div>
      <div className="row between" style={{ marginBottom: 8 }}>
        <span className="small muted">Borrador armado con los datos de noviembre. La directiva solo revisa y aprueba.</span>
        <div className="chips">
          {(["cercano", "formal"] as const).map((t) => <button key={t} type="button" className={`chip ${tono === t ? "on" : ""}`} onClick={() => { setTono(t); setTexto(null); }}>Tono {t}</button>)}
        </div>
      </div>
      <textarea value={valor} onChange={(e) => setTexto(e.target.value)} rows={11} className={css.news} aria-label="Borrador del newsletter" />
      <div className="row" style={{ marginTop: 8 }}>
        <button type="button" className="btn green sm" onClick={() => { st.addAudit("Newsletter", `Newsletter de noviembre aprobado y enviado a ${st.socios.length} socios`); st.toast(`Newsletter aprobado: sale por mail y WhatsApp a ${st.socios.length} socios`); }}>Aprobar y enviar a {st.socios.length}</button>
        <button type="button" className="btn ghost sm" onClick={() => setTexto(null)}>Volver a generar</button>
      </div>
    </div>
  );
}

/* ---------------- Cartelera digital ---------------- */

function Cartelera() {
  const st = useStore();
  const [slide, setSlide] = useState(0);
  const [pausa, setPausa] = useState(false);
  useEffect(() => {
    if (pausa) return;
    const id = setInterval(() => setSlide((x) => (x + 1) % 3), 4500);
    return () => clearInterval(id);
  }, [pausa]);
  return (
    <div className="card">
      <div className="card-head">
        <h2>Cartelera digital en la sede</h2>
        <IdeaTag>Cartelera digital en la sede</IdeaTag>
      </div>
      <div className={`${css.tv} oscuro`} onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)}>
        <div className={css.tvTop}><span className={css.tvMarca}>HOLISTIC</span><span className="mono tiny">{HOY.split("-").reverse().join("/")} · se actualiza sola</span></div>
        {slide === 0 && (
          <div className={css.tvSlide}>
            <div className={css.tvTitulo}>Hoy en la sede</div>
            <div className={css.tvGrid}>
              {GENETICAS_DISPONIBLES.map((g) => (
                <div key={g.id} className={css.tvGen}>
                  <span style={{ color: g.color, fontWeight: 700 }}>{g.nombre}</span>
                  <span className="tiny muted">{g.tipo} · {g.terp}</span>
                  <Bar value={st.stock[g.id]} max={700} color={g.color} />
                  <span className="tiny">{st.stock[g.id] > 150 ? "Disponible" : st.stock[g.id] > 0 ? "Últimos gramos" : "Agotada"}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {slide === 1 && (
          <div className={css.tvSlide}>
            <div className={css.tvTitulo}>Próximos talleres</div>
            <div className="stack">
              {TALLERES.map((t) => (
                <div key={t.titulo} className="row between">
                  <span><b className={css.tvFecha}>{fechaDiaMes(t.fecha)}</b> {t.titulo}</span>
                  <span className="small muted">{t.cupos - t.anotados} lugares</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {slide === 2 && (
          <div className={css.tvSlide}>
            <div className={css.tvTitulo}>Avisos</div>
            <div className="stack">
              <div><b style={{ color: GEN.purple.color }}>Purple Punch</b> llega en febrero: ganó la votación de socios.</div>
              <div>Votación abierta para la próxima genética. Votá desde la app hasta el 15/12.</div>
              <div>Reservá tu turno desde la app y retirá en segundos con tu QR.</div>
            </div>
          </div>
        )}
        <div className={css.tvDots}>
          {[0, 1, 2].map((i) => <button key={i} type="button" className={slide === i ? css.dotOn : ""} onClick={() => setSlide(i)} aria-label={`Pantalla ${i + 1}`} />)}
        </div>
      </div>
      <div className="row between" style={{ marginTop: 10 }}>
        <span className="small muted">Toma el stock y los avisos del sistema. Pasá el mouse para pausar.</span>
        <a href="/vitrina" target="_blank" rel="noreferrer" className="btn ghost sm">Abrir la vitrina ↗</a>
      </div>
    </div>
  );
}

/* ---------------- Mensajes con voz ---------------- */

function MensajesVoz() {
  const st = useStore();
  const rosa = st.socio(1123);
  const [prog, setProg] = useState(0);
  const [fase, setFase] = useState<"listo" | "reproduciendo" | "transcripto">("listo");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);
  if (!rosa) return null;
  const r = responderAsistente(TRANSCRIPCION_ROSA, rosa, st.stock);
  const reproducir = () => {
    if (fase !== "listo") return;
    setFase("reproduciendo");
    let p = 0;
    timer.current = setInterval(() => {
      p += 8;
      setProg(Math.min(100, p));
      if (p >= 100 && timer.current) {
        clearInterval(timer.current);
        setFase("transcripto");
      }
    }, 120);
  };
  return (
    <div className="card">
      <div className="card-head">
        <h2>Mensajes con voz</h2>
        <IdeaTag>Mensajes con voz</IdeaTag>
      </div>
      <div className="small muted" style={{ marginTop: -4, marginBottom: 8 }}>{rosa.nombre}, {rosa.edad} años, prefiere mandar audios. El asistente los entiende y responde.</div>
      <div className={`${css.burbuja} ${css.bot}`} style={{ maxWidth: "100%" }}>
        <span className={css.audio}>
          <button type="button" className={css.play} onClick={reproducir} aria-label="Reproducir audio">{fase === "reproduciendo" ? "❚❚" : "▶"}</button>
          <span className={css.onda} style={{ ["--p" as string]: `${prog}%` }} />
          <span className="mono tiny">0:24</span>
        </span>
      </div>
      {fase === "transcripto" && (
        <div className="stack tight" style={{ marginTop: 8 }}>
          <div className="small"><span className={css.audioTag}>Transcripción</span> «{TRANSCRIPCION_ROSA}»</div>
          <div className={`${css.burbuja} ${css.yo}`} style={{ maxWidth: "100%" }}><span className={css.audioTag}>Asistente · también en audio</span>{r.texto}</div>
        </div>
      )}
      {fase === "listo" && <div className="tiny muted" style={{ marginTop: 6 }}>Tocá ▶ para escuchar y transcribir.</div>}
    </div>
  );
}

/* ---------------- Avisos de urgencia ---------------- */

function Urgencia() {
  const st = useStore();
  const [texto, setTexto] = useState(PLANTILLAS_URGENCIA[0]);
  const [entregados, setEntregados] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);
  const total = st.socios.length;
  const enviar = () => {
    if (entregados !== null && entregados < total) return;
    let k = 0;
    setEntregados(0);
    timer.current = setInterval(() => {
      k = Math.min(total, k + Math.ceil(total / 12));
      setEntregados(k);
      if (k >= total && timer.current) {
        clearInterval(timer.current);
        st.addAudit("Aviso de urgencia", `«${texto.slice(0, 60)}…» a ${total} socios`);
        st.toast(`Aviso de urgencia entregado a los ${total} socios`);
      }
    }, 180);
  };
  return (
    <div className="card">
      <div className="card-head">
        <h2>Avisos de urgencia</h2>
        <IdeaTag>Avisos de urgencia</IdeaTag>
      </div>
      <div className="chips" style={{ marginBottom: 8 }}>
        {PLANTILLAS_URGENCIA.map((p, i) => <button key={i} type="button" className={`chip ${texto === p ? "on" : ""}`} onClick={() => setTexto(p)}>{["Corte de luz", "Feriado", "Cambio de horario"][i]}</button>)}
      </div>
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} aria-label="Aviso" />
      <div className="row between" style={{ marginTop: 8 }}>
        <span className="small muted">WhatsApp + notificación en la app, a todos.</span>
        <button type="button" className="btn danger sm" onClick={enviar} disabled={entregados !== null && entregados < total}>Enviar a {total} socios</button>
      </div>
      {entregados !== null && (
        <div style={{ marginTop: 10 }}>
          <div className="row between tiny"><span>{entregados < total ? "Enviando…" : "Entregado"}</span><span className="mono">{entregados}/{total}</span></div>
          <Bar value={entregados} max={total} color={entregados < total ? "var(--warn)" : "var(--verde)"} />
        </div>
      )}
    </div>
  );
}
