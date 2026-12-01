"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { Bandera, CajaCambios, NOMBRE_MARCHA, marchaDeSala, type Marcha } from "@/components/carrera";
import { Calendario } from "@/components/cultivo/Calendario";
import { DiagnosticoFoto, Timelapse } from "@/components/cultivo/Diagnostico";
import { Gemelo } from "@/components/cultivo/Gemelo";
import { BlockHead, IdeaCard, LoteTimeline, css } from "@/components/cultivo/piezas";
import { Instrumento, RelojSensor, Tablero } from "@/components/cultivo/Tablero";
import { BarraLiquida, Liquido, Odometro, Reloj } from "@/components/marca2/Instrumentos";
import { Bar, GenDot, GenTag, PageHead, Spark, Toggle } from "@/components/ui";
import { DISPOSITIVOS, EQUIPO, GEN, enRango, vpd, type Sala } from "@/lib/data";
import { CLIMA_LOTE, GENETICAS_CON_RECETA, MADRES, PRONOSTICO, RECETAS, merma } from "@/lib/data/cultivo";
import { clamp, fechaCorta, fechaDiaMes, fmt, sumarDias } from "@/lib/format";
import { salaEnAlerta, useStore } from "@/lib/store";
import s from "./salas.module.css";

const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const diaSemana = (f: string) => DIAS[new Date(f + "T12:00:00").getDay()];

// Cuatro colores de línea = cuatro partes del plan (punto muerto: el verde de la etiqueta).
const LINEA: Record<Marcha, string> = { 0: "var(--etiqueta)", 1: "var(--verde)", 2: "var(--celeste)", 3: "var(--violeta)", 4: "var(--rosa)" };
const corto = (x: Sala) => x.nombre.split(" · ")[0];
const escVpd = (v: number) => clamp((v - 0.3) / 1.7, 0, 1);

export default function CultivoPage() {
  const { salas } = useStore();
  const plantas = salas.reduce((a, x) => a + x.plantas.length, 0);
  const conObs = salas.reduce((a, x) => a + x.plantas.filter((p) => p.estado === "warn").length, 0);
  const alerta = salas.filter(salaEnAlerta);
  const s1 = salas[0];
  const v1 = vpd(s1.t, s1.h);
  const faltan = s1.semanasTotal - s1.semana;
  const maxPlantas = Math.max(...salas.map((x) => x.plantas.length), 1);

  return (
    <>
      <PageHead
        fase="Cultivo · salas en vivo"
        titulo="Salas y cultivo"
        lead="Los sensores se actualizan solos cada pocos segundos. Desde acá ves el clima, prendés equipos, movés plantas en el plano y armás el calendario del ciclo con el plan Holistic."
      >
        <Link href="/automatizacion" className="btn ghost sm">Reglas y automatización</Link>
      </PageHead>

      {/* ---------- Tablero: los cuatro números del cultivo como instrumentos ---------- */}
      <Tablero label="Indicadores del cultivo">
        <Instrumento
          i={0}
          rotulo="Plantas en las salas"
          valor={<Odometro valor={plantas} />}
          indicador={
            <Liquido
              alto={46}
              items={salas.filter((x) => x.plantas.length > 0).map((x) => ({ id: x.id, valor: x.plantas.length / maxPlantas, color: LINEA[marchaDeSala(x)], titulo: `${x.nombre}: ${x.plantas.length} plantas` }))}
            />
          }
          detalle={`${conObs} con observación`}
          tono={conObs ? "warn" : undefined}
        />
        <Instrumento
          i={1}
          rotulo="Salas en rango"
          valor={<><Odometro valor={salas.length - alerta.length} /><small>de {salas.length}</small></>}
          indicador={
            <span className={s.salasMini}>
              {salas.map((x) => (
                <span key={x.id} className={salaEnAlerta(x) ? s.miniWarn : s.miniOk}>
                  <Bandera tipo={salaEnAlerta(x) ? "amarilla" : "verde"} size={13} />
                  {corto(x).replace("Sala ", "S")}
                </span>
              ))}
            </span>
          }
          detalle={alerta.length ? `${alerta.map(corto).join(", ")} con alerta` : "Todo en orden"}
          tono={alerta.length ? "warn" : undefined}
        />
        <Instrumento
          i={2}
          rotulo="VPD Sala 1 (flora)"
          valor={<Odometro valor={v1} dec={2} suf="kPa" />}
          indicador={
            <span className={s.relojMini} aria-hidden="true">
              <Reloj valor={escVpd(v1)} zona={[escVpd(s1.obj.vpd[0]), escVpd(s1.obj.vpd[1])]} etiqueta="VPD de la Sala 1" alerta={!enRango(v1, s1.obj.vpd)} />
            </span>
          }
          detalle={`Objetivo ${fmt(s1.obj.vpd[0], 1)} a ${fmt(s1.obj.vpd[1], 1)} kPa`}
          tono={enRango(v1, s1.obj.vpd) ? undefined : "warn"}
        />
        <Instrumento
          i={3}
          rotulo="Próxima cosecha"
          valor={fechaDiaMes(sumarDias("2026-11-28", faltan * 7))}
          indicador={
            <span className={s.ciclo}>
              <BarraLiquida valor={s1.semana / s1.semanasTotal} color={LINEA[marchaDeSala(s1)]} titulo={`Ciclo de la Sala 1: semana ${s1.semana} de ${s1.semanasTotal}`} />
              <small>sem. {s1.semana}/{s1.semanasTotal}</small>
            </span>
          }
          detalle={`Sala 1, en ${faltan} semanas`}
        />
      </Tablero>

      {/* ---------- Salas en vivo: relojes de los sensores y caja de cambios ---------- */}
      <section className={s.salas} aria-label="Salas en vivo">
        {salas.map((x, i) => <SalaVivo key={x.id} sala={x} i={i} />)}
      </section>

      <div className="mt"><Gemelo /></div>
      <div className="mt"><Calendario /></div>

      <div className="grid g2 mt">
        <DiagnosticoFoto />
        <Timelapse />
      </div>

      <h2 className="mt2">Más herramientas del cultivo</h2>
      <div className="grid g3">
        <BancoMadres />
        <Recetas />
        <ModoExterior />
      </div>
      <div className="grid g2 mt">
        <Comparador />
        <LibroCultivo />
      </div>
    </>
  );
}

