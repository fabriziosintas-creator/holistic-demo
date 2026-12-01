"use client";

// Biblioteca de genéticas, preguntas frecuentes que aprenden y foro moderado.

import { useState } from "react";
import s from "@/app/(panel)/academia/academia.module.css";
import { GenDot, Pill, Radar } from "@/components/ui";
import { AsiFunciona, Bloque } from "@/components/gestion/comun";
import { GENETICAS, GEN, TERPENOS, type GeneticaId } from "@/lib/data";
import { FAQS_DETECTADAS, FAQS_INICIALES, FORO_INICIAL, HISTORIAS, OPINIONES, type Faq, type PostForo } from "@/lib/data/gestion";
import { fmt } from "@/lib/format";
import { useStore } from "@/lib/store";

const estrellas = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

export function Biblioteca() {
  const { socios, stock } = useStore();
  const [gen, setGen] = useState<GeneticaId>("northern");
  const g = GEN[gen];
  const h = HISTORIAS[gen];
  const ops = OPINIONES[gen];
  const prom = ops.reduce((a, o) => a + o.estrellas, 0) / ops.length;
  const fans = socios.filter((x) => x.fav.includes(gen)).length;
  const maxT = Math.max(...GENETICAS.flatMap((x) => TERPENOS.map((t) => x.terpenos[t])));

  return (
    <Bloque titulo="Biblioteca de genéticas" idea="Biblioteca de genéticas">
      <div className="chips" style={{ marginBottom: 14 }}>
        {GENETICAS.map((x) => (
          <button key={x.id} type="button" className={`chip ${gen === x.id ? "on" : ""}`} onClick={() => setGen(x.id)} style={gen === x.id ? { borderColor: x.color, color: "var(--fg)", background: "var(--panel-2)", fontWeight: 650 } : undefined}>
            <GenDot gen={x.id} />{x.nombre}
          </button>
        ))}
      </div>
      <div className="grid g2">
        <div className="stack">
          <div>
            <div className="row" style={{ gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 24, fontFamily: "var(--f-display)", fontWeight: 900, fontStyle: "italic", textTransform: "uppercase", color: `color-mix(in srgb, ${g.color} 80%, var(--fg))` }}>{g.nombre}</h3>
              <Pill>{g.tipo}</Pill>
              {g.disponible ? <Pill tone="ok">{fmt(stock[gen])} g en la dispensa</Pill> : <Pill tone="violeta">Próxima</Pill>}
            </div>
            <div className="muted small">{h.origen} · familia {g.familia.toLowerCase()} · {g.terp.toLowerCase()}</div>
          </div>
          <p className="small" style={{ margin: 0 }}>{h.historia}</p>
          <div className="grid g4" style={{ gap: 8 }}>
            {[
              ["THC", `${g.thc}%`],
              ["CBD", `${fmt(g.cbd, 1)}%`],
              ["Ciclo", `${g.semanasVege + g.semanasFlora} sem`],
              ["Rinde", `${g.gPorPlanta} g/planta`],
            ].map(([k, v]) => (
              <div key={k} className="card flat" style={{ padding: 8 }}>
                <div className="tiny muted">{k}</div>
                <b className="mono small">{v}</b>
              </div>
            ))}
          </div>
          <div className="small"><span className="muted">Lo que cuentan los socios:</span> {g.efectos.join(", ").toLowerCase()}. <span className="muted">{fans} socios la tienen entre sus favoritas.</span></div>
          <div className="stack tight">
            <div className="row between small"><b>Opiniones de socios</b><span className={s.estrellas}>{estrellas(Math.round(prom))} <span className="muted">{fmt(prom, 1)}</span></span></div>
            {ops.map((o) => (
              <div key={o.socio} className="card flat" style={{ padding: 10 }}>
                <div className="row between tiny"><b>{socios.find((x) => x.n === o.socio)?.nombre ?? `Socio #${o.socio}`}</b><span className={s.estrellas}>{estrellas(o.estrellas)}</span></div>
                <div className="small">&quot;{o.texto}&quot;</div>
              </div>
            ))}
            {g.proxima && <span className="small" style={{ color: "var(--violeta)" }}>{g.proxima}</span>}
          </div>
        </div>
        <div style={{ display: "grid", placeItems: "center", alignContent: "start", gap: 6 }}>
          <Radar axes={TERPENOS.map((t) => ({ label: t, value: g.terpenos[t], max: maxT }))} color={g.color} size={280} />
          <span className="tiny muted">Perfil de terpenos (% del peso seco). Las fotos de cada cosecha se suman desde el pasaporte del lote.</span>
        </div>
      </div>
      <p className="note" style={{ marginTop: 12, marginBottom: 0 }}>Las opiniones son experiencias personales registradas por los socios, no consejo médico.</p>
    </Bloque>
  );
}

