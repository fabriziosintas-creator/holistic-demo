"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PageHead } from "@/components/ui";
import { ETAPA_COLOR, IrAlModulo, colorEtapa, cv, nombreModulo, tinta } from "@/components/ideas/comun";
import { IdeaCard } from "@/components/ideas/IdeaCard";
import { MapaIdeas } from "@/components/ideas/MapaIdeas";
import { Ranking } from "@/components/ideas/Rankings";
import s from "@/components/ideas/ideas.module.css";
import {
  ETAPAS_IDEA, IDEAS, NICHOS_IDEAS, NIVEL_COLOR, RANKING_TOP15, RANKING_TOP30, nombreNicho,
  type EtapaIdea, type Idea, type NichoIdeaId, type NivelRanking,
} from "@/lib/data/ideas";

type FiltroNivel = "todos" | NivelRanking | "estrella" | "sin";
type FiltroDoc = "todos" | "160" | "fertilizantes";

/** Minúsculas y sin tildes, para buscar "fertirriego" o "automatizacion" sin importar acentos. */
const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const TEXTO_BUSQUEDA: Record<string, string> = Object.fromEntries(
  IDEAS.map((i) => [i.id, norm([i.codigo, i.nombre, i.descripcion, nombreNicho(i.nicho), i.ranking?.porque ?? "", nombreModulo(i.ruta)].join(" "))]),
);

const TOTAL = IDEAS.length;
const DEL_CLUB = IDEAS.filter((i) => !i.nicho.startsWith("fert")).length;
const DE_FERT = TOTAL - DEL_CLUB;
const ESTRELLAS = IDEAS.filter((i) => i.estrella);
const EN_RANKING = IDEAS.filter((i) => i.ranking);
const DESTACADAS = IDEAS.filter((i) => i.estrella || i.ranking).length;
const RUTAS = new Set(IDEAS.map((i) => i.ruta));

