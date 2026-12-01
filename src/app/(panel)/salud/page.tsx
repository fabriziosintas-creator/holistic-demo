"use client";

import { useState } from "react";
import { DiarioForm, CARAS } from "@/components/club/compartidos";
import { SocioSelect, hojaCss, imprimirHoja, tintaGen } from "@/components/club/piezas";
import { marcarEnviado, setClub, useClub } from "@/components/club/useClub";
import { AlertBox, IdeaTag, Kpi, PageHead, Pill, QR, Spark, Toggle } from "@/components/ui";
import { GEN, GENETICAS_DISPONIBLES, OBJETIVOS, type GeneticaId, type Objetivo, type Socio } from "@/lib/data";
import {
  K_ANONIMATO, MEDICACIONES, MEDICOS, PASOS_PRINCIPIANTE, diarioBase, eligenMismoObjetivo, estadisticasBienestar, firma, primerNombre,
  type EntradaDiario,
} from "@/lib/data/club";
import { HOY, dias, fechaCorta, fechaDiaMes, fmt, horaAhora, mesNombre, seeded } from "@/lib/format";
import { useStore } from "@/lib/store";
import css from "./salud.module.css";

const STATS = estadisticasBienestar();

function useDiario(s: Socio): EntradaDiario[] {
  const club = useClub();
  if (club.borrados.includes(s.n)) return [];
  return [...club.diario.filter((e) => e.socio === s.n), ...diarioBase(s)];
}

export default function SaludPage() {
  const st = useStore();
  const [n, setN] = useState(1023);
  const [meds, setMeds] = useState<Record<number, string[]>>({ 1123: ["presion"], 1062: ["analg"] });
  const s = st.socio(n) ?? st.socios[0];
  const misMeds = meds[s.n] ?? [];
  const toggleMed = (id: string) => setMeds((m) => ({ ...m, [s.n]: (m[s.n] ?? []).includes(id) ? (m[s.n] ?? []).filter((x) => x !== id) : [...(m[s.n] ?? []), id] }));

  return (
    <>
      <PageHead fase="Club · salud y bienestar" titulo="Salud y bienestar" lead="Registro y acompañamiento de cada socio, con datos propios del club. Elegí un socio para ver su diario, su informe y sus recordatorios.">
        <SocioSelect value={s.n} onChange={setN} label="" style={{ minWidth: 220 }} />
      </PageHead>

      <div className={css.aviso} role="note">
        <span className={css.avisoIcono}>i</span>
        <div>
          <b>Esto es registro y acompañamiento, no consejo médico.</b>
          <span> El sistema no diagnostica ni indica dosis: ayuda a que cada socio registre cómo le va y lo lleve a su médico. Los datos de salud son sensibles (Ley 25.326): se guardan cifrados, solo los ve quien el socio autoriza y cada consulta queda registrada.</span>
        </div>
      </div>

      <div className="grid g2 mt">
        <DiarioCard key={`d${s.n}`} s={s} />
        <EstadisticasDiario />
      </div>

      <InformeMedico s={s} meds={misMeds} />

      <div className="grid g3 mt">
        <Medicos s={s} />
        <Recordatorios key={`r${s.n}`} s={s} />
        <Interacciones s={s} meds={misMeds} onToggle={toggleMed} />
      </div>

      <div className="grid g2 mt">
        <PerfilObjetivo inicial={s.objetivo} />
        <Principiantes />
      </div>

      <div className="grid g3 mt">
        <Privacidad s={s} />
        <EstadisticasClub />
        <Investigacion />
      </div>
    </>
  );
}