/** Una sala como etiqueta: relojes de temperatura, humedad y VPD (zona verde = objetivo de
 *  la etapa), la caja de cambios con la parte del plan, telemetría y equipos. */
function SalaVivo({ sala, i }: { sala: Sala; i: number }) {
  const { historial, toggleDevice } = useStore();
  const v = vpd(sala.t, sala.h);
  const resp = EQUIPO.find((p) => p.id === sala.responsable);
  const alerta = salaEnAlerta(sala);
  const h = historial[sala.id];
  const marcha = marchaDeSala(sala);
  const [nombre, tipo] = sala.nombre.split(" · ");
  const parte = NOMBRE_MARCHA[marcha].split(" · ")[1];
  const telemetria: { lab: string; val: string; ok: boolean }[] = [{ lab: "CO₂", val: `${sala.co2} ppm`, ok: true }];
  if (sala.etapa !== "Secado") {
    telemetria.push(
      { lab: "pH", val: fmt(sala.ph, 1), ok: true },
      { lab: "EC", val: fmt(sala.ec, 1), ok: true },
      { lab: "Sustrato", val: `${fmt(sala.sustrato, 0)} %`, ok: sala.sustrato >= 35 },
    );
  }
  return (
    <article className={`etq ${s.sala} ${alerta ? s.salaAlerta : ""}`} style={{ "--linea": LINEA[marcha], animationDelay: `${i * 80}ms` } as CSSProperties}>
      <header className={s.salaHead}>
        <div className={s.salaNombre}>
          <span className="rotulo">{tipo} · {sala.plan}</span>
          <h2>{nombre}</h2>
          <span className={s.salaDetalle}>{sala.detalleEtapa} · Responsable: {resp?.nombre}</span>
        </div>
        <span className={s.salaEstado}>
          <Bandera tipo={alerta ? "amarilla" : "verde"} size={18} />
          {alerta ? "Alerta" : "Normal"}
        </span>
      </header>

      <div className={s.salaTablero}>
        <div className={s.relojes}>
          <RelojSensor etiqueta="Temperatura" valor={sala.t} escala={[14, 32]} rango={sala.obj.t} texto={`${fmt(sala.t, 1)} °C`} objetivo={`${sala.obj.t[0]} a ${sala.obj.t[1]} °C`} />
          <RelojSensor etiqueta="Humedad" valor={sala.h} escala={[30, 90]} rango={sala.obj.h} texto={`${sala.h} %`} objetivo={`${sala.obj.h[0]} a ${sala.obj.h[1]} %`} />
          <RelojSensor etiqueta="VPD" valor={v} escala={[0.3, 2]} rango={sala.obj.vpd} texto={`${fmt(v, 2)} kPa`} objetivo={`${fmt(sala.obj.vpd[0], 1)} a ${fmt(sala.obj.vpd[1], 1)}`} />
        </div>
        <div className={s.cambio}>
          <CajaCambios marcha={marcha} size={66} />
          <span className={s.cambioTxt}>
            <b>{marcha === 0 ? "Punto muerto" : `Parte ${marcha}`}</b>
            <span>{parte}</span>
          </span>
        </div>
      </div>

      <div className={s.telemetria}>
        {telemetria.map((x) => (
          <span key={x.lab} className={x.ok ? "" : s.alto}><small>{x.lab}</small>{x.val}</span>
        ))}
      </div>

      <div className={s.sparks}>
        <div>
          <div className="rotulo">Temperatura, últimas lecturas</div>
          <Spark values={h?.t ?? []} color="#d06a2a" band={sala.obj.t} height={34} />
        </div>
        <div>
          <div className="rotulo">Humedad, últimas lecturas</div>
          <Spark values={h?.h ?? []} color={enRango(sala.h, sala.obj.h) ? "var(--celeste)" : "var(--warn)"} band={sala.obj.h} height={34} />
        </div>
      </div>

      <div className={s.equipos}>
        {DISPOSITIVOS.map((d) => (
          <div key={d.id} className={`${s.equipo} ${sala.dev[d.id] ? s.equipoOn : ""}`}>
            <span className={s.equipoNombre}>
              <i aria-hidden="true" />
              {d.nombre}
              <small>{fmt(d.watts)} W</small>
            </span>
            <Toggle on={sala.dev[d.id]} onClick={() => toggleDevice(sala.id, d.id)} label={`${d.nombre} de ${sala.nombre}`} />
          </div>
        ))}
      </div>
    </article>
  );
}