export default function IdeasPage() {
  const [q, setQ] = useState("");
  const [nicho, setNicho] = useState<NichoIdeaId | "todos">("todos");
  const [doc, setDoc] = useState<FiltroDoc>("todos");
  const [nivel, setNivel] = useState<FiltroNivel>("todos");
  const [etapa, setEtapa] = useState<EtapaIdea | "todas">("todas");
  const [foco, setFoco] = useState<string | null>(null);
  const explorador = useRef<HTMLDivElement>(null);

  const filtradas = useMemo(() => {
    const nq = norm(q.trim());
    return IDEAS.filter((i) => {
      if (nicho !== "todos" && i.nicho !== nicho) return false;
      if (doc === "160" && i.nicho.startsWith("fert")) return false;
      if (doc === "fertilizantes" && !i.nicho.startsWith("fert")) return false;
      if (nivel === "estrella" && !i.estrella) return false;
      if (nivel === "sin" && i.ranking) return false;
      if (nivel !== "todos" && nivel !== "estrella" && nivel !== "sin" && i.ranking?.nivel !== nivel) return false;
      if (etapa !== "todas" && i.etapa !== etapa) return false;
      if (nq && !nq.split(/\s+/).every((p) => TEXTO_BUSQUEDA[i.id].includes(p))) return false;
      return true;
    });
  }, [q, nicho, doc, nivel, etapa]);

  const grupos = NICHOS_IDEAS.map((n) => ({ n, ideas: filtradas.filter((i) => i.nicho === n.id) })).filter((g) => g.ideas.length > 0);
  const hayFiltros = q !== "" || nicho !== "todos" || doc !== "todos" || nivel !== "todos" || etapa !== "todas";

  // Al elegir una idea en el mapa: se centra su tarjeta y se resalta un momento
  useEffect(() => {
    if (!foco) return;
    const raf = requestAnimationFrame(() => document.getElementById(`idea-${foco}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    const t = setTimeout(() => setFoco(null), 2800);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, [foco]);

  const irAlExplorador = () => requestAnimationFrame(() => explorador.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

  const limpiar = () => {
    setQ("");
    setNicho("todos");
    setDoc("todos");
    setNivel("todos");
    setEtapa("todas");
  };

  const elegirNicho = (n: NichoIdeaId) => {
    limpiar();
    setNicho(n);
    irAlExplorador();
  };

  const elegirIdea = (i: Idea) => {
    limpiar();
    setNicho(i.nicho);
    setFoco(i.id);
  };

  const elegirEtapa = (e: EtapaIdea) => {
    const misma = etapa === e;
    limpiar();
    if (!misma) {
      setEtapa(e);
      irAlExplorador();
    }
  };

  const porEtapa = ETAPAS_IDEA.map((e) => ({ ...e, n: IDEAS.filter((i) => i.etapa === e.id).length }));
  const maxEtapa = Math.max(...porEtapa.map((e) => e.n));

  return (
    <>
      <PageHead
        fase="Mapa de ideas · 160 + 45"
        titulo="Las 205 ideas, aplicadas"
        lead="Todas las ideas de los dos documentos tienen su lugar en el prototipo. Buscá cualquiera, mirá en qué etapa entraría en el sistema real y abrí el módulo donde funciona."
      />

      <div className={s.hero}>
        <div className="card">
          <div className="row between" style={{ alignItems: "flex-end" }}>
            <div className={s.bigNum}>
              {TOTAL}
              <small>ideas</small>
            </div>
            <span className="pill ok">{RUTAS.size} pantallas del prototipo</span>
          </div>
          <div className={`${s.splitBar} mt`} aria-hidden>
            <span style={{ width: `${(DEL_CLUB / TOTAL) * 100}%`, background: "var(--verde)" }} />
            <span style={{ width: `${(DE_FERT / TOTAL) * 100}%`, background: "var(--celeste)" }} />
          </div>
          <div className="legend mt" style={{ marginTop: 8 }}>
            <span><i style={{ background: "var(--verde)" }} />{DEL_CLUB} del club en 16 nichos</span>
            <span><i style={{ background: "var(--celeste)" }} />{DE_FERT} de fertilizantes en 3 áreas</span>
          </div>
          <div className={`${s.kpis} mt`}>
            <div>
              <b className="star">{ESTRELLAS.length} ★</b>
              <span>marcadas en los documentos ({ESTRELLAS.filter((i) => !i.nicho.startsWith("fert")).length} + {ESTRELLAS.filter((i) => i.nicho.startsWith("fert")).length})</span>
            </div>
            <div>
              <b>{EN_RANKING.length}</b>
              <span>en los rankings: top {RANKING_TOP30.length} y top {RANKING_TOP15.length}</span>
            </div>
            <div>
              <b>{DESTACADAS}</b>
              <span>funcionan de verdad, con datos y acciones</span>
            </div>
          </div>
          <p className="note mt" style={{ marginBottom: 0 }}>
            Las {DESTACADAS} destacadas (★ y ranking) son interactivas. Las otras {TOTAL - DESTACADAS} aparecen en su módulo como tarjeta &quot;así funcionaría&quot; con un dato de ejemplo. Cada bloque lleva la etiqueta de la idea de la que sale.
          </p>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>Dónde entra en el roadmap</h2>
            <span className="small muted">Tocá una etapa para filtrar</span>
          </div>
          <div className={s.etapas}>
            {porEtapa.map((e) => (
              <button key={String(e.id)} type="button" className={`${s.etapa} ${etapa === e.id ? s.on : ""}`} style={cv(colorEtapa(e.id))} onClick={() => elegirEtapa(e.id)} aria-pressed={etapa === e.id}>
                <span className={s.lab}>
                  {e.nombre}
                  <small>{e.id === "marca" ? "Fertilizantes" : e.detalle}</small>
                </span>
                <span className={s.track}><i style={{ width: `${(e.n / maxEtapa) * 100}%` }} /></span>
                <span className={s.cnt}>{e.n}</span>
              </button>
            ))}
          </div>
          <p className="note mt" style={{ marginBottom: 0 }}>
            Etapas del sistema real en unos seis meses: primero socios y dispensas, después cultivo y stock, clima y riego, y por último IA y growshop. Las de fertilizantes se suman como línea propia de la marca.
          </p>
        </div>
      </div>

      <div className="mt">
        <MapaIdeas sel={nicho} onNicho={elegirNicho} onIdea={elegirIdea} />
      </div>

      <div className="stack mt">
        <Ranking titulo="Ranking: las 30 mejores de las 160" criterio="Impacto para el club, efecto sorpresa en la reunión y facilidad para construirlas" ideas={RANKING_TOP30} />
        <Ranking titulo="Ranking: las 15 mejores de fertilizantes" criterio="Impacto en ventas, costo y velocidad para ponerlas en marcha" ideas={RANKING_TOP15} />
      </div>

      <div ref={explorador} className="card mt2" style={{ scrollMarginTop: 70 }}>
        <div className="card-head">
          <h2>Todas las ideas</h2>
          <span className="small muted">Nombre y descripción tal cual los documentos</span>
        </div>

        <div className={s.filtros}>
          <div>
            <label htmlFor="buscar-idea">Buscar</label>
            <input id="buscar-idea" type="search" placeholder="Probá con WhatsApp, QR, riego, puntos..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div>
            <label htmlFor="nicho-idea">Nicho o área</label>
            <select id="nicho-idea" value={nicho} onChange={(e) => setNicho(e.target.value as NichoIdeaId | "todos")}>
              <option value="todos">Todos ({TOTAL})</option>
              <optgroup label="160 ideas del club">
                {NICHOS_IDEAS.filter((n) => n.documento === "160").map((n) => (
                  <option key={n.id} value={n.id}>{n.numero}. {n.nombre}</option>
                ))}
              </optgroup>
              <optgroup label="45 ideas de fertilizantes">
                {NICHOS_IDEAS.filter((n) => n.documento === "fertilizantes").map((n) => (
                  <option key={n.id} value={n.id}>{n.numero}. {n.nombre}</option>
                ))}
              </optgroup>
            </select>
          </div>
          <div>
            <label htmlFor="etapa-idea">Etapa del roadmap</label>
            <select id="etapa-idea" value={String(etapa)} onChange={(e) => setEtapa(e.target.value === "todas" ? "todas" : e.target.value === "marca" ? "marca" : (Number(e.target.value) as EtapaIdea))}>
              <option value="todas">Todas</option>
              {ETAPAS_IDEA.map((e) => (
                <option key={String(e.id)} value={String(e.id)}>{e.id === "marca" ? e.nombre : `${e.nombre} · ${e.detalle}`}</option>
              ))}
            </select>
          </div>
        </div>

        <div className={s.chipsRow} role="group" aria-label="Filtrar por documento y nivel">
          {([["todos", `Las ${TOTAL}`], ["160", `${DEL_CLUB} del club`], ["fertilizantes", `${DE_FERT} de fertilizantes`]] as [FiltroDoc, string][]).map(([id, txt]) => (
            <button key={id} type="button" className={`chip ${doc === id ? "on" : ""}`} onClick={() => setDoc(id)} aria-pressed={doc === id}>{txt}</button>
          ))}
          <span className={s.sep} />
          {([["todos", "Todos los niveles"], ["Excelente", "Excelente"], ["Muy buena", "Muy buena"], ["Buena", "Buena"], ["estrella", "Con ★"], ["sin", "Fuera del ranking"]] as [FiltroNivel, string][]).map(([id, txt]) => (
            <button key={id} type="button" className={`chip ${nivel === id ? "on" : ""}`} onClick={() => setNivel(id)} aria-pressed={nivel === id}>
              {(id === "Excelente" || id === "Muy buena" || id === "Buena") && <span className={s.chipDot} style={{ background: NIVEL_COLOR[id] }} />}
              {txt}
            </button>
          ))}
        </div>

        <div className={s.resumen}>
          <span className="small">
            Mostrando <b>{filtradas.length}</b> de {TOTAL} ideas
            {nicho !== "todos" && <> · {nombreNicho(nicho)}</>}
            {etapa !== "todas" && <> · {ETAPAS_IDEA.find((e) => e.id === etapa)?.nombre}</>}
          </span>
          {hayFiltros && <button type="button" className="btn ghost sm" onClick={limpiar}>Limpiar filtros</button>}
        </div>

        {grupos.length === 0 && <div className="empty mt">No hay ideas con esos filtros. Probá con otra palabra.</div>}

        {grupos.map(({ n, ideas }) => {
          const rutas = [...new Set(ideas.map((i) => i.ruta))].sort((a, b) => (a === n.ruta ? -1 : b === n.ruta ? 1 : 0));
          return (
            <section key={n.id} id={`nicho-${n.id}`} className={s.grupo}>
              <div className={s.grupoHead}>
                <span className={s.num}>{n.documento === "160" ? `${n.numero}.` : `F${n.numero}.`}</span>
                <h2>{nombreNicho(n.id)}</h2>
                <span className="pill">{ideas.length} {ideas.length === 1 ? "idea" : "ideas"}</span>
                <span className={s.go}>
                  {rutas.map((r, k) => (
                    <span key={r}>
                      {k > 0 && <span className="muted"> · </span>}
                      <IrAlModulo ruta={r} />
                    </span>
                  ))}
                </span>
              </div>
              <div className={s.ideas}>
                {ideas.map((i) => (
                  <IdeaCard key={i.id} idea={i} foco={foco === i.id} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <p className="note mt">
        Fuentes: &quot;Holistic: 160 ideas para el sistema soñado&quot; y &quot;Holistic fertilizantes: ideas para vender más&quot; (27/11/2026). Colores del ranking como en los documentos:
        <span style={{ color: tinta(NIVEL_COLOR.Excelente), fontWeight: 600 }}> verde excelente</span>,
        <span style={{ color: tinta(NIVEL_COLOR["Muy buena"]), fontWeight: 600 }}> amarillo muy buena</span> y
        <span style={{ color: tinta(NIVEL_COLOR.Buena), fontWeight: 600 }}> naranja buena</span>. Colores de etapa:
        {Object.entries(ETAPA_COLOR).map(([k, c]) => (
          <span key={k} style={{ color: tinta(c), fontWeight: 600 }}> {k === "marca" ? "Marca Holistic" : `Etapa ${k}`}</span>
        ))}
        .
      </p>
    </>
  );
}
