"use client";

// Pasaporte del lote: lo que ve quien escanea el QR del frasco. Pantalla suelta,
// mobile first, con la marca Holistic.

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { LoteTimeline, Sello } from "@/components/cultivo/piezas";
import { useOrigen } from "@/components/cultivo/useOrigen";
import { IdeaTag, QR, Radar } from "@/components/ui";
import { GEN, PROD, TERPENOS, planNutricion, type Lote } from "@/lib/data";
import { lineaDePlan, selloLote, similitudTerpenos } from "@/lib/data/cultivo";
import { fechaCorta, fmt, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import s from "./lote.module.css";

const NOMBRE_TERP: Record<string, string> = { mirceno: "Mirceno", limoneno: "Limoneno", cariofileno: "Cariofileno", pineno: "Pineno", linalool: "Linalool", terpinoleno: "Terpinoleno" };

export default function PasaporteLote() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(String(params?.id ?? "")).toUpperCase();
  const { lotes } = useStore();
  const lote = lotes.find((l) => l.id === id);

  return (
    <div className={`${s.page} oscuro oscuro-pagina`}>
      <div className={s.franjas} aria-hidden>
        <i style={{ background: "var(--verde)" }} /><i style={{ background: "var(--celeste)" }} /><i style={{ background: "var(--violeta)" }} /><i style={{ background: "var(--rosa)" }} />
      </div>
      <main className={s.wrap}>
        <div className={s.top}>
          <div className={s.marca}>Holistic<small>PASAPORTE DEL LOTE</small></div>
          <span className="demo-flag" style={{ margin: 0 }}>Datos de ejemplo</span>
        </div>
        {lote ? <Pasaporte lote={lote} /> : <NoEncontrado id={id} lotes={lotes} />}
        <p className={s.foot}>
          Club cannábico sin fines de lucro. Uso exclusivo de socios autorizados por REPROCANN (Ley 27.350).<br />
          Esta información es de registro y trazabilidad, no es consejo médico.
        </p>
      </main>
    </div>
  );
}

function NoEncontrado({ id, lotes }: { id: string; lotes: Lote[] }) {
  return (
    <div className={s.sec}>
      <h2>No encontramos ese lote</h2>
      <p className="small muted">El código <b className="mono">{id || "(vacío)"}</b> no corresponde a ningún lote del club. Revisá que el QR no esté dañado o consultá en la sede: si el frasco no tiene un lote válido, no lo uses.</p>
      <div className="tiny muted" style={{ marginBottom: 6 }}>Lotes de ejemplo:</div>
      <div className="chips">
        {lotes.map((l) => <Link key={l.id} href={`/lote/${l.id}`} className="chip" style={{ textDecoration: "none" }}>{l.id}</Link>)}
      </div>
    </div>
  );
}

