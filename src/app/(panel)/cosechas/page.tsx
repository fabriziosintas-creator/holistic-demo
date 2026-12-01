"use client";

// Cosechas, "La etiqueta, con volumen": el muro de boxes del cultivo.
// Tablero de instrumentos (cosecha contra demanda), tiempos de vuelta (cada
// ciclo es una vuelta, la mejor dorada), el planificador con bidones que se
// llenan contra la raya de la demanda, y las ideas de datos e IA.

import Link from "next/link";
import { useState } from "react";
import { Bandera, CajaCambios, marchaDeSala } from "@/components/carrera";
import { BidonProyeccion } from "@/components/cosecha2/BidonProyeccion";
import { Instrumento, Tablero, flamea } from "@/components/cosecha2/Tablero";
import { HojaDeTiempos, TiemposDeVuelta, armarVueltas } from "@/components/cosecha2/Vueltas";
import { BlockHead, IdeaCard, LineaChart, css, tintaSobre } from "@/components/cultivo/piezas";
import { BidonCupo, Liquido, Odometro } from "@/components/marca2/Instrumentos";
import { BarsH, GenDot, IdeaTag, PageHead, Pill, Spark } from "@/components/ui";
import { CUOTA_MENSUAL, FINANZAS_MESES, GEN, GENETICAS_DISPONIBLES, OBJETIVOS, PROYECCION, enRango, totalGastos, vpd, type GeneticaId, type Sala } from "@/lib/data";
import { APRENDIZAJE, merma } from "@/lib/data/cultivo";
import { HOY, fechaDiaMes, fmt, mesNombre, money, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import c from "./cosechas.module.css";

export default function CosechasPage() {
  const { lotes, salas } = useStore();
  const dem90 = PROYECCION.reduce((a, p) => a + p.demanda * 3, 0);
  const cos90 = PROYECCION.reduce((a, p) => a + p.cosecha, 0);
  const faltan = PROYECCION.filter((p) => p.cosecha < p.demanda * 3);
  const plantas = faltan.reduce((a, p) => a + Math.ceil((p.demanda * 3 - p.cosecha) / 60), 0);
  const cubre = Math.round((cos90 / dem90) * 100);

  const filas = armarVueltas(lotes, salas);
  const [sel, setSel] = useState<GeneticaId>(filas[0]?.gen ?? "critical");
  const fila = filas.find((f) => f.gen === sel) ?? filas[0];
  const rapida = filas[0];

  return (
    <div className={c.pagina}>
      <PageHead
        fase="Cultivo · cosechas y datos"
        titulo="Cosechas y datos"
        lead="Qué sembrar, cuánto va a rendir cada sala y qué se sale de lo normal. Los números salen de lo que retiran los socios y de los ciclos anteriores del club."
      />

      {/* ---------- Tablero: cosecha contra demanda ---------- */}
      <Tablero etiqueta="Cosecha contra demanda de los próximos 90 días">
        <Instrumento i={0} rotulo="Cosecha proyectada a 90 días"
          valor={<Odometro valor={cos90} />} de="g"
          indicador={<span className={c.bidonMini}><BidonCupo valor={cos90 / dem90} titulo={`Lo sembrado cubre el ${cubre}% de la demanda de 90 días`} /></span>}
          detalle={<>Lo que ya está sembrado · cubre <b>{cubre}%</b></>} />
        <Instrumento i={1} rotulo="Demanda de socios a 90 días"
          valor={<Odometro valor={dem90} />} de="g"
          indicador={
            <Liquido alto={48} items={PROYECCION.map((p) => {
              const r = p.cosecha / (p.demanda * 3);
              return { id: p.gen, valor: r, color: r < 1 ? "var(--crit)" : GEN[p.gen].color, titulo: `${GEN[p.gen].nombre}: lo sembrado cubre el ${Math.round(r * 100)}% de su demanda` };
            })} />
          }
          detalle="Según los retiros reales · un vaso por genética" />
        <Instrumento i={2} rotulo="Genéticas que van a faltar"
          valor={<Odometro valor={faltan.length} />}
          indicador={
            faltan.length ? (
              <span className={c.faltan}>
                {faltan.map((f) => (
                  <span key={f.gen}><Bandera tipo="roja" size={17} className={flamea} />{GEN[f.gen].nombre.split(" ")[0]}</span>
                ))}
              </span>
            ) : <Bandera tipo="cuadros" size={26} />
          }
          detalle={faltan.length ? faltan.map((f) => GEN[f.gen].nombre).join(" y ") : "Todas cubiertas"} />
        <Instrumento i={3} rotulo="Plantas para sembrar esta semana"
          valor={<Odometro valor={plantas} />}
          indicador={<CajaCambios marcha={1} size={58} />}
          detalle="A 60 g por planta · arrancan en Part 1" />
      </Tablero>

      {/* ---------- Tiempos de vuelta ---------- */}
      {rapida && fila && (
        <section className={`etq ${c.bloque}`} aria-labelledby="vueltas-titulo">
          <div className={c.bloqueHead}>
            <div>
              <h2 id="vueltas-titulo">Tiempos de vuelta</h2>
              <p className="muted small">Cada ciclo es una vuelta al circuito: días de esqueje a cosecha. Tocá una genética para ver su hoja de tiempos.</p>
            </div>
            <div className={c.rapida}>
              <span aria-hidden="true"><Bandera tipo="cuadros" size={26} /></span>
              <span>
                <span className="rotulo">Vuelta más rápida</span>
                <b className="numero">{rapida.mejor.dias} d</b>
                <span className={c.rapidaDet}>{GEN[rapida.gen].nombre} · {rapida.mejor.lote}</span>
              </span>
            </div>
          </div>
          <TiemposDeVuelta filas={filas} sel={fila.gen} onSel={setSel} />
          <HojaDeTiempos fila={fila} />
        </section>
      )}

      <Planificador />

      <div className="grid g2">
        <Prediccion />
        <Anomalias />
      </div>
      <div className="grid g2">
        <Simulador />
        <Clustering />
      </div>
      <div className="grid g3">
        <InformeSemanal />
        <IaAprende />
        <Anonimizados />
      </div>
      <div className="card">
        <div className={c.otras}>
          <div>
            <h2>Las otras dos ideas de Datos e IA</h2>
            <p className="muted small" style={{ margin: 0 }}>Tienen su propia pantalla.</p>
          </div>
          <div className="row">
            <IdeaTag>Asistente de la directiva</IdeaTag>
            <Link href="/asistente" className="btn ghost sm">Abrir el asistente</Link>
            <IdeaTag>Tablero de indicadores en la TV</IdeaTag>
            <a href="/tv" target="_blank" rel="noreferrer" className="btn ghost sm">Abrir el tablero ↗</a>
          </div>
        </div>
      </div>
    </div>
  );
}

function Planificador() {
  const { stock, toast, addAudit } = useStore();
  const [gpp, setGpp] = useState(60);
  const [margen, setMargen] = useState(0);
  const [agendadas, setAgendadas] = useState<GeneticaId[]>([]);
  const filas = PROYECCION.map((p) => {
    const necesidad = Math.round(p.demanda * 3 * (1 + margen / 100));
    const dif = p.cosecha - necesidad;
    return { ...p, necesidad, dif, plantas: dif < 0 ? Math.ceil(-dif / gpp) : 0 };
  });
  // El horizonte de 90 días termina a fin de febrero
  const horizonte = mesNombre(+sumarDias(HOY, 90).slice(5, 7));
  return (
    <section className={`etq ${c.bloque}`}>
      <BlockHead titulo="Planificador de siembra por demanda" idea="Planificador de siembra por demanda" />
      <p className="muted small" style={{ marginTop: -4 }}>Cruza lo que retiran los socios con el ciclo de cada genética y dice qué sembrar y cuánto para no quedarse sin stock en los próximos 3 meses.</p>
      <div className={c.plan}>
        <div style={{ minWidth: 0 }}>
          <div className={c.bidones}>
            {filas.map((f, i) => (
              <BidonProyeccion key={f.gen} i={i} nombre={GEN[f.gen].nombre} color={GEN[f.gen].color} cosecha={f.cosecha} demanda={f.necesidad} />
            ))}
          </div>
          <p className={`rotulo ${c.planNota}`}>
            Líquido: cosecha proyectada a 90 días · raya: demanda de 90 días{margen ? ` + ${margen}% de margen` : ""} · rayado rojo: lo que falta
          </p>
          <div className={c.controles}>
            <div>
              <label htmlFor="gpp">Rendimiento por planta: <b className="mono">{gpp} g</b></label>
              <input id="gpp" type="range" min={40} max={80} step={1} value={gpp} onChange={(e) => setGpp(+e.target.value)} />
            </div>
            <div>
              <label htmlFor="margen">Margen de seguridad: <b className="mono">{margen}%</b></label>
              <input id="margen" type="range" min={0} max={25} step={5} value={margen} onChange={(e) => setMargen(+e.target.value)} />
            </div>
          </div>
        </div>
        <div className={c.ordenes}>
          {filas.filter((f) => f.plantas > 0).map((f, i) => {
            const ok = agendadas.includes(f.gen);
            return (
              <div key={f.gen} className={`${c.orden} ${ok ? c.ordenOk : ""}`} style={{ animationDelay: `${i * 70}ms` }}>
                <span><Bandera tipo={ok ? "cuadros" : "roja"} size={22} /></span>
                <div className={c.ordenTexto}>
                  <b>Sembrá {f.plantas} plantas de {GEN[f.gen].nombre} esta semana</b>
                  <span>Así no te quedás sin stock en {horizonte}. Faltan {fmt(-f.dif)} g: la demanda es de {fmt(f.demanda)} g por mes y hoy hay {fmt(stock[f.gen])} g.</span>
                </div>
                <button
                  type="button"
                  className={`btn sm ${ok ? "ghost" : "green"} ${c.ordenAccion}`}
                  disabled={ok}
                  onClick={() => {
                    setAgendadas((a) => [...a, f.gen]);
                    addAudit("Siembra por demanda", `${f.plantas} plantas de ${GEN[f.gen].nombre} agendadas (${gpp} g por planta)`);
                    toast(`Siembra agendada: ${f.plantas} plantas de ${GEN[f.gen].nombre}. Las tareas ya están en el calendario.`);
                  }}
                >
                  {ok ? "Agendada" : "Agendar siembra"}
                </button>
              </div>
            );
          })}
          {filas.filter((f) => f.plantas === 0).map((f) => (
            <div key={f.gen} className={c.cubierta}>
              <span><GenDot gen={f.gen} />{GEN[f.gen].nombre}</span>
              <span className="ok-text">Cubierta, sobran {fmt(f.dif)} g. No hace falta sembrar más.</span>
            </div>
          ))}
          <Link href="/cultivo" className={c.verCal}>Ver el calendario del ciclo con el plan Holistic →</Link>
        </div>
      </div>
    </section>
  );
}

/** Rendimiento esperado de una sala según genéticas, clima actual y ciclos anteriores. */
function prediccionSala(s: Sala) {
  const v = vpd(s.t, s.h);
  const factor = (enRango(s.h, s.obj.h) ? 1 : 0.95) * (enRango(v, s.obj.vpd) ? 1.02 : 0.97);
  const porGen = new Map<GeneticaId, number>();
  for (const p of s.plantas) porGen.set(p.gen, (porGen.get(p.gen) ?? 0) + GEN[p.gen].gPorPlanta * factor * (p.estado === "warn" ? 0.85 : 1));
  const total = [...porGen.values()].reduce((a, b) => a + b, 0);
  return { porGen, total, factor };
}

function Prediccion() {
  const { salas } = useStore();
  const prod = salas.filter((s) => s.etapa === "Floración" || s.etapa === "Vegetativo");
  return (
    <div className="card">
      <BlockHead titulo="Predicción de rendimiento" idea="Predicción de rendimiento" />
      <p className="muted small" style={{ marginTop: -4 }}>Gramos en seco que va a dar cada sala según las genéticas, el clima de ahora y los ciclos anteriores. Se recalcula con cada lectura de los sensores.</p>
      <div className={c.salas}>
        {prod.map((s) => {
          const p = prediccionSala(s);
          const faltan = s.etapa === "Floración" ? (s.semanasTotal - s.semana) * 7 : (s.semanasTotal - s.semana + 9) * 7;
          return (
            <div key={s.id} className={c.sala}>
              <div className={c.salaHead}>
                <CajaCambios marcha={marchaDeSala(s)} size={46} />
                <div style={{ minWidth: 0 }}>
                  <b className={c.salaNombre}>{s.nombre}</b>
                  <span className={c.salaSub}>
                    {s.plantas.length} plantas · cosecha estimada {fechaDiaMes(sumarDias(HOY, faltan))} · clima {p.factor >= 1 ? "a favor" : `restando ${fmt((1 - p.factor) * 100, 0)}%`}
                  </span>
                </div>
                <span className={c.salaRango}>{fmt(p.total * 0.92)} a {fmt(p.total * 1.08)} g</span>
              </div>
              <BarsH rows={[...p.porGen.entries()].map(([g, v]) => ({ label: <><GenDot gen={g} />{GEN[g].nombre}</>, value: Math.round(v), color: GEN[g].color }))} unit=" g" max={1200} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

const BANDERA_TONO = { crit: "roja", warn: "amarilla", info: "azul" } as const;

function Anomalias() {
  const { lotes, retiros, socios, historial } = useStore();
  const mes = HOY.slice(0, 7);
  const porSocio = new Map<number, number>();
  const antes = new Map<number, number>();
  for (const r of retiros) {
    if (r.anulado) continue;
    if (r.fecha.startsWith(mes)) porSocio.set(r.socio, (porSocio.get(r.socio) ?? 0) + 1);
    else if (r.fecha >= "2026-08-01") antes.set(r.socio, (antes.get(r.socio) ?? 0) + 1);
  }
  const [raro] = [...porSocio.entries()]
    .map(([n, c]) => ({ n, c, prom: (antes.get(n) ?? 0) / 3 }))
    .filter((x) => x.prom > 0)
    .sort((a, b) => b.c / b.prom - a.c / a.prom);
  const socio = raro ? socios.find((s) => s.n === raro.n) : undefined;
  const malas = lotes.filter((l) => !merma(l).okEnv || !merma(l).okSeco);
  const luz = [100, 98, 101, 99, 102, 100, 118];
  const items: { tono: "crit" | "warn" | "info"; titulo: string; detalle: string; spark?: number[] }[] = [
    { tono: "warn", titulo: "Consumo de luz raro en la Sala 2", detalle: "Ayer gastó 18% más que su patrón de los viernes con las mismas horas de luz. Puede ser un balasto que falla.", spark: luz },
    ...malas.map((l) => {
      const m = merma(l);
      return { tono: "crit" as const, titulo: `Merma alta en el lote ${l.id}`, detalle: `Seco sobre húmedo ${fmt(m.seco ?? 0, 1)}% y se perdieron ${m.perdidaEnvasado} g al envasar (lo normal es menos de 3,5%).` };
    }),
    ...(raro && socio ? [{ tono: "info" as const, titulo: `${socio.nombre} (#${socio.n}) retira distinto`, detalle: `${raro.c} retiros este mes contra ${fmt(raro.prom, 1)} por mes de promedio. Puede ser normal: conviene preguntarle cómo está.` }] : []),
    { tono: "warn", titulo: "Humedad de la Sala 1 sube todas las tardes", detalle: "Entre las 15 y las 17 h pasa el objetivo. Se sugiere adelantar el deshumidificador 30 minutos.", spark: historial.s1?.h },
  ];
  return (
    <div className="card">
      <BlockHead titulo="Detección de anomalías" idea="Detección de anomalías" />
      <p className="muted small" style={{ marginTop: -4 }}>Avisa cuando algo se sale del patrón de siempre: consumo, mermas o retiros.</p>
      <div className={c.avisos}>
        {items.map((it, i) => (
          <div key={i} className={c.aviso}>
            <span className={c.avisoBandera}><Bandera tipo={BANDERA_TONO[it.tono]} size={22} /></span>
            <div className={c.avisoTexto}>
              <b>{it.titulo}</b>
              <span>{it.detalle}</span>
            </div>
            {it.spark && <div className={c.avisoSpark}><Spark values={it.spark} color={it.tono === "crit" ? "var(--crit)" : "var(--warn)"} height={30} /></div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function Simulador() {
  const { socios } = useStore();
  const [nuevos, setNuevos] = useState(0);
  const [salasExtra, setSalasExtra] = useState(0);
  const nov = FINANZAS_MESES[FINANZAS_MESES.length - 1];
  const base = socios.length;
  const total = base + nuevos;
  const consumo = nov.gramos / base;
  const demanda = total * consumo;
  const produccion = PROYECCION.reduce((a, p) => a + p.cosecha, 0) / 3 + salasExtra * 1150;
  const aportePorGramo = nov.aportes / nov.gramos;
  const gastos = totalGastos(nov) + salasExtra * 380000 + nuevos * 4000;
  const aportes = Math.min(demanda, produccion) * aportePorGramo;
  const cuota = Math.max(0, (gastos - aportes) / total);
  const balance = produccion - demanda;
  return (
    <div className="card">
      <BlockHead titulo="Simulador “qué pasa si”" idea="Simulador “qué pasa si”" />
      <p className="muted small" style={{ marginTop: -4 }}>Mové los controles y mirá el impacto en stock, costos y cuota. Costos de ejemplo.</p>
      <div className="grid g2">
        <div>
          <label htmlFor="sim-socios">Socios nuevos: <b className="mono">+{nuevos}</b> ({total} en total)</label>
          <input id="sim-socios" type="range" min={0} max={100} step={5} value={nuevos} onChange={(e) => setNuevos(+e.target.value)} />
        </div>
        <div>
          <label htmlFor="sim-salas">Salas de flora nuevas: <b className="mono">+{salasExtra}</b></label>
          <input id="sim-salas" type="range" min={0} max={2} step={1} value={salasExtra} onChange={(e) => setSalasExtra(+e.target.value)} />
        </div>
      </div>
      <div className={c.sim}>
        <div className={c.simCelda}>
          <span className="rotulo">Stock por mes</span>
          <b className={`numero ${c.simNum} ${balance < 0 ? "crit-text" : "ok-text"}`}>{balance < 0 ? "−" : "+"}{fmt(Math.abs(balance))} g</b>
          <span className="tiny muted">{fmt(produccion)} g producidos, {fmt(demanda)} g pedidos</span>
        </div>
        <div className={c.simCelda}>
          <span className="rotulo">Costo mensual</span>
          <b className={`numero ${c.simNum}`}>$ {fmt(gastos / 1e6, 2)} M</b>
          <span className="tiny muted">Hoy {money(totalGastos(nov))}</span>
        </div>
        <div className={c.simCelda}>
          <span className="rotulo">Cuota para cubrir costos</span>
          <b className={`numero ${c.simNum} ${cuota > CUOTA_MENSUAL ? "crit-text" : ""}`}>{money(cuota)}</b>
          <span className="tiny muted">Cuota actual {money(CUOTA_MENSUAL)}</span>
        </div>
      </div>
      <p className="small" style={{ margin: "12px 0 0" }}>
        {balance < 0
          ? `Con ${total} socios faltarían ${fmt(-balance)} g por mes. ${salasExtra < 2 ? "Sumá una sala de flora para cubrirlos." : "Hay que sumar más superficie o limitar las altas."}`
          : nuevos > 0
            ? `Con ${salasExtra} sala${salasExtra === 1 ? "" : "s"} nueva${salasExtra === 1 ? "" : "s"} alcanzan para ${total} socios y sobran ${fmt(balance)} g por mes.`
            : "Hoy la producción cubre la demanda del club."}
      </p>
    </div>
  );
}

function Clustering() {
  const { socios } = useStore();
  const gens = GENETICAS_DISPONIBLES;
  const cuenta = (o: string, g: GeneticaId) => socios.filter((s) => s.objetivo === o && s.fav[0] === g).length;
  const celdas = OBJETIVOS.flatMap((o) => gens.map((g) => ({ o, g: g.id, n: cuenta(o, g.id) })));
  const max = Math.max(...celdas.map((x) => x.n), 1);
  const top = [...celdas].sort((a, b) => b.n - a.n)[0];
  const [sel, setSel] = useState<{ o: string; g: GeneticaId }>({ o: top.o, g: top.g });
  const miembros = socios.filter((s) => s.objetivo === sel.o && s.fav[0] === sel.g);
  const cupoProm = miembros.length ? miembros.reduce((a, s) => a + s.cupo, 0) / miembros.length : 0;
  return (
    <div className="card">
      <BlockHead titulo="Clustering de socios" idea="Clustering de socios" />
      <p className="muted small" style={{ marginTop: -4 }}>Agrupa a los {socios.length} socios por objetivo y genética preferida. Tocá un grupo para ver quiénes son.</p>
      <div className="tablewrap">
        <div className={css.matrix} style={{ gridTemplateColumns: `110px repeat(${gens.length}, minmax(44px, 1fr))`, minWidth: 380 }}>
          <span />
          {gens.map((g) => <span key={g.id} className="tiny muted" style={{ textAlign: "center" }}><GenDot gen={g.id} />{g.nombre.split(" ")[0]}</span>)}
          {OBJETIVOS.map((o) => (
            <div key={o} style={{ display: "contents" }}>
              <span className="small">{o}</span>
              {gens.map((g) => {
                const n = cuenta(o, g.id);
                const d = n ? 14 + (n / max) * 26 : 6;
                const on = sel.o === o && sel.g === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => n && setSel({ o, g: g.id })}
                    aria-label={`${o} y ${g.nombre}: ${n} socios`}
                    style={{ background: "none", border: 0, padding: 2, height: 44, cursor: n ? "pointer" : "default" }}
                  >
                    <span className={css.bubble} style={{ width: d, height: d, background: n ? g.color : "var(--line)", color: tintaSobre(g.color), opacity: on || !n ? 1 : 0.55, outline: on ? "2px solid var(--fg)" : undefined, outlineOffset: 2 }}>{n > 1 ? n : ""}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="card flat mt">
        <div className="row between">
          <b>{sel.o} + {GEN[sel.g].nombre}</b>
          <Pill tone="info">{miembros.length} socios</Pill>
        </div>
        <div className="tiny muted" style={{ margin: "4px 0" }}>Cupo promedio {fmt(cupoProm)} g · {miembros.slice(0, 6).map((s) => s.nombre).join(", ")}{miembros.length > 6 ? "…" : ""}</div>
        <div className="small">
          Idea para este grupo: {sel.o === "Dormir mejor" ? "taller de rutina de descanso y aviso cuando entre Purple Punch, que ganó la votación." : sel.o === "Dolor crónico" ? "acompañamiento con el diario de bienestar y reserva prioritaria de Gorilla Glue." : sel.o === "Creatividad" || sel.o === "Ánimo" ? "aviso apenas entre la próxima cosecha de Amnesia Haze, que hoy es la que más falta." : "beneficio en la próxima cosecha de su genética favorita."}
        </div>
      </div>
    </div>
  );
}

function InformeSemanal() {
  const { lotes, salas, stock, toast } = useStore();
  const cuarentena = lotes.filter((l) => l.estado === "Cuarentena");
  const faltan = PROYECCION.filter((p) => p.cosecha < p.demanda * 3);
  const s1 = salas[0];
  const stockTot = Object.values(stock).reduce((a, b) => a + b, 0);
  return (
    <div className="card">
      <BlockHead titulo="Informe semanal" idea="Informe semanal en lenguaje simple" />
      <div className="stack small">
        <p style={{ margin: 0 }}><b>Qué pasó:</b> se envasaron {lotes.filter((l) => l.envasado && l.envasado >= "2026-11-21").length} lotes y hay {fmt(stockTot)} g listos para dispensar.</p>
        <p style={{ margin: 0 }}><b>Qué mejoró:</b> el rendimiento por planta subió a {APRENDIZAJE[APRENDIZAJE.length - 1].gPlanta} g, el mejor del año.</p>
        <p style={{ margin: 0 }}><b>Qué revisar:</b> {enRango(s1.h, s1.obj.h) ? "la Sala 1 ya está en rango de humedad" : `la Sala 1 está en ${s1.h}% de humedad`}{cuarentena.length ? `, el lote ${cuarentena.map((l) => l.id).join(" y ")} sigue en cuarentena` : ""}{faltan.length ? ` y hay que sembrar ${faltan.map((f) => GEN[f.gen].nombre).join(" y ")}` : ""}.</p>
      </div>
      <button type="button" className="btn ghost sm mt" onClick={() => toast("Informe enviado por WhatsApp a la comisión directiva")}>Enviar por WhatsApp</button>
      <div className="tiny muted" style={{ marginTop: 6 }}>Sale solo cada lunes a las 8.</div>
    </div>
  );
}

function IaAprende() {
  return (
    <IdeaCard idea="IA que aprende del cultivo" desc="Con cada ciclo ajusta la receta de clima y nutrición que mejor rinde en sus salas. Gramos por planta de los últimos ciclos:">
      <LineaChart values={APRENDIZAJE.map((a) => a.gPlanta)} labels={APRENDIZAJE.map((a) => a.ciclo)} color="var(--verde)" unit=" g" height={130} marcar={APRENDIZAJE.length - 1} />
      <div className="tiny muted">Último ajuste: {APRENDIZAJE[APRENDIZAJE.length - 1].ajuste.toLowerCase()} (+{APRENDIZAJE[APRENDIZAJE.length - 1].gPlanta - APRENDIZAJE[APRENDIZAJE.length - 2].gPlanta} g por planta).</div>
    </IdeaCard>
  );
}

function Anonimizados() {
  const { socios, toast, addAudit } = useStore();
  const con = socios.filter((s) => s.consentimientoDatos);
  const filas = con.slice(0, 4).map((s, i) => ({ id: `A-${String(i + 1).padStart(3, "0")}`, edad: `${Math.floor(s.edad / 10) * 10} a ${Math.floor(s.edad / 10) * 10 + 9}`, objetivo: s.objetivo, gen: GEN[s.fav[0]].nombre }));
  return (
    <IdeaCard idea="Datos anonimizados para investigación" desc={`Con consentimiento (${con.length} de ${socios.length} socios), el club comparte estadísticas sin nombres con universidades o médicos.`}>
      <div className="tablewrap">
        <table>
          <thead><tr><th>Código</th><th>Edad</th><th>Objetivo</th><th>Genética</th></tr></thead>
          <tbody>
            {filas.map((f) => <tr key={f.id}><td className="mono">{f.id}</td><td>{f.edad}</td><td>{f.objetivo}</td><td>{f.gen}</td></tr>)}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        className="btn ghost sm"
        style={{ alignSelf: "flex-start" }}
        onClick={() => {
          addAudit("Exportación anónima", `${con.length} registros sin nombre ni DNI para investigación`, true);
          toast(`Archivo anónimo listo: ${con.length} registros sin nombre ni DNI`);
        }}
      >
        Exportar CSV anónimo
      </button>
    </IdeaCard>
  );
}
