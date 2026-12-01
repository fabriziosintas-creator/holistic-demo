"use client";

// Calidad, "La etiqueta, con volumen": el laboratorio. La huella química es la
// etiqueta grande (foto macro de tricomas en duotono de la línea de la
// genética | resultado, separados por la ola). Los resultados se estampan con
// sello; la cuarentena flamea en rojo y la liberación cierra con cuadros.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Bandera } from "@/components/carrera";
import { SelloLab } from "@/components/cosecha2/SelloLab";
import { Instrumento, Tablero, flamea } from "@/components/cosecha2/Tablero";
import { BlockHead, IdeaCard, LineaChart, Sello, css } from "@/components/cultivo/piezas";
import { BarraLiquida, Liquido, Odometro, Reloj } from "@/components/marca2/Instrumentos";
import { Ola } from "@/components/marca2/Ola";
import { PanelFoto, type LineaFoto } from "@/components/marca2/PanelFoto";
import { Donut, GenDot, GenTag, PageHead, Pill, Radar } from "@/components/ui";
import { GEN, TERPENOS, type GeneticaId, type Lote } from "@/lib/data";
import { CATA, CURVA_CURADO, FENOTIPOS, FRASCOS_CURADO, PDF_EJEMPLO, merma, selloLote, similitudTerpenos, terpTotal, tonoEstado } from "@/lib/data/cultivo";
import { FOTOS } from "@/lib/fotos";
import { HOY, fechaCorta, fmt, money } from "@/lib/format";
import { useStore } from "@/lib/store";
import k from "./calidad.module.css";

const NOMBRE_TERP: Record<string, string> = { mirceno: "Mirceno", limoneno: "Limoneno", cariofileno: "Cariofileno", pineno: "Pineno", linalool: "Linalool", terpinoleno: "Terpinoleno" };

// El duotono de la foto toma la línea del color de cada genética.
const LINEA_GEN: Record<GeneticaId, LineaFoto> = { gorilla: "verde", amnesia: "celeste", northern: "violeta", bluedream: "rosa", critical: "elite", purple: "rosa" };

export default function CalidadPage() {
  const { lotes } = useStore();
  const analizados = lotes.filter((l) => l.analisis);
  const thcProm = analizados.reduce((a, l) => a + l.analisis!.thc, 0) / (analizados.length || 1);
  const cuarentena = lotes.filter((l) => l.estado === "Cuarentena");
  const conSello = lotes.filter((l) => selloLote(l).ok);
  return (
    <div className={k.pagina}>
      <PageHead
        fase="Cultivo · calidad"
        titulo="Calidad de cada lote"
        lead="Análisis de laboratorio, controles en la cosecha y el curado, y la cuarentena de lotes dudosos. Un lote solo llega al socio si pasa todo."
      />

      <Tablero etiqueta="Resumen de calidad">
        <Instrumento i={0} rotulo="Lotes con análisis"
          valor={<Odometro valor={analizados.length} />} de={`de ${lotes.length}`}
          indicador={
            <Liquido alto={48} items={lotes.map((l) => ({
              id: l.id,
              valor: l.analisis ? l.analisis.thc / 30 : 0,
              color: l.analisis ? GEN[l.gen].color : "var(--line-2)",
              titulo: l.analisis ? `${l.id}: THC ${fmt(l.analisis.thc, 1)}%` : `${l.id}: sin análisis`,
            }))} />
          }
          detalle="Cannabinoides y terpenos · un tubo por lote" />
        <Instrumento i={1} rotulo="THC promedio"
          valor={<Odometro valor={thcProm} dec={1} />} de="%"
          indicador={<Reloj valor={thcProm / 30} zona={[18 / 30, 25 / 30]} etiqueta="THC promedio en una escala de 0 a 30%" />}
          detalle="De los lotes analizados" />
        <Instrumento i={2} rotulo="En cuarentena"
          valor={<Odometro valor={cuarentena.length} />}
          indicador={cuarentena.length ? <Bandera tipo="roja" size={34} className={flamea} /> : <Bandera tipo="cuadros" size={34} />}
          detalle={cuarentena.length ? <span className="crit-text">{cuarentena.map((l) => l.id).join(", ")}</span> : "Ninguno"} />
        <Instrumento i={3} rotulo="Con sello de calidad"
          valor={<Odometro valor={conSello.length} />}
          indicador={<span className={k.selloMini}><Sello ok size={58} /></span>}
          detalle="Cumplen todos los controles" />
      </Tablero>

      <Huella />

      <div className={k.fila}>
        <Cuarentena />
        <Checklist />
      </div>
      <div className="grid g2">
        <CargaLaboratorio />
        <Curado />
      </div>
      <div className="grid g3">
        <Muestreo />
        <Tricomas />
        <SelloCalidad />
      </div>
      <div className="grid g2">
        <PanelCata />
        <MejoraGenetica />
      </div>
    </div>
  );
}