function BancoMadres() {
  return (
    <IdeaCard idea="Banco de madres y esquejes" desc="Cuántos esquejes salen de cada madre, cuál prende mejor y cuándo conviene renovarla.">
      <div className="stack tight">
        {MADRES.map((m) => {
          const renovar = m.edadDias > 240 || m.prendimiento < 80;
          return (
            <div key={m.id}>
              <div className="row between small">
                <span><GenDot gen={m.gen} /><b className="mono">{m.id}</b> <span className="muted">{m.esquejes} esquejes</span></span>
                <span className={renovar ? "warn-text" : "muted"}>{m.prendimiento}% prende</span>
              </div>
              <Bar value={m.prendimiento} color={renovar ? "var(--warn)" : GEN[m.gen].color} />
              {renovar && <div className="tiny warn-text">Renovar: {m.edadDias} días y prende menos que el resto</div>}
            </div>
          );
        })}
      </div>
    </IdeaCard>
  );
}

function Recetas() {
  const [g, setG] = useState<(typeof GENETICAS_CON_RECETA)[number]["id"]>("gorilla");
  const r = RECETAS[g];
  const filas: [string, string][] = [
    ["Luz en vegetativo", `${r.luzVege} µmol`],
    ["Luz en flora", `${r.luzFlora} µmol`],
    ["Días de flora", `${r.diasFlora}`],
    ["Línea Holistic", `Línea ${r.linea}`],
    ["EC máxima", fmt(r.ecMax, 1)],
    ["VPD en flora", `${r.vpdFlora} kPa`],
  ];
  return (
    <IdeaCard idea="Recetas de cultivo por genética" desc="Cada genética guarda la receta que mejor rindió en las cosechas del club.">
      <div className="chips">
        {GENETICAS_CON_RECETA.map((x) => (
          <button key={x.id} type="button" className={`chip ${g === x.id ? "on" : ""}`} onClick={() => setG(x.id)}>{x.nombre}</button>
        ))}
      </div>
      <div className="grid g2" style={{ gap: 6 }}>
        {filas.map(([a, b]) => (
          <div key={a} className="card flat" style={{ padding: "6px 10px" }}>
            <div className="tiny muted">{a}</div>
            <b className="mono small">{b}</b>
          </div>
        ))}
      </div>
      <div className="tiny muted">Basada en {r.ciclos} cosechas. {r.nota}</div>
    </IdeaCard>
  );
}