/** Barras con un decimal (promedios de 1 a 5). */
function BarrasDec({ rows }: { rows: { label: string; value: number; color: string; note?: string }[] }) {
  return (
    <div className="stack tight">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="row between small" style={{ marginBottom: 3 }}>
            <span>{r.label}</span>
            <span className="mono">{r.value.toFixed(1)}<span className="muted"> / 5{r.note ? ` · ${r.note}` : ""}</span></span>
          </div>
          <div className="bar" style={{ height: 6 }}><i style={{ width: `${(r.value / 5) * 100}%`, background: r.color }} /></div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Diario de bienestar ---------------- */

function DiarioCard({ s }: { s: Socio }) {
  const entradas = useDiario(s);
  const crono = [...entradas].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const porGen = new Map<GeneticaId, number[]>();
  for (const e of entradas) porGen.set(e.gen, [...(porGen.get(e.gen) ?? []), e.objetivo]);
  const filas = [...porGen].map(([gen, v]) => ({ gen, prom: v.reduce((a, b) => a + b, 0) / v.length, n: v.length })).sort((a, b) => b.prom - a.prom);
  return (
    <div className="card hl">
      <div className="card-head">
        <h2>Diario de bienestar</h2>
        <IdeaTag>Diario de bienestar</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>{s.nombre} registra en segundos cómo le fue con cada flor. Con el tiempo ve qué le funciona mejor para «{s.objetivo.toLowerCase()}».</p>
      {entradas.length > 0 ? (
        <div className="grid g2" style={{ gap: 12 }}>
          <div className="card flat">
            <div className="tiny muted">Cómo le fue con su objetivo (1 a 5)</div>
            <Spark values={crono.map((e) => e.objetivo)} color="#258a4e" height={64} min={1} max={5} />
            <div className="row between tiny muted"><span>{fechaDiaMes(crono[0].fecha)}</span><span>{fechaDiaMes(crono[crono.length - 1].fecha)}</span></div>
          </div>
          <div className="card flat">
            <div className="tiny muted" style={{ marginBottom: 6 }}>Con qué le fue mejor</div>
            <BarrasDec rows={filas.map((f) => ({ label: GEN[f.gen].nombre, value: f.prom, color: GEN[f.gen].color, note: `${f.n} reg.` }))} />
          </div>
        </div>
      ) : (
        <div className="empty">{s.nombre} borró sus datos de salud o todavía no registró nada.</div>
      )}
      <div className="grid g2 mt" style={{ gap: 12 }}>
        <div className="card flat">
          <div className="small" style={{ marginBottom: 8 }}><b>Registrar como {primerNombre(s.nombre)}</b></div>
          <DiarioForm socio={s} />
        </div>
        <div className="stack tight">
          <div className="small muted">Últimos registros</div>
          {entradas.slice(0, 5).map((e) => (
            <div key={e.id} className={css.entrada}>
              <span style={{ fontSize: 20 }}>{CARAS[e.objetivo - 1] ?? "😐"}</span>
              <span style={{ minWidth: 0 }}>
                <b className="small" style={{ color: tintaGen(GEN[e.gen].color) }}>{GEN[e.gen].nombre}</b> <span className="tiny muted">· {e.fecha === HOY ? "hoy" : fechaDiaMes(e.fecha)}</span>
                <span className="tiny muted" style={{ display: "block" }}>Descanso {e.descanso}/5 · dolor {e.dolor}/10 · ánimo {e.animo}/5{e.nota ? ` · ${e.nota}` : ""}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function EstadisticasDiario() {
  const club = useClub();
  const total = STATS.reduce((a, x) => a + x.n, 0) + club.diario.length;
  const color = (v: number) => `color-mix(in srgb, var(--verde) ${Math.round(((v - 2) / 3) * 85)}%, var(--panel-2))`;
  return (
    <div className="card">
      <div className="card-head">
        <h2>Qué le sirve a cada objetivo</h2>
        <IdeaTag>Diario de bienestar</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>Estadística anónima de {fmt(total)} registros del diario de socios que dieron su consentimiento. Mejora percibida de 1 a 5.</p>
      <div className="tablewrap">
        <table className={css.heat}>
          <thead>
            <tr><th>Objetivo</th>{GENETICAS_DISPONIBLES.map((g) => <th key={g.id} style={{ color: tintaGen(g.color) }}>{g.nombre.split(" ")[0]}</th>)}</tr>
          </thead>
          <tbody>
            {OBJETIVOS.map((o) => (
              <tr key={o}>
                <td className="small">{o}</td>
                {GENETICAS_DISPONIBLES.map((g) => {
                  const x = STATS.find((y) => y.objetivo === o && y.gen === g.id)!;
                  const ok = x.n >= K_ANONIMATO;
                  return (
                    <td key={g.id} title={ok ? `${x.mejora} de 5, ${x.n} registros` : `Menos de ${K_ANONIMATO} registros: no se muestra`}>
                      {ok ? <span className={css.celda} style={{ background: color(x.mejora) }}><b>{x.mejora.toFixed(1)}</b><small>{x.n}</small></span> : <span className={css.celda}><small className="muted">—</small></span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row between tiny muted" style={{ marginTop: 8 }}>
        <span>Cada celda: promedio y cantidad de registros.</span>
        <span>«—»: menos de {K_ANONIMATO} registros, no se muestra para cuidar el anonimato.</span>
      </div>
    </div>
  );
}

/* ---------------- Informe para el médico ---------------- */

function InformeMedico({ s, meds }: { s: Socio; meds: string[] }) {
  const st = useStore();
  const [incluir, setIncluir] = useState({ retiros: true, diario: true, meds: true });
  const entradas = useDiario(s);
  const retiros = st.retiros.filter((r) => r.socio === s.n && !r.anulado);
  const porGen = GENETICAS_DISPONIBLES.map((g) => {
    const rs = retiros.filter((r) => r.gen === g.id);
    const ds = entradas.filter((e) => e.gen === g.id);
    return { g, gramos: rs.reduce((a, r) => a + r.gramos, 0), veces: rs.length, prom: ds.length ? ds.reduce((a, e) => a + e.objetivo, 0) / ds.length : null, nd: ds.length };
  }).filter((x) => x.gramos > 0 || x.nd > 0);
  const meses = ["2026-08", "2026-09", "2026-10", "2026-11"].map((m) => ({ m, g: retiros.filter((r) => r.fecha.startsWith(m)).reduce((a, r) => a + r.gramos, 0) }));
  const crono = [...entradas].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const huella = firma(`${s.n}|informe|${HOY}|${entradas.length}|${retiros.length}`);
  const h = hojaCss;
  return (
    <div className="card mt">
      <div className="card-head">
        <h2>Informe para el médico</h2>
        <IdeaTag>Informe para el médico</IdeaTag>
      </div>
      <div className="row between" style={{ marginBottom: 12 }}>
        <div className="row">
          <span className="small muted">Incluir:</span>
          {([["retiros", "Historial de genéticas"], ["diario", "Diario de bienestar"], ["meds", "Medicación declarada"]] as const).map(([k, l]) => (
            <button key={k} type="button" className={`chip ${incluir[k] ? "on" : ""}`} onClick={() => setIncluir((x) => ({ ...x, [k]: !x[k] }))}>{incluir[k] ? "✓ " : ""}{l}</button>
          ))}
        </div>
        <div className="row">
          <button type="button" className="btn ghost sm" onClick={() => { st.addAudit("Informe médico", `${s.nombre} (#${s.n}) envió su informe a su médico por mail`, true); st.toast(`Informe de ${s.nombre} enviado por mail a su médico (PDF firmado)`); }}>Enviar al médico</button>
          <button type="button" className="btn green sm" onClick={imprimirHoja}>Imprimir o guardar PDF</button>
        </div>
      </div>
      <div className={h.hoja}>
        <div className={h.hojaHead}>
          <div>
            <div className={h.hojaMarca}>HOLISTIC CLUB</div>
            <div className={h.hojaMuted}>Informe para el profesional tratante · generado por el socio</div>
            <div style={{ marginTop: 6, fontWeight: 700, fontSize: 15 }}>{s.nombre} · socio N° {s.n}</div>
            <div className={h.hojaMuted}>Período: agosto a noviembre de 2026 · emitido el {fechaCorta(HOY)} · datos de ejemplo</div>
          </div>
          <QR value={`HOLISTIC-INFORME|${s.n}|${huella}`} size={80} />
        </div>
        <h3>Datos</h3>
        <div className={h.hojaGrid}>
          <div><span>Edad</span><b>{s.edad} años</b></div>
          <div><span>Objetivo que declara</span><b>{s.objetivo}</b></div>
          <div><span>REPROCANN</span><b>vigente hasta {fechaCorta(s.vence)}</b></div>
          <div><span>Cupo mensual autorizado</span><b>{s.cupo} g</b></div>
        </div>
        {incluir.retiros && (
          <>
            <h3>Genéticas retiradas en el club</h3>
            <div className="tablewrap"><table>
              <thead><tr><th>Genética</th><th>Tipo</th><th>THC / CBD</th><th>Gramos</th><th>Retiros</th><th>Cómo le fue (diario)</th></tr></thead>
              <tbody>
                {porGen.map((x) => (
                  <tr key={x.g.id}>
                    <td><b>{x.g.nombre}</b></td><td>{x.g.tipo}</td><td>{x.g.thc}% / {x.g.cbd}%</td><td>{x.gramos} g</td><td>{x.veces}</td>
                    <td>{x.prom !== null ? `${x.prom.toFixed(1)} de 5 (${x.nd} registros)` : "Sin registros"}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <div className={h.hojaMuted} style={{ marginTop: 6 }}>Gramos por mes: {meses.map((m) => `${mesNombre(+m.m.slice(5))} ${m.g} g`).join(" · ")}</div>
          </>
        )}
        {incluir.diario && crono.length > 1 && (
          <>
            <h3>Diario de bienestar</h3>
            <div className={css.grafHoja}>
              <Spark values={crono.map((e) => e.objetivo)} color="#1f7a45" height={60} min={1} max={5} />
            </div>
            <div className="tablewrap"><table>
              <thead><tr><th>Fecha</th><th>Genética</th><th>Objetivo (1-5)</th><th>Descanso</th><th>Dolor</th><th>Ánimo</th><th>Nota</th></tr></thead>
              <tbody>
                {entradas.slice(0, 8).map((e) => (
                  <tr key={e.id}><td>{fechaCorta(e.fecha)}</td><td>{GEN[e.gen].nombre}</td><td>{e.objetivo}</td><td>{e.descanso}/5</td><td>{e.dolor}/10</td><td>{e.animo}/5</td><td>{e.nota ?? ""}</td></tr>
                ))}
              </tbody>
            </table></div>
          </>
        )}
        {incluir.meds && (
          <>
            <h3>Medicación que el socio declaró</h3>
            <div>{meds.length ? meds.map((m) => MEDICACIONES.find((x) => x.id === m)?.nombre).join(", ") : "No declaró medicación."}</div>
          </>
        )}
        <div className={h.hojaPie}>
          <span>Registro personal del socio. No es un diagnóstico ni una indicación. Huella digital <b className="mono">{huella}</b>.</span>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Médicos aliados ---------------- */

function Medicos({ s }: { s: Socio }) {
  const st = useStore();
  const club = useClub();
  return (
    <div className="card">
      <div className="card-head">
        <h2>Red de médicos aliados</h2>
        <IdeaTag>Red de médicos aliados</IdeaTag>
      </div>
      <p className="tiny muted" style={{ marginTop: -6 }}>Profesionales que trabajan con cannabis medicinal. Nombres ficticios.</p>
      <div className="stack tight">
        {MEDICOS.map((m) => {
          const pedido = club.enviados[`medico-${m.id}-${s.n}`];
          return (
            <div key={m.id} className={css.medico}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <b className="small">{m.nombre}</b>
                <div className="tiny muted">{m.especialidad} · {m.modalidad}</div>
                <div className="tiny">Próximo turno: <span className="info-text">{m.proximo}</span></div>
              </div>
              <button type="button" className="btn ghost sm" disabled={!!pedido} onClick={() => { marcarEnviado(`medico-${m.id}-${s.n}`, horaAhora()); st.addAudit("Turno médico", `${s.nombre} (#${s.n}) pidió turno con ${m.nombre}`, true); st.toast(`Turno para ${s.nombre} con ${m.nombre}: ${m.proximo}`); }}>{pedido ? "Pedido ✓" : "Pedir turno"}</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Recordatorios de uso ---------------- */

function Recordatorios({ s }: { s: Socio }) {
  const st = useStore();
  const base = [
    { id: "r1", hora: s.objetivo === "Dormir mejor" ? "22:30" : "20:00", texto: "Horario que indicó tu médico", on: true },
    { id: "r2", hora: "10:00", texto: "Registrar cómo dormiste en el diario", on: true },
    { id: "r3", hora: "—", texto: `Renovar REPROCANN (60 días antes del ${fechaDiaMes(s.vence)})`, on: dias(s.vence) <= 90 },
  ];
  const [lista, setLista] = useState(base);
  const [hora, setHora] = useState("08:00");
  const [texto, setTexto] = useState("");
  return (
    <div className="card">
      <div className="card-head">
        <h2>Recordatorios de uso</h2>
        <IdeaTag>Recordatorios de uso</IdeaTag>
      </div>
      <p className="tiny muted" style={{ marginTop: -6 }}>Solo si {primerNombre(s.nombre)} los pide, con los horarios que le indicó su médico.</p>
      <div className="stack tight">
        {lista.map((r) => (
          <div key={r.id} className="toggle">
            <span className="small"><b className="mono">{r.hora}</b> {r.texto}</span>
            <Toggle on={r.on} label={r.texto} onClick={() => { setLista((l) => l.map((x) => (x.id === r.id ? { ...x, on: !x.on } : x))); st.toast(r.on ? "Recordatorio desactivado" : `Recordatorio activo: ${r.hora} por notificación y WhatsApp`); }} />
          </div>
        ))}
      </div>
      <div className="row nowrap" style={{ marginTop: 10 }}>
        <input type="text" value={hora} onChange={(e) => setHora(e.target.value)} style={{ width: 70 }} aria-label="Hora" />
        <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Qué te recuerdo" aria-label="Texto del recordatorio" />
        <button type="button" className="btn sm" disabled={!texto.trim()} onClick={() => { setLista((l) => [...l, { id: `r${l.length + 1}`, hora, texto: texto.trim(), on: true }]); setTexto(""); st.toast("Recordatorio agregado"); }}>Sumar</button>
      </div>
    </div>
  );
}

/* ---------------- Interacciones ---------------- */

function Interacciones({ s, meds, onToggle }: { s: Socio; meds: string[]; onToggle: (id: string) => void }) {
  const sel = MEDICACIONES.filter((m) => meds.includes(m.id));
  return (
    <div className="card">
      <div className="card-head">
        <h2>Alertas de interacciones</h2>
        <IdeaTag>Alertas de interacciones</IdeaTag>
      </div>
      <p className="tiny muted" style={{ marginTop: -6 }}>{primerNombre(s.nombre)} carga lo que toma. La app solo sugiere consultarlo con su médico.</p>
      <div className="chips" style={{ marginBottom: 10 }}>
        {MEDICACIONES.map((m) => <button key={m.id} type="button" className={`chip ${meds.includes(m.id) ? "on" : ""}`} onClick={() => onToggle(m.id)}>{m.nombre}</button>)}
      </div>
      <div className="stack tight">
        {sel.length === 0 && <div className="empty small">Sin medicación cargada.</div>}
        {sel.map((m) => (
          m.aviso ? (
            <AlertBox key={m.id} tone="info" title={`${m.nombre}: consultá con tu médico`}>{m.aviso}</AlertBox>
          ) : (
            <AlertBox key={m.id} tone="ok" title={`${m.nombre}: sin avisos registrados`}>Igual, contale a tu médico todo lo que tomás.</AlertBox>
          )
        ))}
      </div>
      <p className="tiny muted" style={{ margin: "10px 0 0" }}>Es un aviso, nunca un diagnóstico ni una indicación.</p>
    </div>
  );
}

/* ---------------- Perfil por objetivo ---------------- */

function PerfilObjetivo({ inicial }: { inicial: Objetivo }) {
  const st = useStore();
  const [obj, setObj] = useState<Objetivo>(inicial);
  const eligen = eligenMismoObjetivo(obj, st.socios, st.retiros);
  const n = st.socios.filter((s) => s.objetivo === obj).length;
  return (
    <div className="card">
      <div className="card-head">
        <h2>Perfil por objetivo</h2>
        <IdeaTag>Perfil por objetivo terapéutico</IdeaTag>
      </div>
      <div className="chips" style={{ marginBottom: 12 }}>
        {OBJETIVOS.map((o) => <button key={o} type="button" className={`chip ${obj === o ? "on" : ""}`} onClick={() => setObj(o)}>{o} <span className="muted">{st.socios.filter((s) => s.objetivo === o).length}</span></button>)}
      </div>
      <p className="small muted" style={{ marginTop: 0 }}>Qué eligen los {n} socios que buscan «{obj.toLowerCase()}» y cómo dicen que les fue. Datos propios del club.</p>
      <div className="stack tight">
        {eligen.map((e) => {
          const x = STATS.find((y) => y.objetivo === obj && y.gen === e.gen);
          return (
            <div key={e.gen} className={css.perfilFila}>
              <span className="small" style={{ color: tintaGen(GEN[e.gen].color), fontWeight: 600 }}>{GEN[e.gen].nombre}</span>
              <div>
                <div className="bar" style={{ height: 8 }}><i style={{ width: `${e.pct}%`, background: GEN[e.gen].color }} /></div>
                <span className="tiny muted">{e.pct}% de lo retirado · {e.socios} socios</span>
              </div>
              <span className="small mono" title="Mejora percibida en el diario">{x && x.n >= K_ANONIMATO ? `${x.mejora.toFixed(1)}/5` : "—"}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Principiantes ---------------- */

function Principiantes() {
  const st = useStore();
  const [hechos, setHechos] = useState<number[]>([0]);
  const nuevos = st.socios.filter((s) => s.nivel === "Semilla");
  return (
    <div className="card">
      <div className="card-head">
        <h2>Acompañamiento a principiantes</h2>
        <IdeaTag>Acompañamiento a principiantes</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>Guía paso a paso para quien empieza. {nuevos.length} socios en nivel Semilla la tienen en su app.</p>
      <div className={css.pasos}>
        {PASOS_PRINCIPIANTE.map((p, i) => {
          const ok = hechos.includes(i);
          return (
            <button key={p.t} type="button" className={`${css.paso} ${ok ? css.pasoOk : ""}`} onClick={() => setHechos((h) => (h.includes(i) ? h.filter((x) => x !== i) : [...h, i]))}>
              <span className={css.pasoNum}>{ok ? "✓" : i + 1}</span>
              <span style={{ minWidth: 0, textAlign: "left" }}><b className="small">{p.t}</b><span className="tiny muted" style={{ display: "block" }}>{p.d}</span></span>
            </button>
          );
        })}
      </div>
      <div className="row between" style={{ marginTop: 10 }}>
        <span className="tiny muted">{hechos.length} de {PASOS_PRINCIPIANTE.length} pasos completos</span>
        <button type="button" className="btn ghost sm" onClick={() => st.toast("Iván T. queda como acompañante de los socios nuevos de este mes")}>Asignar acompañante del equipo</button>
      </div>
    </div>
  );
}

/* ---------------- Consentimiento y privacidad ---------------- */

function Privacidad({ s }: { s: Socio }) {
  const st = useStore();
  const club = useClub();
  const c = club.consent[s.n] ?? { club: s.consentimientoDatos, medico: true, investigacion: false };
  const borrado = club.borrados.includes(s.n);
  const [confirmar, setConfirmar] = useState(false);
  const set = (k: keyof typeof c) => {
    setClub((x) => ({ ...x, consent: { ...x.consent, [s.n]: { ...c, [k]: !c[k] } } }));
    st.addAudit("Consentimiento", `${s.nombre} (#${s.n}) ${c[k] ? "retiró" : "dio"} permiso: ${k}`, true);
    st.toast(c[k] ? "Permiso retirado. Se aplica en el momento." : "Permiso otorgado");
  };
  const vistas = st.auditoria.filter((a) => a.sensible && a.detalle.includes(`#${s.n}`)).slice(0, 3);
  return (
    <div className="card">
      <div className="card-head">
        <h2>Consentimiento y privacidad</h2>
        <IdeaTag>Consentimiento y privacidad</IdeaTag>
      </div>
      <p className="tiny muted" style={{ marginTop: -6 }}>{primerNombre(s.nombre)} decide qué comparte y con quién.</p>
      <div className="toggle"><span className="small">Estadísticas anónimas del club</span><Toggle on={c.club} label="Estadísticas del club" onClick={() => set("club")} /></div>
      <div className="toggle"><span className="small">Informe para mi médico</span><Toggle on={c.medico} label="Médico" onClick={() => set("medico")} /></div>
      <div className="toggle"><span className="small">Investigación (anonimizado)</span><Toggle on={c.investigacion} label="Investigación" onClick={() => set("investigacion")} /></div>
      <div className="divider" />
      <div className="tiny muted" style={{ marginBottom: 4 }}>Quién consultó su ficha de salud</div>
      {vistas.length ? vistas.map((v) => <div key={v.id} className="tiny">{fechaDiaMes(v.fecha)} {v.hora} · {v.usuario}: {v.accion}</div>) : <div className="tiny">Nadie la consultó este mes.</div>}
      <div className="divider" />
      {borrado ? (
        <Pill tone="crit">Datos de salud borrados</Pill>
      ) : confirmar ? (
        <div className="row">
          <button type="button" className="btn danger sm" onClick={() => { setClub((x) => ({ ...x, borrados: [...x.borrados, s.n], diario: x.diario.filter((e) => e.socio !== s.n) })); st.addAudit("Borrado de datos de salud", `${s.nombre} (#${s.n}) borró su diario y sus datos de salud`, true); st.toast("Datos de salud borrados. El resto del legajo queda igual."); setConfirmar(false); }}>Sí, borrar todo</button>
          <button type="button" className="btn ghost sm" onClick={() => setConfirmar(false)}>Cancelar</button>
        </div>
      ) : (
        <button type="button" className="btn danger sm" onClick={() => setConfirmar(true)}>Borrar mis datos de salud</button>
      )}
    </div>
  );
}

/* ---------------- Estadísticas anónimas del club ---------------- */

function EstadisticasClub() {
  const st = useStore();
  const club = useClub();
  const conConsent = st.socios.filter((s) => (club.consent[s.n]?.club ?? s.consentimientoDatos) && !club.borrados.includes(s.n)).length;
  const porObj = OBJETIVOS.map((o) => {
    const xs = STATS.filter((x) => x.objetivo === o && x.n >= K_ANONIMATO);
    const tot = xs.reduce((a, x) => a + x.n, 0) || 1;
    return { label: o, value: +(xs.reduce((a, x) => a + x.mejora * x.n, 0) / tot).toFixed(1) };
  }).sort((a, b) => b.value - a.value);
  return (
    <div className="card">
      <div className="card-head">
        <h2>Estadísticas anónimas</h2>
        <IdeaTag>Estadísticas anónimas del club</IdeaTag>
      </div>
      <div className="grid g2" style={{ gap: 8, marginBottom: 12 }}>
        <Kpi lab="Con consentimiento" val={`${Math.round((conConsent / st.socios.length) * 100)}%`} sub={`${conConsent} socios`} tone="ok" />
        <Kpi lab="Registros en noviembre" val={fmt(STATS.reduce((a, x) => a + x.n, 0) / 4 + club.diario.length, 0)} sub="del diario" />
      </div>
      <div className="tiny muted" style={{ marginBottom: 6 }}>Mejora percibida promedio por objetivo</div>
      <BarrasDec rows={porObj.map((x) => ({ label: x.label, value: x.value, color: "var(--celeste)" }))} />
      <p className="tiny muted" style={{ margin: "10px 0 0" }}>Sin datos personales. Solo grupos de {K_ANONIMATO} o más personas.</p>
    </div>
  );
}

/* ---------------- Investigación ---------------- */

function Investigacion() {
  const st = useStore();
  const club = useClub();
  const r = seeded(77);
  const filas = Array.from({ length: 4 }, (_, i) => {
    const o = OBJETIVOS[Math.floor(r() * OBJETIVOS.length)];
    const g = GENETICAS_DISPONIBLES[Math.floor(r() * GENETICAS_DISPONIBLES.length)];
    return { id: `A-${(4821 + i * 137).toString(16).toUpperCase()}`, edad: ["25-34", "35-44", "45-54", "65+"][i], o, g: g.nombre.split(" ")[0], m: (2.6 + r() * 2.2).toFixed(1) };
  });
  const registros = STATS.filter((x) => x.n >= K_ANONIMATO).reduce((a, x) => a + x.n, 0);
  const generado = club.enviados["dataset"];
  return (
    <div className="card">
      <div className="card-head">
        <h2>Puente con investigación</h2>
        <IdeaTag>Puente con investigación</IdeaTag>
      </div>
      <p className="tiny muted" style={{ marginTop: -6 }}>Base lista para colaborar con universidades o estudios clínicos, con consentimiento y aprobación de un comité de ética.</p>
      <div className="tablewrap">
        <table className={css.dataset}>
          <thead><tr><th>ID anónimo</th><th>Edad</th><th>Objetivo</th><th>Genética</th><th>Mejora</th></tr></thead>
          <tbody>{filas.map((f) => <tr key={f.id}><td className="mono">{f.id}</td><td>{f.edad}</td><td>{f.o}</td><td>{f.g}</td><td>{f.m}</td></tr>)}</tbody>
        </table>
      </div>
      <div className={css.solicitud}>
        <b className="small">Solicitud de ejemplo</b>
        <span className="tiny muted">Universidad pública · estudio sobre sueño · espera aprobación de la asamblea</span>
      </div>
      <button type="button" className="btn ghost sm" style={{ marginTop: 10 }} disabled={!!generado} onClick={() => { marcarEnviado("dataset", horaAhora()); st.addAudit("Dataset de investigación", `Dataset anonimizado con ${registros} registros, solo socios con consentimiento`, true); st.toast(`Dataset anonimizado listo: ${fmt(registros)} registros, sin nombres ni DNI`); }}>{generado ? `Generado ${generado} ✓` : "Generar dataset anonimizado"}</button>
    </div>
  );
}
