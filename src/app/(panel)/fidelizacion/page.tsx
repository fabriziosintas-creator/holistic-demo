"use client";

// Fidelización como campeonato: los Holistic Points arman una tabla de
// posiciones (posición en cursiva expandida, diferencia al líder en mono) y
// los logros son medallas propias dibujadas. El resumen del año para compartir
// es la misma pieza que ve el socio en su app.

import { motion } from "motion/react";
import { useState, type CSSProperties } from "react";
import { Bandera, CajaCambios } from "@/components/carrera";
import { Votacion, useVotacion } from "@/components/club/compartidos";
import { Avatar, SocioSelect, tintaGen } from "@/components/club/piezas";
import { idClub, marcarEnviado, setClub, useClub } from "@/components/club/useClub";
import { EMBLEMA_FAMILIA, MEDALLA_NIVEL, Medalla } from "@/components/club2/Medalla";
import { Icono } from "@/components/Icono";
import { BarraLiquida, Odometro, Reloj } from "@/components/marca2/Instrumentos";
import { Ola } from "@/components/marca2/Ola";
import { PanelFoto, type LineaFoto } from "@/components/marca2/PanelFoto";
import { GenTag, IdeaTag, PageHead, Radar } from "@/components/ui";
import { GEN, GENETICAS, OBJETIVOS, TERPENOS, type Genetica, type GeneticaId, type Nivel, type Objetivo, type Socio } from "@/lib/data";
import {
  ALIADOS, MOMENTOS, MURO, NIVELES, SABORES, VOTACION_ANTERIOR, eligenMismoObjetivo, movimientosPuntos, pasaporte, perfilGustos,
  primerNombre, proximoNivel, recomendar, resumenAnual, type Momento, type MovimientoPuntos, type Post, type Sabor,
} from "@/lib/data/club";
import { FOTOS, type Foto } from "@/lib/fotos";
import { HOY, dias, fechaCorta, fechaDiaMes, fmt, horaAhora, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import css from "./fidelizacion.module.css";

// Cada genética tiene el color de una línea: la foto de su flor sale en ese duotono (igual que en el resumen del socio).
const LINEA_GEN: Record<GeneticaId, LineaFoto> = { gorilla: "verde", amnesia: "celeste", northern: "violeta", bluedream: "rosa", critical: "elite", purple: "elite" };
const ORDEN_NIVEL: Record<Nivel, number> = { Semilla: 1, Planta: 2, Cosecha: 3 };
/** Tabla del campeonato: más puntos primero; si empatan, el socio más antiguo. */
const ordenar = (socios: Socio[]) => [...socios].sort((a, b) => b.puntos - a.puntos || a.n - b.n);
// Sobre el dorado el texto va oscuro (contraste AA).
const tintaSobre = (color: string) => (color === "#c98a0e" || color === "var(--elite)" ? "#1d1600" : "#fff");

export default function FidelizacionPage() {
  const st = useStore();
  const [n, setN] = useState(1023);
  const s = st.socio(n) ?? st.socios[0];
  return (
    <div className={css.pagina}>
      <PageHead fase="Club · fidelización" titulo="Fidelización" lead="Que cada socio sienta que el club lo conoce. Elegí un socio para ver su sommelier, sus puntos, su pasaporte y su resumen del año.">
        <SocioSelect value={s.n} onChange={setN} label="" style={{ minWidth: 220 }} />
      </PageHead>
      <div className={css.carrera}>
        <Campeonato s={s} onElegir={setN} />
        <Puntos key={`p${s.n}`} s={s} />
      </div>
      <Sommelier key={s.n} s={s} />
      <div className={css.dos}>
        <Niveles s={s} />
        <Pasaporte s={s} />
      </div>
      <div className={css.dos}>
        <ResumenAnual s={s} />
        <VotacionCard s={s} />
      </div>
      <div className={css.dos}>
        <Cumpleanos />
        <Aliados />
      </div>
      <SeAlejan />
      <Muro />
    </div>
  );
}

/* ---------------- Campeonato: tabla de posiciones ---------------- */

const PUESTOS = 8;

function Campeonato({ s, onElegir }: { s: Socio; onElegir: (n: number) => void }) {
  const st = useStore();
  const tabla = ordenar(st.socios);
  const lider = tabla[0]?.puntos || 1;
  const pos = tabla.findIndex((x) => x.n === s.n);
  const arriba = tabla.slice(0, PUESTOS).map((x, i) => ({ x, p: i + 1 }));
  // Si el socio elegido está más abajo, se muestra su pelea: el de adelante, él y el de atrás.
  const desde = Math.max(PUESTOS, pos - 1);
  const abajo = pos >= PUESTOS ? tabla.slice(desde, pos + 2).map((x, i) => ({ x, p: desde + i + 1 })) : [];
  return (
    <section className={`etq ${css.campeonato}`} aria-labelledby="campeonato-titulo">
      <div className={css.campHead}>
        <div>
          <span className="rotulo">Temporada 2026 · {st.socios.length} socios en carrera</span>
          <h2 id="campeonato-titulo">Campeonato Holistic Points</h2>
        </div>
        <span className={`mono ${css.campCorte}`}>Corte {fechaDiaMes(HOY)}</span>
      </div>
      <div className={css.tablaHead} aria-hidden="true">
        <span>Pos</span><span>Socio</span><span>Nivel</span><span>Pts</span><span>Dif.</span>
      </div>
      <ol className={css.tabla}>
        {arriba.map(({ x, p }) => <Fila key={x.n} x={x} p={p} lider={lider} on={x.n === s.n} onClick={() => onElegir(x.n)} />)}
        {abajo.length > 0 && <li className={css.corte} aria-hidden="true"><span /><span /><span /></li>}
        {abajo.map(({ x, p }) => <Fila key={x.n} x={x} p={p} lider={lider} on={x.n === s.n} onClick={() => onElegir(x.n)} />)}
      </ol>
      <p className={css.campPie}>Suman todos los canales: sede, growshop web, MercadoLibre, WhatsApp y talleres. Tocá un socio para ver su temporada.</p>
    </section>
  );
}

function Fila({ x, p, lider, on, onClick }: { x: Socio; p: number; lider: number; on: boolean; onClick: () => void }) {
  const nv = MEDALLA_NIVEL[x.nivel];
  return (
    <motion.li layout="position" transition={{ type: "spring", stiffness: 420, damping: 38 }} className={`${css.fila} ${on ? css.filaOn : ""} ${p === 1 ? css.filaP1 : ""}`}>
      <button type="button" onClick={onClick} aria-current={on ? "true" : undefined} aria-label={`Posición ${p}: ${x.nombre}, ${fmt(x.puntos)} puntos, nivel ${x.nivel}`}>
        <span className={`numero ${css.pos}`}>{p}</span>
        <span className={css.piloto}>
          <span className={css.pilotoNombre}><b>{x.nombre}</b><span className="mono">#{x.n}</span></span>
          <span className={css.traza} aria-hidden="true"><i style={{ width: `${Math.max(3, (x.puntos / lider) * 100)}%` }} /></span>
        </span>
        <Medalla cinta={false} size={24} color={nv.color} emblema={nv.marcha} titulo={`Nivel ${x.nivel}`} retraso={p * 40} className={css.filaMedalla} />
        <span className={`mono ${css.pts}`}>{fmt(x.puntos)}</span>
        <span className={`mono ${css.dif}`}>{p === 1 ? "Líder" : `−${fmt(lider - x.puntos)}`}</span>
      </button>
    </motion.li>
  );
}

/* ---------------- Holistic Points: la temporada del socio ---------------- */

const CANALES: { canal: MovimientoPuntos["canal"]; detalle: string; puntos: number; por: string }[] = [
  { canal: "Growshop web", detalle: "Compra de Línea Pro en la web", puntos: 38, por: "DNI" },
  { canal: "MercadoLibre", detalle: "Compra de Race 3A y 3B", puntos: 31, por: "teléfono" },
  { canal: "Sede", detalle: "Retiro en la sede", puntos: 10, por: "carnet QR" },
  { canal: "WhatsApp", detalle: "Respondió la encuesta del retiro", puntos: 5, por: "teléfono" },
];

function Puntos({ s }: { s: Socio }) {
  const st = useStore();
  const [nuevos, setNuevos] = useState<MovimientoPuntos[]>([]);
  const [salto, setSalto] = useState<{ pts: number; desde: number; hasta: number } | null>(null);
  const movs = [...nuevos, ...movimientosPuntos(s)];
  const tabla = ordenar(st.socios);
  const pos = tabla.findIndex((x) => x.n === s.n) + 1;
  const delante = pos > 1 ? tabla[pos - 2] : undefined;
  const segundo = pos === 1 ? tabla[1] : undefined;
  const nv = MEDALLA_NIVEL[s.nivel];
  const sumar = (c: (typeof CANALES)[number]) => {
    const total = s.puntos + c.puntos;
    const hasta = tabla.filter((x) => x.n !== s.n && (x.puntos > total || (x.puntos === total && x.n < s.n))).length + 1;
    st.sumarPuntos(s.n, c.puntos, `${c.detalle.toLowerCase()}, identificado por ${c.por}`);
    setNuevos((x) => [{ canal: c.canal, detalle: c.detalle, puntos: c.puntos, fecha: HOY, identificado: c.por }, ...x]);
    setSalto({ pts: c.puntos, desde: pos, hasta });
  };
  return (
    <section className={`etq ${css.puntos}`} aria-labelledby="puntos-titulo">
      <div className={css.cabeza}>
        <h2 id="puntos-titulo">Holistic Points</h2>
        <IdeaTag>Holistic Points sin fricción</IdeaTag>
      </div>
      <span className="rotulo">Temporada de {primerNombre(s.nombre)} · #{s.n}</span>
      <div className={css.marcador}>
        <span className={css.marcadorPos} aria-label={`Posición ${pos} de ${tabla.length}`}>
          <b className={`numero ${pos === 1 ? css.oro : ""}`}>P{pos}</b>
          <span className="mono">de {tabla.length}</span>
        </span>
        <span className={css.marcadorPts}>
          <span className={`numero ${css.marcadorNum}`}><Odometro valor={s.puntos} /></span>
          <span className="rotulo">puntos</span>
        </span>
        <Medalla color={nv.color} emblema={nv.marcha} size={58} titulo={`Medalla de nivel ${s.nivel}`} />
      </div>
      <p className={css.brecha}>
        {delante ? (
          <>A <b className="mono">{fmt(delante.puntos - s.puntos)} pts</b> de {delante.nombre}, que va P{pos - 1}.</>
        ) : segundo ? (
          <>Lidera el campeonato con <b className="mono">{fmt(s.puntos - segundo.puntos)} pts</b> de ventaja sobre {segundo.nombre}.</>
        ) : (
          <>Lidera el campeonato.</>
        )}
      </p>
      {salto && (
        <p className={css.salto} aria-live="polite">
          <span className="mono">+{salto.pts}</span>
          {salto.hasta < salto.desde ? <>Pasa de <b>P{salto.desde}</b> a <b>P{salto.hasta}</b></> : <>Sigue <b>P{salto.hasta}</b></>}
        </p>
      )}
      <p className="small muted" style={{ margin: "4px 0 8px" }}>Se suman solos en todos los canales con el DNI o el teléfono. Nadie carga códigos. Probá una compra:</p>
      <div className={css.canales}>
        {CANALES.map((c) => (
          <button key={c.canal} type="button" className={css.canalBtn} onClick={() => sumar(c)}>
            <span>{c.canal}</span><b className="mono">+{c.puntos}</b>
          </button>
        ))}
      </div>
      <ol className={css.movs} aria-label="Últimos movimientos de puntos">
        {movs.slice(0, 6).map((m, i) => (
          <li key={i}>
            <span className="mono">{m.fecha === HOY ? "hoy" : fechaDiaMes(m.fecha)}</span>
            <span className={css.movTexto}><b>{m.detalle}</b><span className="rotulo">{m.canal} · por {m.identificado}</span></span>
            <b className={`mono ${css.mas}`}>+{m.puntos}</b>
          </li>
        ))}
      </ol>
    </section>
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

  const grupo = <T extends string>(titulo: string, opciones: readonly T[], valor: T, set: (v: T) => void) => (
    <div role="group" aria-label={titulo}>
      <span className={`rotulo ${css.rotuloBloque}`}>{titulo}</span>
      <div className="chips">{opciones.map((o) => <button key={o} type="button" className={`chip ${valor === o ? "on" : ""}`} aria-pressed={valor === o} onClick={() => set(o)}>{o}</button>)}</div>
    </div>
  );

  return (
    <section className={`etq ${css.somm}`} aria-labelledby="somm-titulo">
      <div className={css.cabeza}>
        <h2 id="somm-titulo">Sommelier de genéticas</h2>
        <IdeaTag>Sommelier de genéticas</IdeaTag>
      </div>
      <div className={css.sommGrid}>
        <div className={css.sommLado}>
          <div className={css.socioFila}>
            <Avatar nombre={s.nombre} n={s.n} size={40} />
            <div style={{ minWidth: 0 }}>
              <b>{s.nombre}</b> <span className="mono muted small">#{s.n}</span>
              <div className="small muted">{perfil.frase}</div>
            </div>
          </div>
          {grupo("¿Qué busca?", OBJETIVOS, objetivo, setObjetivo)}
          {grupo("¿Qué sabor?", SABORES, sabor, setSabor)}
          {grupo("¿Para qué momento?", MOMENTOS, momento, setMomento)}
          <div className={css.sep} />
          <div>
            <span className={`rotulo ${css.rotuloBloque}`}>Sus favoritas y lo que hay hoy</span>
            <div className="stack tight">
              {s.fav.map((g) => (
                <div key={g} className="row between small">
                  <GenTag gen={g} />
                  <span className={`mono ${st.stock[g] > 0 ? "muted" : "warn-text"}`}>{st.stock[g] > 0 ? `${st.stock[g]} g en stock` : GEN[g].disponible ? "Sin stock" : "Llega en febrero"}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <span className={`rotulo ${css.rotuloBloque}`}>Lo que eligen los {nSocios} socios que buscan «{objetivo.toLowerCase()}»</span>
            <ul className={css.comunidad}>
              {comunidad.slice(0, 4).map((c) => (
                <li key={c.gen}>
                  <span className={css.comNombre}>{GEN[c.gen].nombre}</span>
                  <span className={css.comBarra}><i style={{ width: `${c.pct}%`, background: GEN[c.gen].color }} /></span>
                  <span className="mono">{c.pct}%</span>
                  <span className="mono muted">{c.socios} socios</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {top ? (
          <div className={css.sommRec}>
            <div className={css.rec}>
              <PanelFoto foto={FOTOS.tricomas} linea={LINEA_GEN[top.gen]} sizes="(max-width: 1000px) 100vw, 640px" enfoque="50% 45%" className={css.recFoto}>
                <span className={css.recTexto}>
                  <span className="rotulo">Recomendación para hoy</span>
                  <b className="numero">{GEN[top.gen].nombre}</b>
                  <span className="mono">{GEN[top.gen].tipo} · {GEN[top.gen].terp} · THC {GEN[top.gen].thc}%</span>
                </span>
                <Ola sentido="horizontal" className={css.recOla} color="var(--panel)" respira={false} />
              </PanelFoto>
              <div className={css.recCuerpo}>
                <div className={css.afinidad}>
                  <Reloj valor={top.pct / 100} zona={[0.8, 1]} etiqueta={`Afinidad con ${GEN[top.gen].nombre}`} />
                  <span><b className="numero">{top.pct}%</b><span className="rotulo">afinidad</span></span>
                </div>
                <div className={css.recBody}>
                  <Radar
                    axes={TERPENOS.map((t) => ({ label: t[0].toUpperCase() + t.slice(1), value: GEN[top.gen].terpenos[t], max: 0.72 }))}
                    color={GEN[top.gen].color}
                    size={210}
                    compare={perfil.nRetiros ? { values: TERPENOS.map((t) => perfil.terpenos[t]), color: "var(--muted)" } : undefined}
                  />
                  <div style={{ minWidth: 0 }}>
                    <span className={`rotulo ${css.rotuloBloque}`}>Por qué</span>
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
            </div>
            <ol className={css.alts} start={2} aria-label="Otras opciones">
              {recs.slice(1, 4).map((r, i) => (
                <li key={r.gen} style={{ "--c": GEN[r.gen].color } as CSSProperties}>
                  <span className={`numero ${css.altPos}`}>P{i + 2}</span>
                  <span className={css.altTexto}>
                    <b>{GEN[r.gen].nombre}</b>
                    <span className="tiny muted">{r.razones[0]}</span>
                  </span>
                  <span className="mono">{r.pct}%</span>
                </li>
              ))}
            </ol>
            {nueva && (
              <div className={css.nueva}>
                <Bandera tipo="azul" size={20} />
                <div style={{ flex: 1, minWidth: 0 }}>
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
      <p className={css.aclara}>Cruza el stock real de cada lote, el historial y las puntuaciones del socio y lo que eligen los socios con el mismo objetivo. Es una sugerencia de gusto, no una indicación médica.</p>
    </section>
  );
}

/* ---------------- Niveles ---------------- */

function Niveles({ s }: { s: Socio }) {
  const st = useStore();
  const prox = proximoNivel(s);
  const cuenta = NIVELES.map((nv) => ({ id: nv.id, color: nv.color, n: st.socios.filter((x) => x.nivel === nv.id).length }));
  const total = st.socios.length || 1;
  const sig = prox.siguiente ? NIVELES.find((nv) => nv.id === prox.siguiente) : undefined;
  return (
    <section className={`card ${css.bloque}`} aria-labelledby="niveles-titulo">
      <div className={css.cabeza}>
        <h2 id="niveles-titulo">Niveles de socio</h2>
        <IdeaTag>Niveles de socio</IdeaTag>
      </div>
      <div className={css.niveles}>
        {NIVELES.map((nv, i) => {
          const m = MEDALLA_NIVEL[nv.id];
          const on = nv.id === s.nivel;
          const ganada = ORDEN_NIVEL[nv.id] <= ORDEN_NIVEL[s.nivel];
          return (
            <div key={nv.id} className={`${css.nivel} ${on ? css.nivelOn : ""}`} style={{ "--c": nv.color } as CSSProperties}>
              <Medalla color={m.color} emblema={m.marcha} size={54} ganada={ganada} retraso={i * 90} titulo={`Medalla ${nv.id}: ${ganada ? "ganada" : "todavía no"}`} />
              <b className={css.nivelNombre}>{nv.id}</b>
              <span className="rotulo">{nv.requisito}</span>
              <ul>{nv.beneficios.map((b) => <li key={b}>{b}</li>)}</ul>
              {on && <span className={css.aca}>{primerNombre(s.nombre)} está acá</span>}
            </div>
          );
        })}
      </div>
      <div className={css.progreso}>
        {prox.siguiente ? (
          <>
            <p className="small" style={{ margin: 0 }}>A {s.nombre} {prox.falta.toLowerCase()} para llegar a <b>{prox.siguiente}</b>.</p>
            <BarraLiquida valor={prox.avance / 100} color={sig?.color} titulo={`Camino a ${prox.siguiente}: ${prox.avance}%`} />
            <span className="mono tiny muted">{prox.avance}% del camino a {prox.siguiente}</span>
          </>
        ) : (
          <p className="small" style={{ margin: 0 }}>{s.nombre} ya está en <b>Cosecha</b>, el nivel más alto.</p>
        )}
      </div>
      <div>
        <span className={`rotulo ${css.rotuloBloque}`}>El club por nivel · {st.socios.length} socios</span>
        <div className={css.reparto} role="img" aria-label={cuenta.map((c) => `${c.id}: ${c.n}`).join(", ")}>
          {cuenta.map((c) => <i key={c.id} style={{ flexGrow: c.n / total, background: c.color }} />)}
        </div>
        <div className={css.repartoLeyenda}>
          {cuenta.map((c) => <span key={c.id}><i style={{ background: c.color }} />{c.id} <b className="mono">{c.n}</b></span>)}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Pasaporte de sabores ---------------- */

// Cada sello del pasaporte cae con su propia inclinación (fija, para que no cambie entre servidor y cliente).
const GIRO = [-3, 2.5, -1.5, 3, -2.5, 1.5];

function colorFamilia(f: Genetica["familia"]): string {
  return GENETICAS.find((g) => g.familia === f && g.disponible)?.color ?? "var(--verde)";
}

function Pasaporte({ s }: { s: Socio }) {
  const st = useStore();
  const p = pasaporte(s, st.retiros);
  const falta = p.insignias.find((i) => !i.completa);
  const sugerida = falta ? GENETICAS.find((g) => g.familia === falta.familia && g.disponible && !p.sellos.find((x) => x.gen === g.id)?.probada) : undefined;
  const ganadas = p.insignias.filter((i) => i.completa).length;
  return (
    <section className={`card ${css.bloque}`} aria-labelledby="pasaporte-titulo">
      <div className={css.cabeza}>
        <h2 id="pasaporte-titulo">Pasaporte de sabores</h2>
        <IdeaTag>Pasaporte de sabores</IdeaTag>
      </div>
      <p className="small muted" style={{ margin: 0 }}>{s.nombre} probó <b className="mono">{p.probadas}</b> de {GENETICAS.length} genéticas del club.</p>
      <div className={css.sellos}>
        {p.sellos.map((x, i) => {
          const g = GEN[x.gen];
          return (
            <div
              key={x.gen}
              className={`${css.sello} ${x.probada ? css.selloOk : ""}`}
              style={x.probada ? ({ "--c": g.color, "--k": tintaSobre(g.color), "--giro": `${GIRO[i % GIRO.length]}deg`, animationDelay: `${i * 70}ms` } as CSSProperties) : undefined}
            >
              <span className={css.selloMarca} aria-hidden="true">{x.probada ? <Icono nombre="check" size={16} /> : null}</span>
              <b>{g.nombre}</b>
              <span className="rotulo">{x.probada ? g.familia : "Sin probar"}</span>
            </div>
          );
        })}
      </div>
      <div className={css.medallero}>
        <span className={`rotulo ${css.rotuloBloque}`}>Medallero por familia · {ganadas} de {p.insignias.length}</span>
        <ul>
          {p.insignias.map((ins, i) => {
            const color = colorFamilia(ins.familia);
            return (
              <li key={ins.familia}>
                <Medalla color={color} tinta={tintaSobre(color)} emblema={EMBLEMA_FAMILIA[ins.familia]} ganada={ins.completa} size={58} retraso={i * 80} titulo={`${ins.nombre}: ${ins.completa ? "ganada" : `${ins.ok} de ${ins.total}`}`} />
                <b>{ins.nombre}</b>
                <span className="mono">{ins.ok} de {ins.total}</span>
              </li>
            );
          })}
        </ul>
      </div>
      {sugerida && falta && (
        <div className={css.sugiere}>
          <span className="small">Para la medalla <b>{falta.nombre}</b> le falta probar <b style={{ color: tintaGen(sugerida.color) }}>{sugerida.nombre}</b>.</span>
          <button type="button" className="btn ghost sm" onClick={() => st.toast(`Sugerencia enviada a ${s.nombre}: probar ${sugerida.nombre} para completar ${falta.nombre}`)}>Sugerírsela</button>
        </div>
      )}
    </section>
  );
}

/* ---------------- Resumen anual: la imagen para compartir ---------------- */

function ResumenAnual({ s }: { s: Socio }) {
  const st = useStore();
  const r = resumenAnual(s, st.retiros);
  const favId = r.favorita;
  const fav = favId ? GEN[favId] : undefined;
  const nv = MEDALLA_NIVEL[s.nivel];
  return (
    <section className={`card ${css.bloque}`} aria-labelledby="resumen-titulo">
      <div className={css.cabeza}>
        <h2 id="resumen-titulo">Resumen anual personal</h2>
        <IdeaTag>Resumen anual personal</IdeaTag>
      </div>
      {/* La misma pieza que ve el socio en su app: foto de su flor en el duotono de la línea, cortada por la ola */}
      <figure className={css.share} aria-label={`Imagen para compartir: Tu 2026 en el club, de ${s.nombre}`}>
        <PanelFoto foto={FOTOS.tricomas} linea={favId ? LINEA_GEN[favId] : "verde"} sizes="(max-width: 900px) 100vw, 560px" enfoque="50% 40%" className={css.shareFoto}>
          <span className={css.shareMarca}>Holistic<sup>®</sup> Club</span>
          <span className={css.shareTitulo}>
            <span className="rotulo">Resumen · 2026</span>
            <b>Tu 2026 en el club</b>
          </span>
          <Ola sentido="horizontal" className={css.shareOla} color="var(--panel)" respira={false} />
        </PanelFoto>
        <div className={css.shareCuerpo}>
          <div className={css.shareNombre}>{s.nombre}</div>
          <div className={css.shareFrase}>{r.frase}</div>
          <div className={css.shareGrid}>
            <div><span className="rotulo">Retirados</span><b className="numero">{fmt(r.gramos)}<small> g</small></b></div>
            <div><span className="rotulo">Visitas</span><b className="numero">{r.retiros}</b></div>
            <div><span className="rotulo">Familias</span><b className="numero">{r.familias}</b></div>
            <div className={css.shareFav}><span className="rotulo">Tu favorita</span><b style={{ color: fav ? tintaGen(fav.color) : undefined }}>{fav?.nombre ?? "Sin retiros"}</b></div>
            <div><span className="rotulo">{r.talleres === 1 ? "Taller" : "Talleres"}</span><b className="numero">{r.talleres}</b></div>
            <div><span className="rotulo">Holistic Points</span><b className="numero">{fmt(s.puntos)}</b></div>
          </div>
          <div className={css.shareNivel}>
            <CajaCambios marcha={nv.marcha} size={50} />
            <span><b>Nivel {s.nivel}</b><small>{r.meses} meses con retiros · {r.horario.replace("Suele venir", "venís")}</small></span>
          </div>
        </div>
        <span className={css.shareCuadros} aria-hidden="true" />
      </figure>
      <div className="row" style={{ marginTop: 14 }}>
        <button type="button" className="btn green sm" onClick={() => st.toast(`Imagen lista para que ${primerNombre(s.nombre)} la comparta en Instagram`)}>Compartir en Instagram</button>
        <button type="button" className="btn ghost sm" onClick={() => st.toast(`Resumen enviado por WhatsApp a ${s.nombre}`)}>Enviar por WhatsApp</button>
        <button type="button" className="btn ghost sm" onClick={() => st.toast(`Programado: el 15/12 cada uno de los ${st.socios.length} socios recibe su resumen`)}>Programar para todos</button>
      </div>
    </section>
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
  const max = VOTACION_ANTERIOR.resultados[0]?.votos || 1;
  return (
    <section className={`card ${css.bloque}`} aria-labelledby="votacion-titulo">
      <div className={css.cabeza}>
        <h2 id="votacion-titulo">Votación de la próxima genética</h2>
        <IdeaTag>Votación de la próxima genética</IdeaTag>
      </div>
      <div className={css.anterior}>
        <div className={css.anteriorHead}>
          <span className="rotulo">Ronda anterior · cerró el {fechaCorta(VOTACION_ANTERIOR.cierre)}</span>
          <span className={css.gano}><Bandera tipo="cuadros" size={18} />Ganó Purple Punch</span>
        </div>
        <ol className={css.resultado}>
          {VOTACION_ANTERIOR.resultados.map((r, i) => (
            <li key={r.nombre}>
              <span className={`numero ${i === 0 ? css.oro : ""}`}>P{i + 1}</span>
              <span className={css.resNombre}>{r.nombre}</span>
              <span className={css.resBarra}><i style={{ width: `${(r.votos / max) * 100}%`, background: r.color }} /></span>
              <span className="mono">{r.votos} · {Math.round((r.votos / VOTACION_ANTERIOR.total) * 100)}%</span>
            </li>
          ))}
        </ol>
        <div className="tiny muted" style={{ marginTop: 6 }}>Ya está sembrada: {GEN.purple.proxima}</div>
      </div>
      <div className="row between" style={{ margin: "14px 0 8px" }}>
        <b className="small">Nueva ronda abierta · vota {s.nombre}</b>
        <span className="mono tiny muted">{total} votos</span>
      </div>
      <Votacion socio={s} mostrarSiempre />
      <div className="row" style={{ marginTop: 10 }}>
        <button type="button" className="btn ghost sm" disabled={!!recordado || faltan === 0} onClick={() => { marcarEnviado("voto-recordatorio", horaAhora()); st.toast(`Recordatorio enviado a los ${faltan} socios que todavía no votaron`); }}>{recordado ? `Recordatorio enviado ${recordado}` : `Recordar a ${faltan} que no votaron`}</button>
        <button type="button" className="btn ghost sm" onClick={() => st.toast(`Si cerrara hoy, gana ${lider.nombre} con ${lider.pct}%. El club la siembra en marzo.`)}>Ver quién ganaría</button>
      </div>
    </section>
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
    <section className={`card ${css.bloque}`} aria-labelledby="cumple-titulo">
      <div className={css.cabeza}>
        <h2 id="cumple-titulo">Regalo de cumpleaños</h2>
        <IdeaTag>Regalo de cumpleaños</IdeaTag>
      </div>
      <p className="small muted" style={{ margin: 0 }}>A las 9 de la mañana del cumple sale solo: 100 Holistic Points, 10% en el growshop toda la semana y un saludo por WhatsApp.</p>
      <ul className={css.lista}>
        {proximos.slice(0, 6).map(({ s, d, fecha }) => {
          const enviado = club.enviados[`cumple-${s.n}`];
          return (
            <li key={s.n} className={d === 0 ? css.hoy : ""}>
              <Avatar nombre={s.nombre} n={s.n} size={32} />
              <span className={css.listaTexto}>
                <span><b>{s.nombre}</b> <span className="mono tiny muted">#{s.n}</span></span>
                <span className="tiny muted">{d === 0 ? "Cumple hoy" : `Cumple el ${fechaDiaMes(fecha)}, en ${d} días`} · {s.nivel}</span>
              </span>
              {d === 0 ? (
                <button type="button" className="btn green sm" disabled={!!enviado} onClick={() => { st.sumarPuntos(s.n, 100, `regalo de cumpleaños para ${s.nombre}`); marcarEnviado(`cumple-${s.n}`, horaAhora()); }}>
                  <Icono nombre="regalo" size={15} />{enviado ? `Enviado ${enviado}` : "Enviar regalo ahora"}
                </button>
              ) : (
                <span className={`mono ${css.programado}`}>Programado · 9:00</span>
              )}
            </li>
          );
        })}
        {!proximos.length && <li className="empty">No hay cumpleaños en los próximos días.</li>}
      </ul>
    </section>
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
    <section className={`card ${css.bloque}`} aria-labelledby="alejan-titulo">
      <div className={css.cabeza}>
        <h2 id="alejan-titulo">Socios que se alejan</h2>
        <div className="row">
          <span className="small muted"><b className="mono">{lista.length}</b> socios sin retirar hace más de 5 semanas</span>
          <IdeaTag>Detección de socios que se alejan</IdeaTag>
        </div>
      </div>
      <div className={css.alejan}>
        {lista.slice(0, 9).map((s) => {
          const d = -dias(s.ultimoRetiro);
          const texto = editando[s.n] ?? mensajeReconectar(s, st.stock, d);
          const enviado = club.enviados[`aleja-${s.n}`];
          const lejos = d > 50;
          return (
            <div key={s.n} className={css.aleja}>
              <div className={css.alejaHead}>
                <Avatar nombre={s.nombre} n={s.n} size={30} />
                <b className="small">{s.nombre}</b>
                <span className={`${css.diasSin} ${lejos ? css.diasLejos : ""}`}>
                  <Bandera tipo={lejos ? "roja" : "amarilla"} size={15} />
                  <b className="numero">{d}</b> días
                </span>
              </div>
              <div className="rotulo">Último retiro {fechaCorta(s.ultimoRetiro)} · {s.objetivo} · cuota {s.cuota.toLowerCase()}</div>
              <textarea value={texto} onChange={(e) => setEditando((x) => ({ ...x, [s.n]: e.target.value }))} rows={4} className={css.msg} aria-label={`Mensaje para ${s.nombre}`} />
              <button type="button" className="btn green sm" disabled={!!enviado} onClick={() => enviar(s, texto)}>{enviado ? `Enviado ${enviado}` : "Enviar por WhatsApp"}</button>
            </div>
          );
        })}
      </div>
      {lista.length > 9 && <p className="tiny muted" style={{ margin: "10px 0 0" }}>Y {lista.length - 9} más en la misma situación.</p>}
    </section>
  );
}

/* ---------------- Aliados ---------------- */

function Aliados() {
  const st = useStore();
  return (
    <section className={`card ${css.bloque}`} aria-labelledby="aliados-titulo">
      <div className={css.cabeza}>
        <h2 id="aliados-titulo">Beneficios con aliados</h2>
        <IdeaTag>Beneficios con aliados</IdeaTag>
      </div>
      <p className="small muted" style={{ margin: 0 }}>Comercios amigos que el socio ve en la app. Muestra su carnet y listo. Nombres de ejemplo.</p>
      <ul className={css.lista}>
        {ALIADOS.map((a) => (
          <li key={a.id}>
            <span className={css.aliado} style={{ "--c": a.color } as CSSProperties} aria-hidden="true">{a.nombre[0]}</span>
            <span className={css.listaTexto}>
              <b>{a.nombre}</b>
              <span className="tiny muted">{a.rubro} · usado <span className="mono">{a.usos}</span> veces este mes</span>
            </span>
            <button type="button" className="chip" onClick={() => st.toast(`${a.beneficio} en ${a.nombre}: código enviado a la app`)}>{a.beneficio}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- Muro ---------------- */

// La foto de cada publicación sale en el duotono de la flor o del tema.
const FOTO_TIPO: Record<Post["tipo"], Foto> = { "Cultivo casero": FOTOS.plantinManos, Receta: FOTOS.laboratorio, Experiencia: FOTOS.tricomas };
const LINEA_COLOR: Record<string, LineaFoto> = { "#258a4e": "verde", "#217fae": "celeste", "#7356d0": "violeta", "#c8447e": "rosa" };

function Corazon({ lleno }: { lleno: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill={lleno ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />
    </svg>
  );
}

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
    <section className={`card ${css.bloque}`} aria-labelledby="muro-titulo">
      <div className={css.cabeza}>
        <h2 id="muro-titulo">Muro de la comunidad</h2>
        <IdeaTag>Muro de la comunidad</IdeaTag>
      </div>
      {pendientes.length > 0 && (
        <div className={css.moderar}>
          <span className={`rotulo ${css.rotuloBloque}`}>Para moderar · {pendientes.length}</span>
          <div className={css.moderarLista}>
            {pendientes.map((p) => (
              <div key={p.id} className={`${css.pendiente} ${p.alerta ? css.pendienteAlerta : ""}`}>
                <div className={css.pendienteHead}>
                  <Bandera tipo={p.alerta ? "roja" : "amarilla"} size={16} />
                  <b className="small">{st.socio(p.socio)?.nombre}</b>
                  <span className="rotulo">{p.tipo}</span>
                </div>
                <p className="small" style={{ margin: "6px 0" }}>{p.texto}</p>
                {p.alerta && <div className={css.alerta}>{p.alerta}</div>}
                <div className="row">
                  <button type="button" className="btn green sm" onClick={() => moderar(p.id, true)}>Aprobar</button>
                  <button type="button" className="btn danger sm" onClick={() => moderar(p.id, false)}>Rechazar</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className={css.muro}>
        {publicados.map((p) => (
          <article key={p.id} className={css.post}>
            <PanelFoto foto={FOTO_TIPO[p.tipo]} linea={LINEA_COLOR[p.color] ?? "elite"} sizes="(max-width: 700px) 100vw, 360px" className={css.postFoto}>
              <span className={css.postTipo}>{p.tipo}</span>
            </PanelFoto>
            <div className={css.postCuerpo}>
              <b className="small">{st.socio(p.socio)?.nombre}</b>
              <p className="small">{p.texto}</p>
              <button type="button" className={`${css.like} ${likes[p.id] ? css.likeOn : ""}`} aria-pressed={!!likes[p.id]} onClick={() => setLikes((x) => ({ ...x, [p.id]: !x[p.id] }))}>
                <Corazon lleno={!!likes[p.id]} /><span className="mono">{p.likes + (likes[p.id] ? 1 : 0)}</span>
              </button>
            </div>
          </article>
        ))}
      </div>
      <p className="tiny muted" style={{ margin: "10px 0 0" }}>Moderado por el club: no se permite comercializar ni dar indicaciones médicas. Publicado el {fechaCorta(sumarDias(HOY, -2))}.</p>
    </section>
  );
}