function ModoExterior() {
  const alertas = PRONOSTICO.filter((d) => d.alerta);
  return (
    <IdeaCard idea="Modo exterior" desc="Para el cultivo al aire libre: pronóstico integrado, alertas de helada o granizo y fecha óptima de cosecha según la latitud. Pronóstico de ejemplo.">
      <div className={css.dias}>
        {PRONOSTICO.map((d) => (
          <div key={d.fecha} className={`${css.dia} ${d.alerta ? css.alerta : ""}`}>
            <div className="tiny muted">{diaSemana(d.fecha)}</div>
            <div className="mono small">{d.max}°</div>
            <div className={`mono tiny ${d.min <= 3 ? "info-text" : "muted"}`}>{d.min}°</div>
            {d.lluvia > 0 && <div className="tiny info-text">{d.lluvia} mm</div>}
            {d.alerta && <div className="tiny crit-text">{d.alerta}</div>}
          </div>
        ))}
      </div>
      <div className="stack tight small">
        {alertas.map((a) => (
          <div key={a.fecha} className="crit-text">
            {diaSemana(a.fecha)} {fechaDiaMes(a.fecha)}: {a.alerta === "Granizo" ? "cubrir con malla antigranizo" : a.alerta === "Helada" ? `mínima de ${a.min} °C, tapar las macetas a la noche` : "atar las ramas y revisar el drenaje"}
          </div>
        ))}
        <div className="muted tiny">Latitud de ejemplo −31,4°: cosecha óptima de las fotoperiódicas entre el 5 y el 20 de abril.</div>
      </div>
    </IdeaCard>
  );
}