export function FaqQueAprenden() {
  const { toast, addAudit } = useStore();
  const [faqs, setFaqs] = useState<Faq[]>(FAQS_INICIALES);
  const [detectadas, setDetectadas] = useState(FAQS_DETECTADAS);
  const [abierta, setAbierta] = useState<string | null>("f1");
  const [q, setQ] = useState("");

  const convertir = (d: (typeof FAQS_DETECTADAS)[number]) => {
    setFaqs((l) => [{ id: d.id, pregunta: d.pregunta, respuesta: d.respuesta, veces: d.veces, tema: "Nueva" }, ...l]);
    setDetectadas((l) => l.filter((x) => x.id !== d.id));
    setAbierta(d.id);
    addAudit("Artículo nuevo", `Pregunta frecuente convertida en artículo: ${d.pregunta}`);
    toast("Artículo publicado. El asistente de WhatsApp ya lo usa para responder.");
  };

  const filtradas = faqs.filter((f) => !q.trim() || `${f.pregunta} ${f.respuesta}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <Bloque titulo="Preguntas frecuentes que aprenden" idea="Preguntas frecuentes que aprenden">
      <input type="search" placeholder="Buscar una duda…" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 10 }} />
      <div className="stack tight">
        {filtradas.map((f) => (
          <div key={f.id} className="card flat" style={{ padding: 0 }}>
            <button type="button" className="row between" style={{ width: "100%", background: "none", border: 0, padding: "10px 12px", textAlign: "left" }} onClick={() => setAbierta(abierta === f.id ? null : f.id)}>
              <b className="small" style={{ flex: 1 }}>{f.pregunta}</b>
              <span className="tiny muted">{f.veces} veces</span>
              {f.tema === "Nueva" && <Pill tone="ok">Nueva</Pill>}
            </button>
            {abierta === f.id && <p className="small muted" style={{ margin: 0, padding: "0 12px 10px" }}>{f.respuesta}</p>}
          </div>
        ))}
      </div>
      {detectadas.length > 0 && (
        <>
          <div className="divider" />
          <b className="small">Detectadas esta semana en WhatsApp</b>
          <div className="stack tight" style={{ marginTop: 6 }}>
            {detectadas.map((d) => (
              <div key={d.id} className="row between small">
                <span style={{ flex: "1 1 180px" }}>{d.pregunta} <span className="muted tiny">· {d.veces} veces</span></span>
                <button type="button" className="btn ghost sm" onClick={() => convertir(d)}>Convertir en artículo</button>
              </div>
            ))}
          </div>
        </>
      )}
    </Bloque>
  );
}

const PROHIBIDAS = /vend|venta|precio|cobro|compro|permuto/i;

export function ForoModerado() {
  const { socios, toast, addAudit } = useStore();
  const destacados = socios.filter((x) => x.destacado);
  const [posts, setPosts] = useState<PostForo[]>(FORO_INICIAL);
  const [cola, setCola] = useState<(PostForo & { motivo: string })[]>([
    { id: "q1", autor: 1117, titulo: "Vendo esquejes de Amnesia", texto: "Tengo 5 esquejes, el que quiera me escribe.", tema: "Cultivo en casa", respuestas: [], motivo: "Menciona venta: el club no vende" },
  ]);
  const [autor, setAutor] = useState(1090);
  const [texto, setTexto] = useState("");

  const publicar = () => {
    const t = texto.trim();
    if (t.length < 6) {
      toast("Escribí un poco más");
      return;
    }
    const p = { id: `q${Date.now()}`, autor, titulo: t.slice(0, 48), texto: t, tema: "Experiencias", respuestas: [] };
    const motivo = PROHIBIDAS.test(t) ? "Menciona venta o precios: el club no vende" : "Primer posteo: revisión de rutina";
    setCola((c) => [{ ...p, motivo }, ...c]);
    setTexto("");
    toast(PROHIBIDAS.test(t) ? "Retenido: el filtro detectó una mención de venta" : "Enviado a moderación. Se publica cuando el club lo aprueba.");
  };

  const aprobar = (p: PostForo & { motivo: string }) => {
    setPosts((l) => [p, ...l]);
    setCola((c) => c.filter((x) => x.id !== p.id));
    addAudit("Moderación del foro", `Aprobado: "${p.titulo}"`);
    toast("Publicado en el foro");
  };

  const rechazar = (p: PostForo & { motivo: string }) => {
    setCola((c) => c.filter((x) => x.id !== p.id));
    addAudit("Moderación del foro", `Rechazado: "${p.titulo}". Motivo: ${p.motivo}`);
    toast("Rechazado. Al socio le llega el motivo.");
  };

  const nombre = (n: number) => socios.find((x) => x.n === n)?.nombre ?? `#${n}`;

  return (
    <Bloque titulo="Foro moderado" idea="Foro moderado" accion={cola.length ? <Pill tone="warn">{cola.length} para moderar</Pill> : undefined}>
      <div className="stack tight">
        {posts.slice(0, 4).map((p) => (
          <div key={p.id} className="card flat" style={{ padding: 10 }}>
            <div className="row between tiny muted"><span><b style={{ color: "var(--fg)" }}>{nombre(p.autor)}</b> · {p.tema}</span><span>{p.respuestas.length} respuestas</span></div>
            <b className="small">{p.titulo}</b>
            <div className="small muted">{p.texto}</div>
            {p.respuestas[0] && <div className="tiny" style={{ marginTop: 4, borderLeft: "2px solid var(--line-2)", paddingLeft: 8 }}><b>{p.respuestas[0].autor}:</b> {p.respuestas[0].texto}</div>}
          </div>
        ))}
      </div>
      {cola.length > 0 && (
        <>
          <div className="divider" />
          <b className="small">Cola de moderación</b>
          <div className="stack tight" style={{ marginTop: 6 }}>
            {cola.map((p) => (
              <div key={p.id} className="alert" style={{ alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                  <b>{nombre(p.autor)}: {p.titulo}</b>
                  <span>{p.motivo}</span>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <button type="button" className="btn ghost sm" onClick={() => aprobar(p)}>Aprobar</button>
                  <button type="button" className="btn danger sm" onClick={() => rechazar(p)}>Rechazar</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      <div className="divider" />
      <div className="row nowrap">
        <select value={autor} onChange={(e) => setAutor(+e.target.value)} style={{ width: 130, flex: "none" }} aria-label="Socio que publica">
          {destacados.map((x) => <option key={x.n} value={x.n}>{x.nombre}</option>)}
        </select>
        <input type="text" placeholder="Compartí una duda o experiencia…" value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === "Enter" && publicar()} />
        <button type="button" className="btn sm" onClick={publicar}>Publicar</button>
      </div>
      <AsiFunciona>todo pasa por moderación; el filtro retiene solo lo que habla de venta o precios.</AsiFunciona>
    </Bloque>
  );
}