function Huella() {
  const { lotes } = useStore();
  const con = lotes.filter((l) => l.analisis);
  const [id, setId] = useState("L-2610-AH");
  const l = con.find((x) => x.id === id) ?? con[0];
  const g = GEN[l.gen];
  const a = l.analisis!;
  const sim = similitudTerpenos(l) ?? 0;
  const bloqueado = l.estado === "Cuarentena";
  return (
    <section className={`etq ${k.lab}`} aria-labelledby="lab-titulo">
      {/* Mitad foto: la muestra en macro, en el duotono de la línea de la genética */}
      <PanelFoto foto={FOTOS.tricomas} linea={LINEA_GEN[l.gen]} sizes="(max-width: 1000px) 100vw, 540px" enfoque="50% 45%" className={k.labFoto}>
        <span className={`rotulo ${k.labRot}`}>Laboratorio · muestra en macro</span>
        <svg className={k.reticula} viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46" />
          <circle cx="50" cy="50" r="3" />
          <path d="M50 0V14M50 86V100M0 50H14M86 50H100M50 40V44M50 56V60M40 50H44M56 50H60" />
        </svg>
        <span className={k.labPlaca}>
          <span className={k.labPlacaLote}>{l.id}</span>
          <b>{g.nombre}</b>
          <span>{a.laboratorio} · {fechaCorta(a.fecha)}</span>
        </span>
        <Ola className={k.labOla} color="var(--panel)" />
        <Ola className={k.labOlaH} sentido="horizontal" color="var(--panel)" />
      </PanelFoto>

      {/* Mitad blanca: el resultado */}
      <div className={k.labDatos}>
        <BlockHead titulo={<span id="lab-titulo">Huella química de cada lote</span>} idea="Huella química de cada lote" />
        <p className="muted small">Cannabinoides y terpenos en un gráfico fácil de leer, comparado con el perfil típico de la genética. Es lo mismo que ve el socio en el pasaporte del lote.</p>
        <div className={k.tubos} role="group" aria-label="Muestras analizadas: elegí un lote">
          {con.map((x) => {
            const on = x.id === l.id;
            return (
              <button
                key={x.id}
                type="button"
                className={`${k.tubo} ${on ? k.tuboOn : ""}`}
                style={{ "--c": GEN[x.gen].color } as CSSProperties}
                aria-pressed={on}
                aria-label={`${x.id}, ${GEN[x.gen].nombre}, THC ${fmt(x.analisis!.thc, 1)}%`}
                onClick={() => setId(x.id)}
              >
                <span className={k.tuboBoca} />
                <span className={k.tuboVidrio}>
                  <span className={k.tuboLiq} style={{ height: `${Math.round((x.analisis!.thc / 30) * 100)}%` }} />
                </span>
                <span>{x.id.slice(2)}</span>
              </button>
            );
          })}
        </div>
        <div className={k.resultado}>
          <div className={k.cannab}>
            <div className={k.thc}>
              <span className="rotulo">THC</span>
              <span className="numero"><Odometro key={l.id} valor={a.thc} dec={1} suf="%" /></span>
            </div>
            {([["CBD", a.cbd], ["CBG", a.cbg], ["CBN", a.cbn]] as const).map(([n, v]) => (
              <div key={n} className={k.menor}>
                <span className="rotulo">{n}</span>
                <b>{fmt(v, 1)}%</b>
              </div>
            ))}
          </div>
          <SelloLab
            texto={bloqueado ? "Cuarentena" : "Apto"}
            tono={bloqueado ? "crit" : "ok"}
            arriba={`Lab · ${fechaCorta(a.fecha)}`}
            abajo={l.id}
            semilla={l.id}
            ancho={170}
          />
        </div>
        <div className={k.similitud}>
          <span>Coincide <b>{sim}%</b> con el perfil típico de {g.nombre}{sim >= 90 ? "" : ": conviene revisar la receta"}</span>
          <BarraLiquida valor={sim / 100} color={sim >= 90 ? g.color : "var(--warn)"} titulo={`Coincide ${sim}% con la genética`} alto={12} />
        </div>
      </div>

      <div className={k.labCuerpo}>
        <div className={k.radar}>
          <Radar size={300} color={g.color} axes={TERPENOS.map((t) => ({ label: NOMBRE_TERP[t], value: a.terpenos[t], max: 0.8 }))} compare={{ values: TERPENOS.map((t) => g.terpenos[t]), color: "var(--muted)" }} />
          <div className="legend">
            <span><i style={{ background: g.color }} />{l.id}</span>
            <span><i style={{ background: "var(--muted)" }} />Perfil de {g.nombre}</span>
          </div>
        </div>
        <div className="stack" style={{ minWidth: 0 }}>
          <div className="row between">
            <GenTag gen={l.gen} />
            <Pill tone={sim >= 90 ? "ok" : "warn"}>Coincide {sim}% con la genética</Pill>
          </div>
          <div className="tablewrap">
            <table>
              <thead><tr><th>Terpeno</th><th>Lote</th><th>Perfil</th><th>Diferencia</th></tr></thead>
              <tbody>
                {TERPENOS.map((t) => {
                  const d = a.terpenos[t] - g.terpenos[t];
                  return (
                    <tr key={t}>
                      <td>{NOMBRE_TERP[t]}</td>
                      <td className="mono">{fmt(a.terpenos[t], 2)}%</td>
                      <td className="mono muted">{fmt(g.terpenos[t], 2)}%</td>
                      <td className={`mono ${Math.abs(d) < 0.02 ? "muted" : d > 0 ? "ok-text" : "warn-text"}`}>{d >= 0 ? "+" : "−"}{fmt(Math.abs(d), 2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="tiny muted">Terpenos totales {fmt(terpTotal(a.terpenos), 2)}% · {a.laboratorio}, {fechaCorta(a.fecha)}</div>
        </div>
      </div>
    </section>
  );
}

function Cuarentena() {
  const { lotes, stock, rol, setLoteEstado, toast } = useStore();
  const enCuarentena = lotes.filter((l) => l.estado === "Cuarentena");
  const [motivo, setMotivo] = useState<Record<string, string>>({});
  const [liberados, setLiberados] = useState<{ id: string; gen: Lote["gen"]; antes: number }[]>([]);
  const [nuevo, setNuevo] = useState("");
  const [motivoNuevo, setMotivoNuevo] = useState("");
  const puede = rol === "presidencia" || rol === "cultivo";
  const candidatos = lotes.filter((l) => l.estado === "Disponible" || l.estado === "En curado");

  return (
    <section className={`etq ${k.bloque}`}>
      <BlockHead titulo="Cuarentena de lotes" idea="Cuarentena de lotes" />
      <p className="muted small" style={{ marginTop: -4 }}>Un lote dudoso queda bloqueado para dispensa hasta que alguien con permiso lo libere, siempre con un motivo.</p>
      <div className="stack">
        {enCuarentena.length === 0 && <div className="empty">No hay lotes en cuarentena.</div>}
        {enCuarentena.map((l) => (
          <article key={l.id} className={k.bloqueado}>
            <div className={k.cabeza}>
              <Bandera tipo="roja" size={34} className={flamea} />
              <div style={{ minWidth: 0 }}>
                <b className={k.loteId}>{l.id}</b>
                <span className={k.loteSub}><GenDot gen={l.gen} />{GEN[l.gen].nombre} · {fmt(l.stock)} g bloqueados · precinto {l.precinto}</span>
              </div>
              <SelloLab texto="Cuarentena" tono="crit" arriba="Bloqueado" abajo={l.id} semilla={l.id} ancho={150} />
            </div>
            <p className="small">{l.motivoEstado}</p>
            <label htmlFor={`mot-${l.id}`}>Motivo de la liberación</label>
            <textarea
              id={`mot-${l.id}`}
              style={{ minHeight: 56 }}
              placeholder="Ejemplo: análisis microbiológico apto, se descartaron los 2 cogollos afectados"
              value={motivo[l.id] ?? ""}
              onChange={(e) => setMotivo((m) => ({ ...m, [l.id]: e.target.value }))}
            />
            <div className={k.acciones}>
              <button type="button" className="btn ghost sm" onClick={() => setMotivo((m) => ({ ...m, [l.id]: "Análisis microbiológico apto (6.200 UFC/g). Se descartaron los 2 cogollos con botrytis." }))}>Usar el resultado del laboratorio</button>
              <button
                type="button"
                className="btn green sm"
                disabled={!puede || (motivo[l.id] ?? "").trim().length < 8}
                onClick={() => {
                  setLiberados((x) => [...x, { id: l.id, gen: l.gen, antes: stock[l.gen] }]);
                  setLoteEstado(l.id, "Disponible", `Liberado: ${(motivo[l.id] ?? "").trim()}`);
                  toast(`Lote ${l.id} liberado: suma ${fmt(l.stock)} g de ${GEN[l.gen].nombre} a la dispensa`);
                }}
              >
                Liberar lote
              </button>
            </div>
            {!puede && <div className="tiny warn-text" style={{ marginTop: 6 }}>Solo Presidencia o Cultivo pueden liberar un lote. Cambiá el rol arriba.</div>}
          </article>
        ))}
        {liberados.map((x) => {
          const despues = stock[x.gen];
          const p = despues ? Math.round((x.antes / despues) * 1000) / 10 : 0;
          return (
            <article key={x.id} className={k.liberado}>
              <div className={k.cabeza}>
                <Bandera tipo="cuadros" size={34} />
                <div style={{ minWidth: 0 }}>
                  <b className={k.loteId}>{x.id} liberado</b>
                  <span className={k.loteSub}>Quedó en el registro con el motivo.</span>
                </div>
                <SelloLab texto="Liberado" tono="ok" arriba={`Lab · ${fechaCorta(HOY)}`} abajo={x.id} semilla={x.id} ancho={150} />
              </div>
              <div className={k.stockSube}>
                <span className="rotulo">Stock de {GEN[x.gen].nombre} para dispensa</span>
                <span className={k.stockCifras}>
                  <span>{fmt(x.antes)} g →</span>
                  <span className="numero"><Odometro valor={despues} suf="g" /></span>
                </span>
                <span className={k.sube} role="img" aria-label={`Stock de ${GEN[x.gen].nombre} para dispensa: ${fmt(x.antes)} g → ${fmt(despues)} g`}>
                  <i className={k.subeAntes} style={{ width: `${p}%`, background: GEN[x.gen].color }} />
                  <i className={k.subeNuevo} style={{ left: `${p}%`, width: `${Math.round((100 - p) * 10) / 10}%`, background: GEN[x.gen].color }} />
                </span>
              </div>
            </article>
          );
        })}
        <div className={k.nuevaCuar}>
          <div className="small"><b>Poner un lote en cuarentena</b></div>
          <div className={k.nuevaCuarCampos}>
            <select value={nuevo} onChange={(e) => setNuevo(e.target.value)} aria-label="Lote a bloquear">
              <option value="">Elegí un lote</option>
              {candidatos.map((l) => <option key={l.id} value={l.id}>{l.id} · {GEN[l.gen].nombre}</option>)}
            </select>
            <input type="text" placeholder="Motivo" value={motivoNuevo} onChange={(e) => setMotivoNuevo(e.target.value)} aria-label="Motivo de la cuarentena" />
          </div>
          <button
            type="button"
            className="btn danger sm"
            style={{ alignSelf: "flex-start" }}
            disabled={!nuevo || motivoNuevo.trim().length < 4}
            onClick={() => {
              setLoteEstado(nuevo, "Cuarentena", motivoNuevo.trim());
              toast(`Lote ${nuevo} bloqueado para dispensa`);
              setNuevo("");
              setMotivoNuevo("");
            }}
          >
            Bloquear lote
          </button>
        </div>
      </div>
    </section>
  );
}

const PASOS_CHECK = [
  { id: "tricomas", texto: "Tricomas", ayuda: "Mayoría lechosos, 10 a 20% ámbar" },
  { id: "hongos", texto: "Hongos y botrytis", ayuda: "Abrir 5 cogollos grandes por planta" },
  { id: "humedad", texto: "Humedad del cogollo", ayuda: "Tallo que se quiebra, no se dobla" },
  { id: "aroma", texto: "Aroma", ayuda: "Típico de la genética, sin olor a pasto ni humedad" },
  { id: "plagas", texto: "Plagas e insectos", ayuda: "Sin ácaros ni restos en las hojas" },
];

function Checklist() {
  const { lotes, setLoteEstado, addAudit, toast } = useStore();
  const opciones = lotes.filter((l) => l.estado === "En curado" || l.estado === "Disponible");
  const [id, setId] = useState("L-2611-GG2");
  const [res, setRes] = useState<Record<string, boolean>>({});
  const [fotos, setFotos] = useState<Record<string, boolean>>({});
  const [cerrado, setCerrado] = useState<null | "ok" | "falla">(null);
  const lote = lotes.find((l) => l.id === id);
  const hechos = PASOS_CHECK.filter((p) => p.id in res).length;
  const fallas = PASOS_CHECK.filter((p) => res[p.id] === false);
  const actual = PASOS_CHECK.findIndex((p) => !(p.id in res));

  const cerrar = () => {
    if (!lote) return;
    if (fallas.length) {
      setLoteEstado(lote.id, "Cuarentena", `Checklist de cosecha: falló ${fallas.map((f) => f.texto.toLowerCase()).join(" y ")}`);
      toast(`${lote.id} quedó en cuarentena: no pasó ${fallas.map((f) => f.texto.toLowerCase()).join(" y ")}`);
      setCerrado("falla");
    } else {
      addAudit("Checklist de calidad", `Lote ${lote.id}: los 5 controles de cosecha aprobados con fotos`);
      toast(`Checklist de ${lote.id} aprobado`);
      setCerrado("ok");
    }
  };

  return (
    <section className={`etq ${k.bloque}`}>
      <BlockHead titulo="Checklist de calidad en cosecha" idea="Checklist de calidad en cosecha" />
      <p className="muted small" style={{ marginTop: -4 }}>Inspección guiada paso a paso. Si algo falla, el lote queda en cuarentena solo.</p>
      <div className={k.checkSel}>
        <select value={id} onChange={(e) => { setId(e.target.value); setRes({}); setFotos({}); setCerrado(null); }} aria-label="Lote a inspeccionar">
          {opciones.map((l) => <option key={l.id} value={l.id}>{l.id} · {GEN[l.gen].nombre} · {l.estado}</option>)}
          {lote && !opciones.includes(lote) && <option value={lote.id}>{lote.id} · {lote.estado}</option>}
        </select>
        <span className={k.cuenta}>{hechos}/5</span>
        <BarraLiquida valor={hechos / 5} color={fallas.length ? "var(--crit)" : "var(--verde)"} titulo={`${hechos} de 5 controles hechos`} alto={10} />
      </div>
      <ol className={k.pasos}>
        {PASOS_CHECK.map((p, i) => {
          const r = res[p.id];
          return (
            <li key={p.id} className={`${k.pasoCheck} ${r === true ? k.pasa : r === false ? k.falla : ""} ${i > actual && actual >= 0 && r === undefined ? k.espera : ""}`}>
              <span className={k.pasoNum} role="img" aria-label={r === true ? "Pasa" : r === false ? "Falla" : `Paso ${i + 1}`}>{r === true ? "✓" : r === false ? "✕" : i + 1}</span>
              <div className={k.pasoTexto}>
                <b>{p.texto}</b>
                <span>{p.ayuda}{fotos[p.id] ? " · foto adjunta" : ""}</span>
              </div>
              {cerrado === null && (
                <div className={k.pasoBotones}>
                  <button type="button" className="btn ghost sm" onClick={() => setFotos((f) => ({ ...f, [p.id]: true }))} aria-label={`Foto de ${p.texto}`}>{fotos[p.id] ? "Foto ✓" : "Foto"}</button>
                  <button type="button" className={`btn sm ${r === true ? "green" : "ghost"}`} onClick={() => setRes((x) => ({ ...x, [p.id]: true }))}>Pasa</button>
                  <button type="button" className={`btn sm ${r === false ? "danger" : "ghost"}`} onClick={() => setRes((x) => ({ ...x, [p.id]: false }))}>Falla</button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div className="row between mt">
        <button type="button" className="btn ghost sm" onClick={() => { setRes({}); setFotos({}); setCerrado(null); }}>Empezar de nuevo</button>
        <button type="button" className={`btn ${fallas.length ? "danger" : "green"}`} disabled={hechos < 5 || cerrado !== null} onClick={cerrar}>
          {fallas.length ? "Cerrar y poner en cuarentena" : "Cerrar checklist"}
        </button>
      </div>
      {cerrado === "falla" && (
        <div className={`${k.cierre} ${k.cierreCrit}`}>
          <Bandera tipo="roja" size={30} className={flamea} />
          <div><b>{id} en cuarentena</b><span>Bloqueado para dispensa. Lo ves arriba, en Cuarentena de lotes.</span></div>
          <SelloLab texto="No pasa" tono="crit" arriba="Checklist" abajo={id} semilla={id} ancho={140} />
        </div>
      )}
      {cerrado === "ok" && (
        <div className={`${k.cierre} ${k.cierreOk}`}>
          <Bandera tipo="cuadros" size={30} />
          <div><b>Checklist aprobado</b><span>Las fotos quedaron en el libro de cultivo del lote.</span></div>
          <SelloLab texto="Aprobado" tono="ok" arriba="Checklist" abajo={id} semilla={id} ancho={140} />
        </div>
      )}
    </section>
  );
}

function CargaLaboratorio() {
  const { toast, addAudit } = useStore();
  const [estado, setEstado] = useState<"idle" | "leyendo" | "listo" | "guardado">("idle");
  const [archivo, setArchivo] = useState("");
  const t = useRef<number | null>(null);
  useEffect(() => () => { if (t.current) window.clearTimeout(t.current); }, []);
  const leer = (nombre: string) => {
    setArchivo(nombre);
    setEstado("leyendo");
    if (t.current) window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setEstado("listo"), 1500);
  };
  const p = PDF_EJEMPLO;
  const filas: [string, string][] = [
    ["Lote", p.lote],
    ["THC", `${fmt(p.thc, 1)}%`],
    ["CBD", `${fmt(p.cbd, 1)}%`],
    ["CBG / CBN", `${fmt(p.cbg, 1)}% / ${fmt(p.cbn, 1)}%`],
    ["Humedad", `${fmt(p.humedad, 1)}%`],
    ["Terpenos totales", `${fmt(terpTotal(p.terpenos), 2)}%`],
    ["Microbiológico", p.micro],
  ];
  return (
    <div className="card">
      <BlockHead titulo="Carga automática del laboratorio" idea="Carga automática del laboratorio" />
      <p className="muted small" style={{ marginTop: -4 }}>Subí el PDF del análisis: la IA lee los valores y los carga en el lote, sin tipear.</p>
      <div className={k.drop}>
        <input className={css.fileInput} type="file" accept="application/pdf,.pdf" aria-label="Subir PDF del laboratorio" onChange={(e) => { const f = e.target.files?.[0]; if (f) leer(f.name); }} />
        <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }} onClick={() => leer("analisis-L-2611-AH2.pdf")}>Probar con el PDF de ejemplo</button>
      </div>
      {estado === "leyendo" && (
        <div className={`${k.hojaLab} ${k.leyendo}`} role="status">
          <span className={k.laser} aria-hidden="true" />
          <p className="small info-text" style={{ margin: 0 }}>Leyendo {archivo}…</p>
          <span className={k.renglon} style={{ width: "72%" }} />
          <span className={k.renglon} style={{ width: "54%" }} />
          <span className={k.renglon} style={{ width: "64%" }} />
        </div>
      )}
      {(estado === "listo" || estado === "guardado") && (
        <>
          <div className={k.hojaLab}>
            <div className={k.hojaHead}>
              <span className="rotulo">Análisis · {p.laboratorio}</span>
              <span className="mono tiny muted">{archivo}</span>
            </div>
            <dl className={k.planilla}>
              {filas.map(([n, v]) => (
                <div key={n}><dt>{n}</dt><dd>{v}</dd></div>
              ))}
            </dl>
            {estado === "guardado" && <SelloLab texto="Cargado" tono="ok" arriba="Micro apto" abajo={p.lote} semilla={p.lote} ancho={150} className={k.selloHoja} />}
          </div>
          <div className="row between mt">
            <span className="tiny muted">Leído de {archivo} · {p.laboratorio}</span>
            <button
              type="button"
              className="btn green sm"
              disabled={estado === "guardado"}
              onClick={() => {
                setEstado("guardado");
                addAudit("Análisis cargado", `PDF del laboratorio leído y cargado en ${p.lote}: THC ${p.thc}%, microbiológico apto`);
                toast(`Análisis cargado en ${p.lote}. El microbiológico dio apto: ya se puede liberar.`);
              }}
            >
              {estado === "guardado" ? "Cargado en el lote" : `Cargar en ${p.lote}`}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Curado() {
  const { salas } = useStore();
  const s4 = salas.find((s) => s.id === "s4")!;
  const dias = CURVA_CURADO.map((_, i) => `D${i + 1}`);
  return (
    <div className="card">
      <BlockHead titulo="Curva de humedad en curado" idea="Control de humedad en curado" />
      <p className="muted small" style={{ marginTop: -4 }}>Lote L-2611-GG2 en la Sala 4. Sensores dentro de los frascos: el punto óptimo es entre 58 y 62%.</p>
      <LineaChart values={CURVA_CURADO} labels={dias} band={[58, 62]} color="var(--warn)" unit="%" height={160} marcar={CURVA_CURADO.length - 1} />
      {/* Cada frasco con su humedad como nivel de líquido; la franja punteada es el punto óptimo */}
      <div className={k.frascos}>
        <div className={k.frascosVasos}>
          <Liquido alto={58} items={FRASCOS_CURADO.map((f) => {
            const ok = f.h >= 58 && f.h <= 62;
            return { id: f.id, valor: (f.h - 50) / 20, color: ok ? "var(--ok)" : "var(--warn)", titulo: `${f.id}: ${fmt(f.h, 1)}% de humedad${ok ? "" : ", fuera del punto óptimo"}` };
          })} />
          <span className={k.frascosBanda} aria-hidden="true" />
        </div>
        <div className={k.frascosRot}>
          {FRASCOS_CURADO.map((f) => {
            const ok = f.h >= 58 && f.h <= 62;
            return (
              <span key={f.id}>
                <span className="mono muted">{f.id}</span>
                <b className={ok ? "ok-text" : "warn-text"}>{fmt(f.h, 1)}%</b>
              </span>
            );
          })}
        </div>
      </div>
      <p className="small" style={{ margin: "10px 0 0" }}>
        Sala 4 ahora: <b className="mono">{s4.h}%</b> de humedad y <b className="mono">{fmt(s4.t, 1)} °C</b>. <span className="warn-text">F-03 y F-05 siguen húmedos: abrirlos 15 minutos más hoy.</span> Listo para envasar el 10/12.
      </p>
    </div>
  );
}

function Muestreo() {
  const { lotes } = useStore();
  const [presupuesto, setPresupuesto] = useState(2);
  const COSTO = 65000;
  const riesgo = lotes
    .filter((l) => l.estado !== "Agotado")
    .map((l) => {
      const m = merma(l);
      let r = 0;
      const motivos: string[] = [];
      if (!l.analisis) { r += 50; motivos.push("sin análisis"); }
      if (l.estado === "Cuarentena") { r += 30; motivos.push("en cuarentena"); }
      if (!m.okEnv || !m.okSeco) { r += 15; motivos.push("merma alta"); }
      if (l.analisis && l.analisis.fecha < "2026-11-01") { r += 10; motivos.push("análisis viejo"); }
      return { l, r, motivos };
    })
    .sort((a, b) => b.r - a.r);
  return (
    <IdeaCard idea="Muestreo inteligente" desc="Sugiere qué lotes mandar a analizar según el riesgo y el presupuesto del mes. Costo de ejemplo por análisis.">
      <div>
        <label htmlFor="pres">Presupuesto: <b className="mono">{presupuesto} análisis ({money(presupuesto * COSTO)})</b></label>
        <input id="pres" type="range" min={1} max={4} value={presupuesto} onChange={(e) => setPresupuesto(+e.target.value)} />
      </div>
      <div className="stack tight small">
        {riesgo.slice(0, 5).map((x, i) => (
          <div key={x.l.id} className="row between nowrap" style={{ opacity: i < presupuesto ? 1 : 0.5 }}>
            <span><GenDot gen={x.l.gen} /><b className="mono">{x.l.id}</b> <span className="muted tiny">{x.motivos.join(", ") || "bajo riesgo"}</span></span>
            {i < presupuesto ? <Pill tone="violeta">Mandar</Pill> : <span className="tiny muted">Esperar</span>}
          </div>
        ))}
      </div>
    </IdeaCard>
  );
}

function Tricomas() {
  const [listo, setListo] = useState(false);
  return (
    <IdeaCard idea="Fotos de tricomas con el celular" desc="Con una lupa de clip, la IA estima cuántos tricomas están ámbar y sugiere el día de corte.">
      {/* S1-P04 es Critical: la foto va en el duotono de su línea */}
      <PanelFoto foto={FOTOS.tricomas} linea="elite" sizes="(max-width: 900px) 100vw, 380px" enfoque="62% 40%" className={k.tricoFoto}>
        {listo && <span className={k.laserUnaVez} aria-hidden="true" />}
        <span className={`rotulo ${k.tricoRot}`}>S1-P04 · lupa de clip</span>
      </PanelFoto>
      {listo ? (
        <div className={k.tricoRes}>
          <Donut size={120} center="18%" sub="ámbar" data={[{ label: "Transparentes", value: 8, color: "#9a9f9b" }, { label: "Lechosos", value: 74, color: "var(--line-2)" }, { label: "Ámbar", value: 18, color: "#d06a2a" }]} />
          <div className="small"><b>Sala 1, planta S1-P04:</b> cortar en 4 a 6 días (entre el 2 y el 4 de diciembre).</div>
        </div>
      ) : (
        <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }} onClick={() => setListo(true)}>Analizar foto de ejemplo</button>
      )}
    </IdeaCard>
  );
}

function SelloCalidad() {
  const { lotes } = useStore();
  const lista = lotes.filter((l) => l.estado !== "Agotado");
  return (
    <IdeaCard idea="Sello de calidad Holistic" desc="Los lotes que pasan todos los controles llevan el sello en la etiqueta y en la app del socio.">
      <div className="row nowrap" style={{ gap: 12, alignItems: "flex-start" }}>
        <Sello ok size={72} />
        <div className="stack tight small" style={{ flex: 1, minWidth: 0 }}>
          {lista.map((l) => {
            const s = selloLote(l);
            return (
              <div key={l.id} className="row between" style={{ gap: 4 }}>
                <span className="mono" style={{ whiteSpace: "nowrap" }}>{l.id}</span>
                {s.ok ? <span className="ok-text tiny">Con sello</span> : <span className="tiny" style={{ color: tonoEstado(l.estado) === "crit" ? "var(--crit)" : "var(--muted)" }}>{"Falta: " + (s.criterios.find((x) => !x.ok)?.texto.toLowerCase() ?? "")}</span>}
              </div>
            );
          })}
        </div>
      </div>
    </IdeaCard>
  );
}

function PanelCata() {
  const { lotes } = useStore();
  const filas = CATA.map((x) => {
    const l = lotes.find((y) => y.id === x.lote)!;
    return { ...x, gen: l.gen, limoneno: l.analisis?.terpenos.limoneno ?? 0, prom: (x.aroma + x.sabor + x.efecto) / 3 };
  }).sort((a, b) => b.prom - a.prom);
  return (
    <IdeaCard idea="Panel de cata" desc="Socios voluntarios puntúan aroma, sabor y efecto de cada lote, y se cruza con el análisis.">
      <div className="tablewrap">
        <table>
          <thead><tr><th>#</th><th>Lote</th><th>Aroma</th><th>Sabor</th><th>Efecto</th><th>Catadores</th></tr></thead>
          <tbody>
            {filas.map((f, i) => (
              <tr key={f.lote}>
                <td className={`${k.pos} ${i === 0 ? k.p1 : "muted"}`}>P{i + 1}</td>
                <td><GenDot gen={f.gen} /><span className="mono">{f.lote}</span></td>
                <td className="mono">{fmt(f.aroma, 1)}</td>
                <td className="mono">{fmt(f.sabor, 1)}</td>
                <td className="mono">{fmt(f.efecto, 1)}</td>
                <td>{f.catadores}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="small">Cruce con el análisis: los lotes con más limoneno (Amnesia Haze) sacan las mejores notas de aroma.</div>
    </IdeaCard>
  );
}

function MejoraGenetica() {
  const rank = FENOTIPOS.map((f) => ({ ...f, score: Math.round((f.thc / 25) * 40 + (f.terp / 1.8) * 30 + (f.gPlanta / 70) * 30) })).sort((a, b) => b.score - a.score);
  return (
    <IdeaCard idea="Mejora genética" desc="Ranking de los fenotipos según calidad y rendimiento, para decidir qué madres conservar.">
      <div className="tablewrap">
        <table>
          <thead><tr><th>#</th><th>Madre</th><th>THC</th><th>Terpenos</th><th>g/planta</th><th>Puntaje</th><th></th></tr></thead>
          <tbody>
            {rank.map((f, i) => {
              const peor = rank.filter((x) => x.gen === f.gen).length > 1 && rank.filter((x) => x.gen === f.gen).at(-1)!.madre === f.madre;
              return (
                <tr key={f.madre}>
                  <td className={`${k.pos} ${i === 0 ? k.p1 : "muted"}`}>P{i + 1}</td>
                  <td><GenDot gen={f.gen} /><span className="mono">{f.madre}</span></td>
                  <td className="mono">{fmt(f.thc, 1)}%</td>
                  <td className="mono">{fmt(f.terp, 2)}%</td>
                  <td className="mono">{f.gPlanta}</td>
                  <td><b className="mono">{f.score}</b></td>
                  <td>{peor ? <Pill tone="warn">Reemplazar</Pill> : <Pill tone="ok">Conservar</Pill>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </IdeaCard>
  );
}