function Comparador() {
  const { lotes } = useStore();
  const cerrados = lotes.filter((l) => l.pesoSeco > 0);
  const [a, setA] = useState("L-2608-CR");
  const [b, setB] = useState("L-2610-CR");
  const la = cerrados.find((l) => l.id === a) ?? cerrados[0];
  const lb = cerrados.find((l) => l.id === b) ?? cerrados[1];
  const fila = (l: typeof la) => {
    const c = CLIMA_LOTE[l.id];
    const m = merma(l);
    return { t: c.t, h: c.h, vpd: c.vpd, luz: c.luz, gpp: l.pesoSeco / l.plantas, thc: l.analisis?.thc ?? 0, seco: m.seco ?? 0, plan: l.plan };
  };
  const A = fila(la);
  const B = fila(lb);
  const filas: { lab: string; a: string; b: string; mejor?: "a" | "b" }[] = [
    { lab: "Temperatura media", a: `${fmt(A.t, 1)} °C`, b: `${fmt(B.t, 1)} °C` },
    { lab: "Humedad media", a: `${A.h}%`, b: `${B.h}%`, mejor: A.h === B.h ? undefined : Math.abs(A.h - 52) < Math.abs(B.h - 52) ? "a" : "b" },
    { lab: "VPD medio", a: `${fmt(A.vpd, 2)} kPa`, b: `${fmt(B.vpd, 2)} kPa` },
    { lab: "Luz en flora", a: `${A.luz} µmol`, b: `${B.luz} µmol` },
    { lab: "Nutrición", a: A.plan, b: B.plan },
    { lab: "Rendimiento por planta", a: `${fmt(A.gpp, 0)} g`, b: `${fmt(B.gpp, 0)} g`, mejor: A.gpp === B.gpp ? undefined : A.gpp > B.gpp ? "a" : "b" },
    { lab: "THC", a: A.thc ? `${fmt(A.thc, 1)}%` : "Sin análisis", b: B.thc ? `${fmt(B.thc, 1)}%` : "Sin análisis", mejor: A.thc === B.thc ? undefined : A.thc > B.thc ? "a" : "b" },
    { lab: "Seco sobre húmedo", a: `${fmt(A.seco, 1)}%`, b: `${fmt(B.seco, 1)}%` },
  ];
  return (
    <div className="card">
      <BlockHead titulo="Comparador de ciclos" idea="Comparador de ciclos" />
      <div className="grid g2" style={{ gap: 8 }}>
        {[[a, setA], [b, setB]].map(([v, set], i) => (
          <select key={i} value={v as string} onChange={(e) => (set as (x: string) => void)(e.target.value)} aria-label={`Cosecha ${i + 1}`}>
            {cerrados.map((l) => <option key={l.id} value={l.id}>{l.id} · {GEN[l.gen].nombre}</option>)}
          </select>
        ))}
      </div>
      <div className="tablewrap mt">
        <table>
          <thead><tr><th></th><th>{la.id}</th><th>{lb.id}</th></tr></thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.lab}>
                <td className="muted small">{f.lab}</td>
                <td className={f.mejor === "a" ? "ok-text" : ""}>{f.a}</td>
                <td className={f.mejor === "b" ? "ok-text" : ""}>{f.b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted" style={{ marginTop: 10, marginBottom: 0 }}>
        Qué cambió: {A.luz !== B.luz ? `${lb.id} tuvo ${Math.abs(B.luz - A.luz)} µmol ${B.luz > A.luz ? "más" : "menos"} de luz en flora. ` : ""}
        {Math.abs(A.h - B.h) >= 2 ? `La humedad media fue ${Math.abs(A.h - B.h)} puntos ${B.h < A.h ? "más baja" : "más alta"}. ` : ""}
        El rendimiento {B.gpp >= A.gpp ? "subió" : "bajó"} {fmt(Math.abs(B.gpp - A.gpp), 0)} g por planta.
      </p>
    </div>
  );
}

function LibroCultivo() {
  const { lotes, toast, addAudit } = useStore();
  const [id, setId] = useState("L-2610-GG");
  const l = lotes.find((x) => x.id === id) ?? lotes[0];
  const c = CLIMA_LOTE[l.id];
  const semanas = Math.round((Date.parse(l.cosecha) - Date.parse(l.siembra)) / (7 * 864e5));
  const extra = [
    { fecha: sumarDias(l.siembra, 49), paso: "Diario automático", detalle: `Semana 7: ${fmt(c.t, 1)} °C y ${c.h}% de humedad de media, 9 riegos con ${l.plan}`, responsable: "Sistema" },
    { fecha: sumarDias(l.siembra, 77), paso: "Diario automático", detalle: `Semana 11: VPD medio ${fmt(c.vpd, 2)} kPa, CO2 ${c.co2} ppm, sin alertas abiertas`, responsable: "Sistema" },
  ];
  return (
    <div className="card">
      <BlockHead titulo="Libro de cultivo del lote" idea="Libro de cultivo de cada lote" />
      <div className="row nowrap" style={{ marginBottom: 12 }}>
        <select value={id} onChange={(e) => setId(e.target.value)} aria-label="Lote">
          {lotes.map((x) => <option key={x.id} value={x.id}>{x.id} · {GEN[x.gen].nombre}</option>)}
        </select>
        <button
          type="button"
          className="btn ghost sm"
          onClick={() => {
            addAudit("Libro de cultivo", `Exportado el libro del lote ${l.id}`);
            toast(`Libro de cultivo de ${l.id} listo en PDF para auditoría`);
          }}
        >
          Exportar PDF
        </button>
      </div>
      <div className="row small" style={{ marginBottom: 10, gap: 6 }}>
        <GenTag gen={l.gen} /> <span className="muted">{l.plantas} plantas · {semanas} semanas · {fechaCorta(l.siembra)} a {fechaCorta(l.cosecha)}</span>
      </div>
      <div className={css.scroll} style={{ maxHeight: 300 }}>
        <LoteTimeline eventos={l.eventos} extra={extra} />
      </div>
    </div>
  );
}
