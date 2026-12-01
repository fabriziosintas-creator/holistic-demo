"use client";

// Salud y bienestar, en tono cálido y calmo: menos carrera, más planta. La
// cabecera es la etiqueta con la foto de manos y plantín en duotono verde, sin
// semáforo ni banderas; el diario se lee con una escala de caras dibujadas.
// Todo es registro y acompañamiento, nunca consejo médico.

import { useState, type CSSProperties } from "react";
import { SocioSelect, hojaCss, imprimirHoja, tintaGen } from "@/components/club/piezas";
import { marcarEnviado, setClub, useClub } from "@/components/club/useClub";
import { Cara, GESTO } from "@/components/club2/Cara";
import { DiarioCalmo } from "@/components/club2/DiarioCalmo";
import { Icono } from "@/components/Icono";
import { Odometro } from "@/components/marca2/Instrumentos";
import { Ola } from "@/components/marca2/Ola";
import { PanelFoto } from "@/components/marca2/PanelFoto";
import { AlertBox, IdeaTag, QR, Toggle } from "@/components/ui";
import { GEN, GENETICAS_DISPONIBLES, OBJETIVOS, type GeneticaId, type Objetivo, type Socio } from "@/lib/data";
import {
  K_ANONIMATO, MEDICACIONES, MEDICOS, PASOS_PRINCIPIANTE, diarioBase, eligenMismoObjetivo, estadisticasBienestar, firma, primerNombre,
  type EntradaDiario,
} from "@/lib/data/club";
import { FOTOS } from "@/lib/fotos";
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
    <div className={css.salud}>
      {/* La etiqueta: manos y plantín en duotono verde | el saludo en blanco, separados por la ola */}
      <section className={css.cabecera} aria-labelledby="salud-titulo">
        <PanelFoto foto={FOTOS.plantinManos} linea="verde" sizes="(max-width: 960px) 100vw, 520px" priority enfoque="50% 55%" className={css.foto}>
          <span className={css.fotoRot}><Icono nombre="cultivo" size={14} />Registro y acompañamiento</span>
          <Ola className={css.ola} color="var(--panel)" />
          <Ola className={css.olaH} sentido="horizontal" color="var(--panel)" />
        </PanelFoto>
        <div className={css.cabTexto}>
          <span className={css.meta}>
            <span className="rotulo">Club · salud y bienestar</span>
            <span className="demo-flag" style={{ margin: 0 }}>Datos de ejemplo</span>
          </span>
          <h1 id="salud-titulo" className={css.titulo}>Salud y bienestar</h1>
          <p className={css.lead}>Registro y acompañamiento de cada socio, con datos propios del club. Elegí un socio para ver su diario, su informe y sus recordatorios.</p>
          <SocioSelect value={s.n} onChange={setN} label="" style={{ maxWidth: 300 }} />
        </div>
        <div className={css.aviso} role="note">
          <span className={css.avisoIcono} aria-hidden="true"><Icono nombre="cumplimiento" size={18} /></span>
          <p>
            <b>Esto es registro y acompañamiento, no consejo médico.</b>{" "}
            El sistema no diagnostica ni indica dosis: ayuda a que cada socio registre cómo le va y lo lleve a su médico. Los datos de salud son sensibles (Ley 25.326): se guardan cifrados, solo los ve quien el socio autoriza y cada consulta queda registrada.
          </p>
        </div>
      </section>

      <div className={css.filaDiario}>
        <DiarioCard key={`d${s.n}`} s={s} />
        <EstadisticasDiario objetivo={s.objetivo} />
      </div>

      <InformeMedico s={s} meds={misMeds} />

      <div className={css.tres}>
        <Medicos s={s} />
        <Recordatorios key={`r${s.n}`} s={s} />
        <Interacciones s={s} meds={misMeds} onToggle={toggleMed} />
      </div>

      <div className={css.dos}>
        <PerfilObjetivo inicial={s.objetivo} />
        <Principiantes />
      </div>

      <div className={css.tres}>
        <Privacidad s={s} />
        <EstadisticasClub />
        <Investigacion />
      </div>
    </div>
  );
}