function Pasaporte({ lote }: { lote: Lote }) {
  const origen = useOrigen();
  const g = GEN[lote.gen];
  const sello = selloLote(lote);
  const sim = similitudTerpenos(lote);
  const linea = lineaDePlan(lote.plan);
  const plan = planNutricion(linea, "fotoperiodica");
  const prods = [...new Set(plan.flatMap((w) => w.productos.map((p) => p.id)))];
  const curadoFin = lote.envasado ?? sumarDias(lote.cosecha, 20);

  return (
    <>
      <section className={s.hero} style={{ ["--gen" as string]: g.color }}>
        <div className="row between" style={{ gap: 6 }}><div className={s.kicker}>Lote {lote.id}</div><IdeaTag>Pasaporte del lote</IdeaTag></div>
        <div className={s.gen}>{g.nombre}</div>
        <div className={s.heroRow}>
          <div className="small">
            {g.tipo} · {g.terp}<br />
            <span className="muted">{g.efectos.join(" · ")}</span>
          </div>
          <Sello ok={sello.ok} size={92} />
        </div>
      </section>

      {lote.estado === "Cuarentena" && (
        <div className="alert crit"><div><b>Lote en revisión</b><span>{lote.motivoEstado} No lo uses hasta que el club lo libere. Si lo retiraste, acercalo a la sede.</span></div></div>
      )}
      {lote.estado === "En curado" && (
        <div className="alert info"><div><b>Lote en curado</b><span>{lote.motivoEstado ?? "Todavía no está disponible para dispensa."}</span></div></div>
      )}

      <section className={s.sec}>
        <h2>De la semilla al frasco</h2>
        <div className={s.facts}>
          <div className={s.fact}><span className="tiny muted">Siembra</span><b>{fechaCorta(lote.siembra)}</b></div>
          <div className={s.fact}><span className="tiny muted">Cosecha</span><b>{fechaCorta(lote.cosecha)}</b></div>
          <div className={s.fact}><span className="tiny muted">Secado y curado</span><b>{fechaCorta(lote.cosecha)} a {fechaCorta(curadoFin)}</b></div>
          <div className={s.fact}><span className="tiny muted">Envasado</span><b>{lote.envasado ? fechaCorta(lote.envasado) : "Pendiente"}</b></div>
          <div className={s.fact}><span className="tiny muted">Plantas</span><b>{lote.plantas}</b></div>
          <div className={s.fact}><span className="tiny muted">Cultivado en</span><b>{lote.sala}, indoor</b></div>
        </div>
      </section>

      <section className={s.sec}>
        <div className="row between" style={{ marginBottom: 10 }}><h2 style={{ margin: 0 }}>Análisis de laboratorio</h2><IdeaTag>Huella química de cada lote</IdeaTag></div>
        {lote.analisis ? (
          <>
            <div className={s.cann}>
              {([["THC", lote.analisis.thc], ["CBD", lote.analisis.cbd], ["CBG", lote.analisis.cbg], ["CBN", lote.analisis.cbn]] as const).map(([k, v]) => (
                <div key={k}><span className="tiny muted">{k}</span><b>{fmt(v, 1)}%</b></div>
              ))}
            </div>
            <div style={{ display: "grid", placeItems: "center", marginTop: 8 }}>
              <Radar
                size={270}
                color={g.color}
                axes={TERPENOS.map((t) => ({ label: NOMBRE_TERP[t], value: lote.analisis!.terpenos[t], max: 0.8 }))}
                compare={{ values: TERPENOS.map((t) => g.terpenos[t]), color: "#9a9f9b" }}
              />
            </div>
            <div className="legend" style={{ justifyContent: "center" }}>
              <span><i style={{ background: g.color }} />Este lote</span>
              <span><i style={{ background: "#9a9f9b" }} />Perfil típico de {g.nombre}</span>
            </div>
            <p className="small muted" style={{ textAlign: "center", margin: "8px 0 0" }}>
              Huella de terpenos: coincide en un {sim}% con el perfil de la genética. {lote.analisis.laboratorio}, {fechaCorta(lote.analisis.fecha)}.
            </p>
          </>
        ) : (
          <p className="small muted" style={{ margin: 0 }}>El análisis de este lote todavía está en curso. Aparece acá apenas lo carga el laboratorio.</p>
        )}
      </section>

      <section className={s.sec}>
        <h2>Nutrido con la Línea {linea} de Holistic</h2>
        <p className="small muted" style={{ marginTop: -4 }}>Este lote se alimentó semana a semana con el plan de nutrición Holistic. Así se usó cada producto:</p>
        <div className={s.prods}>
          {prods.map((p) => <span key={p} className={s.prod} style={{ background: PROD[p].color }}>{PROD[p].nombre}</span>)}
        </div>
        <div className={s.semanas} aria-label="Productos por semana">
          {plan.map((w) => (
            <i key={w.semana} title={`Semana ${w.semana}: ${w.productos.map((p) => PROD[p.id].nombre).join(" + ")}`}>
              {w.productos.map((p) => <span key={p.id} style={{ background: PROD[p.id].color }} />)}
            </i>
          ))}
        </div>
        <div className="row between tiny muted" style={{ marginTop: 4 }}><span>Semana 1</span><span>Semana {plan.length}</span></div>
        <div className="card hl" style={{ marginTop: 12, padding: 12 }}>
          <b className="small">¿Cultivás en casa?</b>
          <div className="small muted">Pedí el mismo plan de la Línea {linea} en el growshop Holistic y sumá Holistic Points con cada compra.</div>
        </div>
      </section>

      <section className={s.sec}>
        <div className="row between" style={{ alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 200px" }}>
            <h2>Sello de calidad Holistic</h2>
            <div style={{ margin: "-4px 0 8px" }}><IdeaTag>Sello de calidad Holistic</IdeaTag></div>
            <ul className="stack tight" style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {sello.criterios.map((c) => (
                <li key={c.texto} className="small"><span className={c.ok ? s.ok : s.crit}>{c.ok ? "✓" : "✕"}</span> {c.texto}</li>
              ))}
            </ul>
          </div>
          <Sello ok={sello.ok} size={86} />
        </div>
      </section>

      <VerificarPrecinto lote={lote} />

      <section className={s.sec}>
        <div className="row between" style={{ marginBottom: 10 }}><h2 style={{ margin: 0 }}>Línea de tiempo</h2><IdeaTag>Línea de tiempo de semilla a socio</IdeaTag></div>
        <LoteTimeline eventos={lote.eventos} />
      </section>

      <section className={s.sec} style={{ textAlign: "center" }}>
        <h2>Compartí este pasaporte</h2>
        <QR value={`${origen}/lote/${lote.id}`} size={150} />
        <div className="tiny muted mono" style={{ marginTop: 6, wordBreak: "break-all" }}>{origen}/lote/{lote.id}</div>
      </section>
    </>
  );
}

function VerificarPrecinto({ lote }: { lote: Lote }) {
  const [num, setNum] = useState("");
  const [res, setRes] = useState<boolean | null>(null);
  if (lote.precinto === "—") return null;
  return (
    <section className={s.sec}>
      <div className="row between" style={{ marginBottom: 10 }}><h2 style={{ margin: 0 }}>Verificá tu precinto</h2><IdeaTag>Precinto de seguridad</IdeaTag></div>
      <p className="small muted" style={{ marginTop: -4 }}>Escribí el número que trae el precinto de tu frasco. Si no coincide, el frasco no es original.</p>
      <form
        className="row nowrap"
        onSubmit={(e) => {
          e.preventDefault();
          setRes(num.trim().toUpperCase() === lote.precinto);
        }}
      >
        <input type="text" inputMode="text" placeholder="HC-000000" value={num} onChange={(e) => { setNum(e.target.value); setRes(null); }} aria-label="Número de precinto" />
        <button type="submit" className="btn green">Verificar</button>
      </form>
      <button type="button" className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => { setNum(lote.precinto); setRes(true); }}>Probar con el del frasco de ejemplo</button>
      {res === true && <div className="alert ok" style={{ marginTop: 10 }}><div><b>Precinto original</b><span>{lote.precinto} es del lote {lote.id}.</span></div></div>}
      {res === false && <div className="alert crit" style={{ marginTop: 10 }}><div><b>No coincide</b><span>Ese número no corresponde a este lote. No uses el frasco y avisá en la sede.</span></div></div>}
    </section>
  );
}
