"use client";

import { useState } from "react";
import { Votacion, useVotacion } from "@/components/club/compartidos";
import { Avatar, SocioSelect, tintaGen } from "@/components/club/piezas";
import { idClub, marcarEnviado, setClub, useClub } from "@/components/club/useClub";
import { BarsH, Donut, GenTag, IdeaTag, PageHead, Pill, Radar } from "@/components/ui";
import { GEN, GENETICAS, OBJETIVOS, TERPENOS, type GeneticaId, type Objetivo, type Socio } from "@/lib/data";
import {
  ALIADOS, MOMENTOS, MURO, NIVELES, SABORES, VOTACION_ANTERIOR, eligenMismoObjetivo, movimientosPuntos, pasaporte, perfilGustos,
  primerNombre, proximoNivel, recomendar, resumenAnual, type Momento, type MovimientoPuntos, type Post, type Sabor,
} from "@/lib/data/club";
import { HOY, dias, fechaCorta, fechaDiaMes, fmt, horaAhora, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import css from "./fidelizacion.module.css";

export default function FidelizacionPage() {
  const st = useStore();
  const [n, setN] = useState(1023);
  const s = st.socio(n) ?? st.socios[0];
  return (
    <>
      <PageHead fase="Club · fidelización" titulo="Fidelización" lead="Que cada socio sienta que el club lo conoce. Elegí un socio para ver su sommelier, sus puntos, su pasaporte y su resumen del año.">
        <SocioSelect value={s.n} onChange={setN} label="" style={{ minWidth: 220 }} />
      </PageHead>
      <Sommelier key={s.n} s={s} />
      <div className="grid g2 mt">
        <Puntos key={`p${s.n}`} s={s} />
        <Niveles s={s} />
      </div>
      <div className="grid g2 mt">
        <Pasaporte s={s} />
        <ResumenAnual s={s} />
      </div>
      <div className="grid g2 mt">
        <VotacionCard s={s} />
        <Cumpleanos />
      </div>
      <SeAlejan />
      <div className="grid g2 mt">
        <Aliados />
        <Muro />
      </div>
    </>
  );
}

/* ---------------- Sommelier ---------------- */

function Sommelier({ s }: { s: Socio }) {
  const st = useStore();
  const [objetivo, setObjetivo] = useState<Objetivo>(s.objetivo);
  const [sabor, setSabor] = useState<Sabor>("Cualquiera");
  const [momento, setMomento] = useState<Momento>("Noche");
  const recs = recomendar({ socio: s, objetivo, sabor, momento, stock: st.stock, retiros: st.retiros, socios: st.socios });
  const top = recs[0];
  const nueva = recs.find((r) => r.nueva && r.gen !== top?.gen);
  const perfil = perfilGustos(s, st.retiros);
  const comunidad = eligenMismoObjetivo(objetivo, st.socios, st.retiros, s.n);
  const nSocios = st.socios.filter((x) => x.objetivo === objetivo && x.n !== s.n).length;

  const enviar = () => {
    if (!top) return;
    st.addAudit("Recomendación", `Sommelier: ${GEN[top.gen].nombre} para ${s.nombre} (#${s.n}), objetivo ${objetivo.toLowerCase()}`);
    st.toast(`Recomendación enviada por WhatsApp a ${s.nombre}: ${GEN[top.gen].nombre}`);
  };
  const prereservar = (gen: GeneticaId) => {
    const g = Math.min(5, Math.max(0, s.cupo - s.usado), st.stock[gen] ?? 0);
    if (g <= 0) {
      st.toast(`${s.nombre} no tiene cupo disponible este mes`);
      return;
    }
    setClub((x) => ({ ...x, reservas: [{ id: idClub("R"), socio: s.n, gen, gramos: g, fecha: HOY, franja: "18:00 a 19:00", creada: horaAhora() }, ...x.reservas] }));
    st.toast(`Pre-reserva: ${g} g de ${GEN[gen].nombre} para ${s.nombre}, hoy de 18 a 19`);
  };

  return (
    <div className="card hl">
      <div className="card-head">
        <h2>Sommelier de genéticas</h2>
        <IdeaTag>Sommelier de genéticas</IdeaTag>
      </div>
      <div className={css.somm}>
        <div className="stack">
          <div className="row nowrap" style={{ gap: 10 }}>
            <Avatar nombre={s.nombre} n={s.n} size={40} />
            <div>
              <b>{s.nombre}</b> <span className="mono muted small">#{s.n}</span>
              <div className="small muted">{perfil.frase}</div>
            </div>
          </div>
          <div>
            <div className="small muted" style={{ marginBottom: 6 }}>¿Qué busca?</div>
            <div className="chips">{OBJETIVOS.map((o) => <button key={o} type="button" className={`chip ${objetivo === o ? "on" : ""}`} onClick={() => setObjetivo(o)}>{o}</button>)}</div>
          </div>
          <div>
            <div className="small muted" style={{ marginBottom: 6 }}>¿Qué sabor?</div>
            <div className="chips">{SABORES.map((o) => <button key={o} type="button" className={`chip ${sabor === o ? "on" : ""}`} onClick={() => setSabor(o)}>{o}</button>)}</div>
          </div>
          <div>
            <div className="small muted" style={{ marginBottom: 6 }}>¿Para qué momento?</div>
            <div className="chips">{MOMENTOS.map((o) => <button key={o} type="button" className={`chip ${momento === o ? "on" : ""}`} onClick={() => setMomento(o)}>{o}</button>)}</div>
          </div>
          <div className="divider" style={{ margin: "4px 0" }} />
          <div>
            <div className="small muted" style={{ marginBottom: 6 }}>Sus favoritas y lo que hay hoy</div>
            <div className="stack tight">
              {s.fav.map((g) => (
                <div key={g} className="row between small">
                  <GenTag gen={g} />
                  <span className={st.stock[g] > 0 ? "muted" : "crit-text"}>{st.stock[g] > 0 ? `${st.stock[g]} g en stock` : GEN[g].disponible ? "Sin stock" : "Llega en febrero"}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="small muted" style={{ marginBottom: 6 }}>Lo que eligen los {nSocios} socios que buscan «{objetivo.toLowerCase()}»</div>
            <BarsH rows={comunidad.slice(0, 4).map((c) => ({ label: GEN[c.gen].nombre, value: c.pct, color: GEN[c.gen].color, note: `${c.socios} socios` }))} max={100} unit="%" height={6} />
          </div>
        </div>

        {top ? (
          <div className="stack">
            <div className={css.top}>
              <div className={css.topHead}>
                <div>
                  <div className="muted" style={{ fontSize: 12, fontWeight: 600 }}>Recomendación para hoy</div>
                  <div className={css.topNombre} style={{ color: tintaGen(GEN[top.gen].color) }}>{GEN[top.gen].nombre}</div>
                  <div className="small muted">{GEN[top.gen].tipo} · {GEN[top.gen].terp} · THC {GEN[top.gen].thc}%</div>
                </div>
                <div className={css.match} style={{ borderColor: GEN[top.gen].color }}>
                  <b>{top.pct}%</b>
                  <span>afinidad</span>
                </div>
              </div>
              <div className={css.topBody}>
                <Radar
                  axes={TERPENOS.map((t) => ({ label: t[0].toUpperCase() + t.slice(1), value: GEN[top.gen].terpenos[t], max: 0.72 }))}
                  color={GEN[top.gen].color}
                  size={220}
                  compare={perfil.nRetiros ? { values: TERPENOS.map((t) => perfil.terpenos[t]), color: "var(--muted)" } : undefined}
                />
                <div style={{ minWidth: 0 }}>
                  <div className="small" style={{ marginBottom: 6 }}><b>Por qué:</b></div>
                  <ul className={css.razones}>
                    {top.razones.map((r) => <li key={r}>{r}</li>)}
                  </ul>
                  <div className="legend" style={{ marginTop: 8 }}>
                    <span><i style={{ background: GEN[top.gen].color }} />Terpenos de la flor</span>
                    {perfil.nRetiros > 0 && <span><i style={{ background: "var(--muted)" }} />Lo que suele elegir</span>}
                  </div>
                </div>
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                <button type="button" className="btn green" onClick={() => prereservar(top.gen)}>Pre-reservar 5 g</button>
                <button type="button" className="btn ghost" onClick={enviar}>Enviar por WhatsApp</button>
              </div>
            </div>
            <div className="stack tight">
              {recs.slice(1, 4).map((r, i) => (
                <div key={r.gen} className={css.alt}>
                  <span className="mono muted">{i + 2}</span>
                  <span className="swatch" style={{ background: GEN[r.gen].color, margin: 0 }} />
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <b className="small">{GEN[r.gen].nombre}</b>
                    <span className="tiny muted" style={{ display: "block" }}>{r.razones[0]}</span>
                  </span>
                  <span className="mono small">{r.pct}%</span>
                </div>
              ))}
            </div>
            {nueva && (
              <div className="alert info">
                <div style={{ flex: 1 }}>
                  <b>Para probar algo nuevo: {GEN[nueva.gen].nombre}</b>
                  <span>Nunca la retiró y encaja en un {nueva.pct}% con lo que busca. Suma un sello a su pasaporte de sabores.</span>
                </div>
                <button type="button" className="btn ghost sm" onClick={() => prereservar(nueva.gen)}>Pre-reservar</button>
              </div>
            )}
          </div>
        ) : (
          <div className="empty">No hay stock disponible para recomendar.</div>
        )}
      </div>
      <p className="tiny muted" style={{ margin: "12px 0 0" }}>Cruza el stock real de cada lote, el historial y las puntuaciones del socio y lo que eligen los socios con el mismo objetivo. Es una sugerencia de gusto, no una indicación médica.</p>
    </div>
  );
}

/* ---------------- Holistic Points ---------------- */

const CANALES: { canal: MovimientoPuntos["canal"]; detalle: string; puntos: number; por: string }[] = [
  { canal: "Growshop web", detalle: "Compra de Línea Pro en la web", puntos: 38, por: "DNI" },
  { canal: "MercadoLibre", detalle: "Compra de Race 3A y 3B", puntos: 31, por: "teléfono" },
  { canal: "Sede", detalle: "Retiro en la sede", puntos: 10, por: "carnet QR" },
  { canal: "WhatsApp", detalle: "Respondió la encuesta del retiro", puntos: 5, por: "teléfono" },
];

function Puntos({ s }: { s: Socio }) {
  const st = useStore();
  const [nuevos, setNuevos] = useState<MovimientoPuntos[]>([]);
  const movs = [...nuevos, ...movimientosPuntos(s)];
  const sumar = (c: (typeof CANALES)[number]) => {
    st.sumarPuntos(s.n, c.puntos, `${c.detalle.toLowerCase()}, identificado por ${c.por}`);
    setNuevos((x) => [{ canal: c.canal, detalle: c.detalle, puntos: c.puntos, fecha: HOY, identificado: c.por }, ...x]);
  };
  return (
    <div className="card">
      <div className="card-head">
        <h2>Holistic Points</h2>
        <IdeaTag>Holistic Points sin fricción</IdeaTag>
      </div>
      <div className="row between">
        <div>
          <span className={css.big}>{fmt(s.puntos)}</span> <span className="muted small">puntos de {primerNombre(s.nombre)}</span>
        </div>
        <Pill tone={s.nivel === "Cosecha" ? "violeta" : s.nivel === "Planta" ? "info" : "ok"}>Nivel {s.nivel}</Pill>
      </div>
      <p className="small muted">Se suman solos en todos los canales con el DNI o el teléfono. Nadie carga códigos. Probá una compra:</p>
      <div className="chips" style={{ marginBottom: 12 }}>
        {CANALES.map((c) => <button key={c.canal} type="button" className="chip" onClick={() => sumar(c)}>{c.canal} · +{c.puntos}</button>)}
      </div>
      <div className="stack tight">
        {movs.slice(0, 6).map((m, i) => (
          <div key={i} className={css.mov}>
            <span className={css.canal}>{m.canal}</span>
            <span style={{ minWidth: 0, flex: 1 }} className="small">{m.detalle}<span className="tiny muted" style={{ display: "block" }}>identificado por {m.identificado} · {m.fecha === HOY ? "hoy" : fechaDiaMes(m.fecha)}</span></span>
            <b className="ok-text mono">+{m.puntos}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Niveles ---------------- */

function Niveles({ s }: { s: Socio }) {
  const st = useStore();
  const prox = proximoNivel(s);
  const cuenta = NIVELES.map((nv) => ({ label: nv.id, value: st.socios.filter((x) => x.nivel === nv.id).length, color: nv.id === "Semilla" ? "#258a4e" : nv.id === "Planta" ? "#217fae" : "#7356d0" }));
  return (
    <div className="card">
      <div className="card-head">
        <h2>Niveles de socio</h2>
        <IdeaTag>Niveles de socio</IdeaTag>
      </div>
      <div className="grid g3" style={{ gap: 8 }}>
        {NIVELES.map((nv) => (
          <div key={nv.id} className={css.nivel} style={{ borderColor: nv.id === s.nivel ? nv.color : undefined }}>
            <b style={{ color: nv.color }}>{nv.id}</b>
            <span className="tiny muted">{nv.requisito}</span>
            <ul>{nv.beneficios.map((b) => <li key={b}>{b}</li>)}</ul>
            {nv.id === s.nivel && <span className="pill" style={{ alignSelf: "flex-start" }}>{primerNombre(s.nombre)} está acá</span>}
          </div>
        ))}
      </div>
      <p className="small" style={{ margin: "12px 0" }}>{prox.siguiente ? <>A {s.nombre} {prox.falta.toLowerCase()} para llegar a <b>{prox.siguiente}</b>.</> : <>{s.nombre} ya está en <b>Cosecha</b>, el nivel más alto.</>}</p>
      <Donut data={cuenta} size={120} center={st.socios.length} sub="socios" />
    </div>
  );
}

/* ---------------- Pasaporte de sabores ---------------- */

function Pasaporte({ s }: { s: Socio }) {
  const st = useStore();
  const p = pasaporte(s, st.retiros);
  const falta = p.insignias.find((i) => !i.completa);
  const sugerida = falta ? GENETICAS.find((g) => g.familia === falta.familia && g.disponible && !p.sellos.find((x) => x.gen === g.id)?.probada) : undefined;
  return (
    <div className="card">
      <div className="card-head">
        <h2>Pasaporte de sabores</h2>
        <IdeaTag>Pasaporte de sabores</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>{s.nombre} probó {p.probadas} de {GENETICAS.length} genéticas del club.</p>
      <div className={css.sellos}>
        {p.sellos.map((x) => (
          <div key={x.gen} className={`${css.sello} ${x.probada ? css.selloOk : ""}`} style={x.probada ? { borderColor: GEN[x.gen].color, color: tintaGen(GEN[x.gen].color) } : undefined}>
            <span className={css.selloCirculo} style={x.probada ? { background: GEN[x.gen].color } : undefined}>{x.probada ? "✓" : "?"}</span>
            <span className="tiny">{GEN[x.gen].nombre}</span>
            <span className="tiny muted">{GEN[x.gen].familia}</span>
          </div>
        ))}
      </div>
      <div className="small muted" style={{ margin: "12px 0 6px" }}>Insignias por familia</div>
      <div className="chips">
        {p.insignias.map((i) => (
          <span key={i.familia} className={`pill ${i.completa ? "ok" : ""}`} style={i.completa ? undefined : { opacity: 0.55 }} title={`${i.ok} de ${i.total}`}>
            {i.completa ? "★" : "☆"} {i.nombre}
          </span>
        ))}
      </div>
      {sugerida && falta && (
        <div className="row between" style={{ marginTop: 12 }}>
          <span className="small">Para la insignia <b>{falta.nombre}</b> le falta probar <b style={{ color: tintaGen(sugerida.color) }}>{sugerida.nombre}</b>.</span>
          <button type="button" className="btn ghost sm" onClick={() => st.toast(`Sugerencia enviada a ${s.nombre}: probar ${sugerida.nombre} para completar ${falta.nombre}`)}>Sugerírsela</button>
        </div>
      )}
    </div>
  );
}

/* ---------------- Resumen anual ---------------- */

function ResumenAnual({ s }: { s: Socio }) {
  const st = useStore();
  const r = resumenAnual(s, st.retiros);
  const fav = r.favorita ? GEN[r.favorita] : undefined;
  return (
    <div className="card">
      <div className="card-head">
        <h2>Resumen anual personal</h2>
        <IdeaTag>Resumen anual personal</IdeaTag>
      </div>
      <div className={css.share} style={{ ["--c" as string]: fav?.color ?? "#258a4e" }}>
        <div className={css.shareTop}>
          <span className={css.shareMarca}>HOLISTIC</span>
          <span style={{ fontSize: 12, fontWeight: 600 }}>Tu 2026 en el club</span>
        </div>
        <div className={css.shareNombre}>{s.nombre}</div>
        <div className={css.shareFrase}>{r.frase}</div>
        <div className={css.shareGrid}>
          <div><b>{fmt(r.gramos)} g</b><span>retirados</span></div>
          <div><b>{r.retiros}</b><span>visitas</span></div>
          <div><b style={{ color: fav ? tintaGen(fav.color) : undefined }}>{fav?.nombre ?? "—"}</b><span>tu favorita</span></div>
          <div><b>{r.familias}</b><span>familias de sabor</span></div>
          <div><b>{r.talleres}</b><span>{r.talleres === 1 ? "taller" : "talleres"}</span></div>
          <div><b>{fmt(s.puntos)}</b><span>Holistic Points</span></div>
        </div>
        <div className={css.shareFoot}>
          <span>Nivel {s.nivel} · {r.meses} meses con retiros</span>
          <span>{r.horario.replace("Suele venir", "Venís")}</span>
        </div>
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button type="button" className="btn green sm" onClick={() => st.toast(`Imagen lista para que ${primerNombre(s.nombre)} la comparta en Instagram`)}>Compartir en Instagram</button>
        <button type="button" className="btn ghost sm" onClick={() => st.toast(`Resumen enviado por WhatsApp a ${s.nombre}`)}>Enviar por WhatsApp</button>
        <button type="button" className="btn ghost sm" onClick={() => st.toast(`Programado: el 15/12 cada uno de los ${st.socios.length} socios recibe su resumen`)}>Programar para todos</button>
      </div>
    </div>
  );
}

/* ---------------- Votación ---------------- */

function VotacionCard({ s }: { s: Socio }) {
  const st = useStore();
  const club = useClub();
  const { filas, total } = useVotacion();
  const faltan = Math.max(0, st.socios.length - total);
  const lider = [...filas].sort((a, b) => b.votos - a.votos)[0];
  const recordado = club.enviados["voto-recordatorio"];
  return (
    <div className="card">
      <div className="card-head">
        <h2>Votación de la próxima genética</h2>
        <IdeaTag>Votación de la próxima genética</IdeaTag>
      </div>
      <div className={css.anterior}>
        <div className="row between small" style={{ marginBottom: 6 }}>
          <b>Ronda anterior · cerró el {fechaCorta(VOTACION_ANTERIOR.cierre)}</b>
          <Pill tone="violeta">Ganó Purple Punch</Pill>
        </div>
        <BarsH rows={VOTACION_ANTERIOR.resultados.map((r) => ({ label: r.nombre, value: r.votos, color: r.color, note: `${Math.round((r.votos / VOTACION_ANTERIOR.total) * 100)}%` }))} unit=" votos" height={6} />
        <div className="tiny muted" style={{ marginTop: 6 }}>Ya está sembrada: {GEN.purple.proxima}</div>
      </div>
      <div className="row between" style={{ margin: "14px 0 8px" }}>
        <b className="small">Nueva ronda abierta · vota {s.nombre}</b>
        <span className="tiny muted">{total} votos</span>
      </div>
      <Votacion socio={s} mostrarSiempre />
      <div className="row" style={{ marginTop: 10 }}>
        <button type="button" className="btn ghost sm" disabled={!!recordado || faltan === 0} onClick={() => { marcarEnviado("voto-recordatorio", horaAhora()); st.toast(`Recordatorio enviado a los ${faltan} socios que todavía no votaron`); }}>{recordado ? `Recordatorio enviado ${recordado}` : `Recordar a ${faltan} que no votaron`}</button>
        <button type="button" className="btn ghost sm" onClick={() => st.toast(`Si cerrara hoy, gana ${lider.nombre} con ${lider.pct}%. El club la siembra en marzo.`)}>Ver quién ganaría</button>
      </div>
    </div>
  );
}

/* ---------------- Cumpleaños ---------------- */

function Cumpleanos() {
  const st = useStore();
  const club = useClub();
  const proximos = st.socios
    .map((s) => {
      const fecha = `${HOY.slice(0, 4)}-${s.cumple}`;
      return { s, d: dias(fecha), fecha };
    })
    .filter((x) => x.d >= 0 && x.d <= 10)
    .sort((a, b) => a.d - b.d);
  return (
    <div className="card">
      <div className="card-head">
        <h2>Regalo de cumpleaños</h2>
        <IdeaTag>Regalo de cumpleaños</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>A las 9 de la mañana del cumple sale solo: 100 Holistic Points, 10% en el growshop toda la semana y un saludo por WhatsApp.</p>
      <div className="stack tight">
        {proximos.slice(0, 6).map(({ s, d, fecha }) => {
          const enviado = club.enviados[`cumple-${s.n}`];
          return (
            <div key={s.n} className={`${css.mov} ${d === 0 ? css.hoy : ""}`}>
              <Avatar nombre={s.nombre} n={s.n} size={32} />
              <span style={{ minWidth: 0, flex: 1 }}>
                <b className="small">{s.nombre}</b> <span className="mono tiny muted">#{s.n}</span>
                <span className="tiny muted" style={{ display: "block" }}>{d === 0 ? "Cumple hoy" : `Cumple el ${fechaDiaMes(fecha)}, en ${d} días`} · {s.nivel}</span>
              </span>
              {d === 0 ? (
                <button type="button" className="btn green sm" disabled={!!enviado} onClick={() => { st.sumarPuntos(s.n, 100, `regalo de cumpleaños para ${s.nombre}`); marcarEnviado(`cumple-${s.n}`, horaAhora()); }}>{enviado ? `Enviado ${enviado}` : "Enviar regalo ahora"}</button>
              ) : (
                <Pill>Programado</Pill>
              )}
            </div>
          );
        })}
        {!proximos.length && <div className="empty">No hay cumpleaños en los próximos días.</div>}
      </div>
    </div>
  );
}

/* ---------------- Socios que se alejan ---------------- */

function mensajeReconectar(s: Socio, stock: Record<GeneticaId, number>, d: number): string {
  const fav = s.fav.find((g) => stock[g] > 0);
  const flor = fav ? `Hay ${GEN[fav].nombre}, tu favorita, de un lote nuevo.` : "Llegaron lotes nuevos.";
  const cuota = s.cuota !== "Al día" ? " Si la cuota es un problema, escribinos y lo charlamos." : "";
  return `Hola ${primerNombre(s.nombre)}, hace ${d} días que no te vemos por el club. ${flor} ¿Te reservo un turno esta semana?${cuota} Si te pasó algo, contanos: estamos para acompañarte.`;
}

function SeAlejan() {
  const st = useStore();
  const club = useClub();
  const lista = st.socios.filter((s) => dias(s.ultimoRetiro) < -35).sort((a, b) => a.ultimoRetiro.localeCompare(b.ultimoRetiro));
  const [editando, setEditando] = useState<Record<number, string>>({});
  const enviar = (s: Socio, texto: string) => {
    marcarEnviado(`aleja-${s.n}`, horaAhora());
    st.addAudit("Mensaje de reconexión", `WhatsApp a ${s.nombre} (#${s.n}): ${texto.slice(0, 60)}…`);
    st.toast(`Mensaje enviado por WhatsApp a ${s.nombre}`);
  };
  return (
    <div className="card mt">
      <div className="card-head">
        <h2>Socios que se alejan</h2>
        <div className="row">
          <span className="small muted">{lista.length} socios sin retirar hace más de 5 semanas</span>
          <IdeaTag>Detección de socios que se alejan</IdeaTag>
        </div>
      </div>
      <div className="grid g3">
        {lista.slice(0, 9).map((s) => {
          const d = -dias(s.ultimoRetiro);
          const texto = editando[s.n] ?? mensajeReconectar(s, st.stock, d);
          const enviado = club.enviados[`aleja-${s.n}`];
          return (
            <div key={s.n} className="card flat stack tight">
              <div className="row between">
                <span className="row nowrap" style={{ gap: 8 }}><Avatar nombre={s.nombre} n={s.n} size={30} /><b className="small">{s.nombre}</b></span>
                <Pill tone={d > 50 ? "crit" : "warn"}>{d} días</Pill>
              </div>
              <div className="tiny muted">Último retiro {fechaCorta(s.ultimoRetiro)} · {s.objetivo} · cuota {s.cuota.toLowerCase()}</div>
              <textarea value={texto} onChange={(e) => setEditando((x) => ({ ...x, [s.n]: e.target.value }))} rows={4} className={css.msg} aria-label={`Mensaje para ${s.nombre}`} />
              <button type="button" className="btn green sm" disabled={!!enviado} onClick={() => enviar(s, texto)}>{enviado ? `Enviado ${enviado} ✓` : "Enviar por WhatsApp"}</button>
            </div>
          );
        })}
      </div>
      {lista.length > 9 && <p className="tiny muted" style={{ margin: "10px 0 0" }}>Y {lista.length - 9} más en la misma situación.</p>}
    </div>
  );
}

/* ---------------- Aliados ---------------- */

function Aliados() {
  const st = useStore();
  return (
    <div className="card">
      <div className="card-head">
        <h2>Beneficios con aliados</h2>
        <IdeaTag>Beneficios con aliados</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>Comercios amigos que el socio ve en la app. Muestra su carnet y listo. Nombres de ejemplo.</p>
      <div className="stack tight">
        {ALIADOS.map((a) => (
          <div key={a.id} className={css.mov}>
            <span className={css.aliado} style={{ background: a.color }}>{a.nombre[0]}</span>
            <span style={{ minWidth: 0, flex: 1 }}>
              <b className="small">{a.nombre}</b>
              <span className="tiny muted" style={{ display: "block" }}>{a.rubro} · usado {a.usos} veces este mes</span>
            </span>
            <button type="button" className="chip" onClick={() => st.toast(`${a.beneficio} en ${a.nombre}: código enviado a la app`)}>{a.beneficio}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Muro ---------------- */

function Muro() {
  const st = useStore();
  const [posts, setPosts] = useState<Post[]>(MURO);
  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const pendientes = posts.filter((p) => p.estado === "Pendiente");
  const publicados = posts.filter((p) => p.estado === "Publicado");
  const moderar = (id: string, ok: boolean) => {
    const p = posts.find((x) => x.id === id);
    setPosts((x) => (ok ? x.map((y) => (y.id === id ? { ...y, estado: "Publicado" } : y)) : x.filter((y) => y.id !== id)));
    st.toast(ok ? "Publicación aprobada: ya se ve en la app" : `Publicación rechazada. Se le explicó a ${st.socio(p?.socio ?? 0)?.nombre ?? "el socio"} el motivo.`);
  };
  return (
    <div className="card">
      <div className="card-head">
        <h2>Muro de la comunidad</h2>
        <IdeaTag>Muro de la comunidad</IdeaTag>
      </div>
      {pendientes.length > 0 && (
        <div className="stack tight" style={{ marginBottom: 12 }}>
          <div className="small muted">Para moderar ({pendientes.length})</div>
          {pendientes.map((p) => (
            <div key={p.id} className={css.post} style={{ borderColor: p.alerta ? "var(--crit-line)" : "var(--warn-line)" }}>
              <div className="row between small"><b>{st.socio(p.socio)?.nombre}</b><span className="tiny muted">{p.tipo}</span></div>
              <p className="small" style={{ margin: "4px 0" }}>{p.texto}</p>
              {p.alerta && <div className="tiny crit-text" style={{ marginBottom: 6 }}>⚠ {p.alerta}</div>}
              <div className="row">
                <button type="button" className="btn green sm" onClick={() => moderar(p.id, true)}>Aprobar</button>
                <button type="button" className="btn danger sm" onClick={() => moderar(p.id, false)}>Rechazar</button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className={css.muro}>
        {publicados.map((p) => (
          <div key={p.id} className={css.post}>
            <div className={css.foto} style={{ ["--c" as string]: p.color }}>
              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 21v-7M12 14c-3-1-6-4-6-9 3 0 5 2 6 4 1-2 3-4 6-4 0 5-3 8-6 9z" /></svg>
            </div>
            <div className="row between small" style={{ marginTop: 6 }}>
              <b>{st.socio(p.socio)?.nombre}</b>
              <span className="tiny muted">{p.tipo}</span>
            </div>
            <p className="small" style={{ margin: "4px 0 6px" }}>{p.texto}</p>
            <button type="button" className={`chip ${likes[p.id] ? "on" : ""}`} onClick={() => setLikes((x) => ({ ...x, [p.id]: !x[p.id] }))}>♥ {p.likes + (likes[p.id] ? 1 : 0)}</button>
          </div>
        ))}
      </div>
      <p className="tiny muted" style={{ margin: "10px 0 0" }}>Moderado por el club: no se permite comercializar ni dar indicaciones médicas. Publicado el {fechaCorta(sumarDias(HOY, -2))}.</p>
    </div>
  );
}