/* ---------------- Piezas de lectura ---------------- */

/** Curva del diario: eje de 1 a 5 con las caras en los extremos, línea suave y puntos. */
function CurvaDiario({ entradas, color = "var(--verde)" }: { entradas: EntradaDiario[]; color?: string }) {
  const W = 320;
  const H = 128;
  const IZQ = 28;
  const DER = 10;
  const ARR = 10;
  const ABA = 10;
  const n = entradas.length;
  const x = (i: number) => IZQ + (n > 1 ? (i / (n - 1)) * (W - IZQ - DER) : (W - IZQ - DER) / 2);
  const y = (v: number) => ARR + ((5 - v) / 4) * (H - ARR - ABA);
  const pts = entradas.map((e, i) => [x(i), y(e.objetivo)] as const);
  const linea = pts.map(([px, py], i) => {
    if (i === 0) return `M${px.toFixed(1)} ${py.toFixed(1)}`;
    const [qx, qy] = pts[i - 1];
    const m = ((qx + px) / 2).toFixed(1);
    return `C${m} ${qy.toFixed(1)} ${m} ${py.toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)}`;
  }).join("");
  const ultimo = entradas[n - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" className={css.curva} role="img" aria-label={n ? `Cómo le fue con su objetivo en ${n} registros: el último, ${ultimo.objetivo} de 5 (${GESTO[ultimo.objetivo].toLowerCase()})` : "Sin registros"}>
      {[1, 2, 3, 4, 5].map((v) => (
        <g key={v}>
          <line x1={IZQ} x2={W - DER} y1={y(v)} y2={y(v)} stroke="var(--line-2)" strokeWidth=".8" strokeDasharray={v === 1 || v === 5 ? undefined : "2 4"} />
          {v === 1 || v === 5 ? (
            <g transform={`translate(2 ${y(v) - 8})`} color="var(--muted)"><Cara valor={v} size={16} /></g>
          ) : (
            <text x={IZQ - 9} y={y(v) + 3.5} textAnchor="middle" className={css.curvaEje}>{v}</text>
          )}
        </g>
      ))}
      {n > 1 && <path d={`${linea}L${pts[n - 1][0].toFixed(1)} ${H - ABA}L${pts[0][0].toFixed(1)} ${H - ABA}Z`} fill="var(--menta)" opacity=".75" />}
      {n > 1 && <path d={linea} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" pathLength={1} className={css.curvaLinea} />}
      {pts.map(([px, py], i) => (
        <circle key={entradas[i].id} cx={px} cy={py} r={i === n - 1 ? 4.2 : 3} fill={i === n - 1 ? color : "var(--panel)"} stroke={color} strokeWidth="1.75" />
      ))}
    </svg>
  );
}

/** Escala de cinco tramos que se llenan hasta el promedio (1 a 5). */
function Escala({ valor, color, titulo }: { valor: number; color: string; titulo: string }) {
  return (
    <span className={css.escala} role="img" aria-label={titulo}>
      {[0, 1, 2, 3, 4].map((k) => (
        <span key={k}><i style={{ width: `${Math.max(0, Math.min(1, valor - k)) * 100}%`, background: color }} /></span>
      ))}
    </span>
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
    <section className={`etq ${css.bloque}`} aria-labelledby="diario-titulo">
      <div className={css.cabeza}>
        <h2 id="diario-titulo">Diario de bienestar</h2>
        <IdeaTag>Diario de bienestar</IdeaTag>
      </div>
      <p className={css.texto}>{s.nombre} registra en segundos cómo le fue con cada flor. Con el tiempo ve qué le funciona mejor para «{s.objetivo.toLowerCase()}».</p>
      {entradas.length > 0 ? (
        <div className={css.lectura}>
          <div className={css.hoja}>
            <span className="rotulo">Cómo le fue con su objetivo · 1 a 5</span>
            <CurvaDiario entradas={crono} />
            <div className={css.fechas}><span>{fechaDiaMes(crono[0].fecha)}</span><span>{fechaDiaMes(crono[crono.length - 1].fecha)}</span></div>
          </div>
          <div className={css.hoja}>
            <span className="rotulo">Con qué le fue mejor</span>
            <ul className={css.mejor}>
              {filas.map((f) => (
                <li key={f.gen}>
                  <span className={css.mejorNombre} style={{ color: tintaGen(GEN[f.gen].color) }}>{GEN[f.gen].nombre}</span>
                  <Escala valor={f.prom} color={GEN[f.gen].color} titulo={`${GEN[f.gen].nombre}: ${f.prom.toFixed(1)} de 5`} />
                  <span className="mono">{fmt(f.prom, 1)}<span className="muted"> · {f.n} reg.</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="empty">{s.nombre} borró sus datos de salud o todavía no registró nada.</div>
      )}
      <div className={css.lectura}>
        <div className={css.hoja}>
          <b className={css.subtitulo}>Registrar como {primerNombre(s.nombre)}</b>
          <DiarioCalmo socio={s} />
        </div>
        <div>
          <span className={`rotulo ${css.rotuloBloque}`}>Últimos registros</span>
          <ul className={css.registros}>
            {entradas.slice(0, 5).map((e) => (
              <li key={e.id}>
                <span className={css.registroCara} title={GESTO[e.objetivo]}>
                  <Cara valor={e.objetivo} size={26} titulo={`${e.objetivo} de 5: ${GESTO[e.objetivo]}`} />
                  <span className="mono">{e.objetivo}</span>
                </span>
                <span className={css.registroTexto}>
                  <span><b style={{ color: tintaGen(GEN[e.gen].color) }}>{GEN[e.gen].nombre}</b> <span className="mono tiny muted">· {e.fecha === HOY ? "hoy" : fechaDiaMes(e.fecha)}</span></span>
                  <span className="mono tiny muted">descanso {e.descanso}/5 · dolor {e.dolor}/10 · ánimo {e.animo}/5</span>
                  {e.nota && <span className={css.nota}>{e.nota}</span>}
                </span>
              </li>
            ))}
            {entradas.length === 0 && <li className="tiny muted">Sin registros todavía.</li>}
          </ul>
        </div>
      </div>
    </section>
  );
}

function EstadisticasDiario({ objetivo }: { objetivo: Objetivo }) {
  const club = useClub();
  const total = STATS.reduce((a, x) => a + x.n, 0) + club.diario.length;
  // Escala de verde sobre claro: la tinta oscura se lee en toda la escala (blanco no, en los tonos bajos).
  const color = (v: number) => `color-mix(in srgb, var(--verde) ${Math.round(((v - 2) / 3) * 85)}%, var(--panel-2))`;
  return (
    <section className={`card ${css.bloque}`} aria-labelledby="objetivo-titulo">
      <div className={css.cabeza}>
        <h2 id="objetivo-titulo">Qué le sirve a cada objetivo</h2>
        <IdeaTag>Diario de bienestar</IdeaTag>
      </div>
      <p className={css.texto}>Estadística anónima de <b className="mono">{fmt(total)}</b> registros del diario de socios que dieron su consentimiento. Mejora percibida de 1 a 5.</p>
      <div className="tablewrap">
        <table className={css.heat}>
          <thead>
            <tr><th scope="col">Objetivo</th>{GENETICAS_DISPONIBLES.map((g) => <th key={g.id} scope="col" style={{ color: tintaGen(g.color) }}>{g.nombre.split(" ")[0]}</th>)}</tr>
          </thead>
          <tbody>
            {OBJETIVOS.map((o) => (
              <tr key={o} className={o === objetivo ? css.heatSuyo : ""}>
                <th scope="row">{o}</th>
                {GENETICAS_DISPONIBLES.map((g) => {
                  const x = STATS.find((y) => y.objetivo === o && y.gen === g.id)!;
                  const ok = x.n >= K_ANONIMATO;
                  return (
                    <td key={g.id} title={ok ? `${x.mejora} de 5, ${x.n} registros` : `Menos de ${K_ANONIMATO} registros: no se muestra`}>
                      {ok ? (
                        <span className={css.celda} style={{ background: color(x.mejora) }}><b>{fmt(x.mejora, 1)}</b><small>{x.n}</small></span>
                      ) : (
                        <span className={`${css.celda} ${css.celdaVacia}`} aria-label="Sin datos suficientes"><small>—</small></span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={css.heatPie}>
        <span className={css.heatEscala} aria-hidden="true">
          <small>2</small>{[2, 2.75, 3.5, 4.25, 5].map((v) => <i key={v} style={{ background: color(v) }} />)}<small>5</small>
        </span>
        <span>Cada celda: promedio y cantidad de registros. «—»: menos de {K_ANONIMATO} registros, no se muestra para cuidar el anonimato.</span>
      </div>
    </section>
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
    <section className={`card ${css.bloque}`} aria-labelledby="informe-titulo">
      <div className={css.cabeza}>
        <h2 id="informe-titulo">Informe para el médico</h2>
        <IdeaTag>Informe para el médico</IdeaTag>
      </div>
      <div className={css.informeBarra}>
        <div className={css.incluir} role="group" aria-label="Qué incluir">
          <span className="rotulo">Incluir</span>
          {([["retiros", "Historial de genéticas"], ["diario", "Diario de bienestar"], ["meds", "Medicación declarada"]] as const).map(([k, l]) => (
            <button key={k} type="button" className={`chip ${incluir[k] ? "on" : ""}`} aria-pressed={incluir[k]} onClick={() => setIncluir((x) => ({ ...x, [k]: !x[k] }))}>
              {incluir[k] && <Icono nombre="check" size={13} />}{l}
            </button>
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
              <CurvaDiario entradas={crono} color="#1f7a45" />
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
    </section>
  );
}

/* ---------------- Médicos aliados ---------------- */

function Medicos({ s }: { s: Socio }) {
  const st = useStore();
  const club = useClub();
  return (
    <section className={`card ${css.bloque}`} aria-labelledby="medicos-titulo">
      <div className={css.cabeza}>
        <h2 id="medicos-titulo">Red de médicos aliados</h2>
        <IdeaTag>Red de médicos aliados</IdeaTag>
      </div>
      <p className={css.textoChico}>Profesionales que trabajan con cannabis medicinal. Nombres ficticios.</p>
      <ul className={css.lista}>
        {MEDICOS.map((m) => {
          const pedido = club.enviados[`medico-${m.id}-${s.n}`];
          return (
            <li key={m.id}>
              <span className={css.listaTexto}>
                <b>{m.nombre}</b>
                <span className="tiny muted">{m.especialidad} · {m.modalidad}</span>
                <span className={css.turno}><Icono nombre="reloj" size={13} /><span className="mono">{m.proximo}</span></span>
              </span>
              <button type="button" className="btn ghost sm" disabled={!!pedido} onClick={() => { marcarEnviado(`medico-${m.id}-${s.n}`, horaAhora()); st.addAudit("Turno médico", `${s.nombre} (#${s.n}) pidió turno con ${m.nombre}`, true); st.toast(`Turno para ${s.nombre} con ${m.nombre}: ${m.proximo}`); }}>
                {pedido ? <><Icono nombre="check" size={14} />Pedido</> : "Pedir turno"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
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
    <section className={`card ${css.bloque}`} aria-labelledby="recordatorios-titulo">
      <div className={css.cabeza}>
        <h2 id="recordatorios-titulo">Recordatorios de uso</h2>
        <IdeaTag>Recordatorios de uso</IdeaTag>
      </div>
      <p className={css.textoChico}>Solo si {primerNombre(s.nombre)} los pide, con los horarios que le indicó su médico.</p>
      <ul className={css.lista}>
        {lista.map((r) => (
          <li key={r.id} className={r.on ? "" : css.apagado}>
            <b className={`mono ${css.hora}`}>{r.hora}</b>
            <span className={css.listaTexto}><span className="small">{r.texto}</span></span>
            <Toggle on={r.on} label={r.texto} onClick={() => { setLista((l) => l.map((x) => (x.id === r.id ? { ...x, on: !x.on } : x))); st.toast(r.on ? "Recordatorio desactivado" : `Recordatorio activo: ${r.hora} por notificación y WhatsApp`); }} />
          </li>
        ))}
      </ul>
      <div className={css.sumar}>
        <input type="text" value={hora} onChange={(e) => setHora(e.target.value)} className="mono" aria-label="Hora" />
        <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Qué te recuerdo" aria-label="Texto del recordatorio" />
        <button type="button" className="btn sm" disabled={!texto.trim()} onClick={() => { setLista((l) => [...l, { id: `r${l.length + 1}`, hora, texto: texto.trim(), on: true }]); setTexto(""); st.toast("Recordatorio agregado"); }}>Sumar</button>
      </div>
    </section>
  );
}

/* ---------------- Interacciones ---------------- */

function Interacciones({ s, meds, onToggle }: { s: Socio; meds: string[]; onToggle: (id: string) => void }) {
  const sel = MEDICACIONES.filter((m) => meds.includes(m.id));
  return (
    <section className={`card ${css.bloque}`} aria-labelledby="interacciones-titulo">
      <div className={css.cabeza}>
        <h2 id="interacciones-titulo">Alertas de interacciones</h2>
        <IdeaTag>Alertas de interacciones</IdeaTag>
      </div>
      <p className={css.textoChico}>{primerNombre(s.nombre)} carga lo que toma. La app solo sugiere consultarlo con su médico.</p>
      <div className="chips">
        {MEDICACIONES.map((m) => <button key={m.id} type="button" className={`chip ${meds.includes(m.id) ? "on" : ""}`} aria-pressed={meds.includes(m.id)} onClick={() => onToggle(m.id)}>{m.nombre}</button>)}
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
      <p className={css.textoChico}>Es un aviso, nunca un diagnóstico ni una indicación.</p>
    </section>
  );
}

/* ---------------- Perfil por objetivo ---------------- */

function PerfilObjetivo({ inicial }: { inicial: Objetivo }) {
  const st = useStore();
  const [obj, setObj] = useState<Objetivo>(inicial);
  const eligen = eligenMismoObjetivo(obj, st.socios, st.retiros);
  const n = st.socios.filter((s) => s.objetivo === obj).length;
  return (
    <section className={`card ${css.bloque}`} aria-labelledby="perfil-titulo">
      <div className={css.cabeza}>
        <h2 id="perfil-titulo">Perfil por objetivo</h2>
        <IdeaTag>Perfil por objetivo terapéutico</IdeaTag>
      </div>
      <div className="chips">
        {OBJETIVOS.map((o) => <button key={o} type="button" className={`chip ${obj === o ? "on" : ""}`} aria-pressed={obj === o} onClick={() => setObj(o)}>{o} <span className="mono">{st.socios.filter((s) => s.objetivo === o).length}</span></button>)}
      </div>
      <p className={css.texto}>Qué eligen los {n} socios que buscan «{obj.toLowerCase()}» y cómo dicen que les fue. Datos propios del club.</p>
      <ul className={css.perfil}>
        {eligen.map((e) => {
          const x = STATS.find((y) => y.objetivo === obj && y.gen === e.gen);
          return (
            <li key={e.gen}>
              <span className={css.perfilNombre} style={{ color: tintaGen(GEN[e.gen].color) }}>{GEN[e.gen].nombre}</span>
              <span className={css.perfilBarra}>
                <span className={css.tubo}><i style={{ width: `${e.pct}%`, background: GEN[e.gen].color }} /></span>
                <span className="tiny muted">{e.pct}% de lo retirado · {e.socios} socios</span>
              </span>
              <span className={css.perfilMejora} title="Mejora percibida en el diario">
                {x && x.n >= K_ANONIMATO ? <><b className="mono">{fmt(x.mejora, 1)}</b><span className="mono">/5</span></> : <span className="mono muted">—</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------------- Principiantes ---------------- */

function Principiantes() {
  const st = useStore();
  const [hechos, setHechos] = useState<number[]>([0]);
  const nuevos = st.socios.filter((s) => s.nivel === "Semilla");
  return (
    <section className={`card ${css.bloque} ${css.principiantes}`} aria-labelledby="principiantes-titulo">
      {/* Las raíces: quien empieza está en la parte 1, la del verde */}
      <PanelFoto foto={FOTOS.raices} linea="verde" sizes="(max-width: 900px) 100vw, 600px" enfoque="50% 60%" className={css.raices}>
        <span className={css.raicesRot}>Semilla · los primeros pasos</span>
        <Ola sentido="horizontal" className={css.raicesOla} color="var(--panel)" />
      </PanelFoto>
      <div className={css.cabeza}>
        <h2 id="principiantes-titulo">Acompañamiento a principiantes</h2>
        <IdeaTag>Acompañamiento a principiantes</IdeaTag>
      </div>
      <p className={css.texto}>Guía paso a paso para quien empieza. <b className="mono">{nuevos.length}</b> socios en nivel Semilla la tienen en su app.</p>
      <ol className={css.camino}>
        {PASOS_PRINCIPIANTE.map((p, i) => {
          const ok = hechos.includes(i);
          return (
            <li key={p.t} className={ok ? css.pasoOk : ""} style={{ "--i": i } as CSSProperties}>
              <button type="button" aria-pressed={ok} onClick={() => setHechos((h) => (h.includes(i) ? h.filter((x) => x !== i) : [...h, i]))}>
                <span className={css.pasoNum} aria-hidden="true">{ok ? <Icono nombre="check" size={14} /> : i + 1}</span>
                <span className={css.pasoTexto}><b>{p.t}</b><span>{p.d}</span></span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="row between">
        <span className="mono tiny muted">{hechos.length} de {PASOS_PRINCIPIANTE.length} pasos completos</span>
        <button type="button" className="btn ghost sm" onClick={() => st.toast("Iván T. queda como acompañante de los socios nuevos de este mes")}>Asignar acompañante del equipo</button>
      </div>
    </section>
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
    <section className={`card ${css.bloque}`} aria-labelledby="privacidad-titulo">
      <div className={css.cabeza}>
        <h2 id="privacidad-titulo">Consentimiento y privacidad</h2>
        <IdeaTag>Consentimiento y privacidad</IdeaTag>
      </div>
      <p className={css.textoChico}>{primerNombre(s.nombre)} decide qué comparte y con quién.</p>
      <div>
        <div className="toggle"><span className="small">Estadísticas anónimas del club</span><Toggle on={c.club} label="Estadísticas del club" onClick={() => set("club")} /></div>
        <div className="toggle"><span className="small">Informe para mi médico</span><Toggle on={c.medico} label="Médico" onClick={() => set("medico")} /></div>
        <div className="toggle"><span className="small">Investigación (anonimizado)</span><Toggle on={c.investigacion} label="Investigación" onClick={() => set("investigacion")} /></div>
      </div>
      <div className={css.vistas}>
        <span className="rotulo">Quién consultó su ficha de salud</span>
        {vistas.length ? vistas.map((v) => <span key={v.id} className="mono tiny">{fechaDiaMes(v.fecha)} {v.hora} · {v.usuario}: {v.accion}</span>) : <span className="tiny">Nadie la consultó este mes.</span>}
      </div>
      {borrado ? (
        <span className={css.borrado}>Datos de salud borrados</span>
      ) : confirmar ? (
        <div className={css.confirmar}>
          <span className="small">Se borra el diario y los datos de salud. El resto del legajo queda igual.</span>
          <div className="row">
            <button type="button" className="btn danger sm" onClick={() => { setClub((x) => ({ ...x, borrados: [...x.borrados, s.n], diario: x.diario.filter((e) => e.socio !== s.n) })); st.addAudit("Borrado de datos de salud", `${s.nombre} (#${s.n}) borró su diario y sus datos de salud`, true); st.toast("Datos de salud borrados. El resto del legajo queda igual."); setConfirmar(false); }}>Sí, borrar todo</button>
            <button type="button" className="btn ghost sm" onClick={() => setConfirmar(false)}>Cancelar</button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }} onClick={() => setConfirmar(true)}>Borrar mis datos de salud</button>
      )}
    </section>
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
  const pct = Math.round((conConsent / st.socios.length) * 100);
  const registros = Math.round(STATS.reduce((a, x) => a + x.n, 0) / 4 + club.diario.length);
  return (
    <section className={`card ${css.bloque}`} aria-labelledby="estadisticas-titulo">
      <div className={css.cabeza}>
        <h2 id="estadisticas-titulo">Estadísticas anónimas</h2>
        <IdeaTag>Estadísticas anónimas del club</IdeaTag>
      </div>
      <div className={css.cifras}>
        <div>
          <span className="rotulo">Con consentimiento</span>
          <span className={`numero ${css.cifra}`}><Odometro valor={pct} suf="%" /></span>
          <span className="tiny muted"><span className="mono">{conConsent}</span> socios</span>
        </div>
        <div>
          <span className="rotulo">Registros en noviembre</span>
          <span className={`numero ${css.cifra}`}><Odometro valor={registros} /></span>
          <span className="tiny muted">del diario</span>
        </div>
      </div>
      <div>
        <span className={`rotulo ${css.rotuloBloque}`}>Mejora percibida promedio por objetivo</span>
        <ul className={css.mejor}>
          {porObj.map((x) => (
            <li key={x.label}>
              <span className={css.mejorNombre}>{x.label}</span>
              <Escala valor={x.value} color="var(--verde)" titulo={`${x.label}: ${x.value} de 5`} />
              <span className="mono">{fmt(x.value, 1)}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className={css.textoChico}>Sin datos personales. Solo grupos de {K_ANONIMATO} o más personas.</p>
    </section>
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
    <section className={`card ${css.bloque}`} aria-labelledby="investigacion-titulo">
      <div className={css.cabeza}>
        <h2 id="investigacion-titulo">Puente con investigación</h2>
        <IdeaTag>Puente con investigación</IdeaTag>
      </div>
      <p className={css.textoChico}>Base lista para colaborar con universidades o estudios clínicos, con consentimiento y aprobación de un comité de ética.</p>
      <div className="tablewrap">
        <table className={css.dataset}>
          <thead><tr><th>ID anónimo</th><th>Edad</th><th>Objetivo</th><th>Genética</th><th>Mejora</th></tr></thead>
          <tbody>{filas.map((f) => <tr key={f.id}><td className="mono">{f.id}</td><td className="mono">{f.edad}</td><td>{f.o}</td><td>{f.g}</td><td className="mono">{f.m}</td></tr>)}</tbody>
        </table>
      </div>
      <div className={css.solicitud}>
        <span className="rotulo">Solicitud de ejemplo</span>
        <b className="small">Universidad pública · estudio sobre sueño</b>
        <span className="tiny muted">Espera aprobación de la asamblea</span>
      </div>
      <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }} disabled={!!generado} onClick={() => { marcarEnviado("dataset", horaAhora()); st.addAudit("Dataset de investigación", `Dataset anonimizado con ${registros} registros, solo socios con consentimiento`, true); st.toast(`Dataset anonimizado listo: ${fmt(registros)} registros, sin nombres ni DNI`); }}>
        {generado ? <><Icono nombre="check" size={14} />Generado {generado}</> : "Generar dataset anonimizado"}
      </button>
    </section>
  );
}
