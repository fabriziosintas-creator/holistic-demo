"use client";

// Ficha completa del socio: semáforo, carnet con QR dinámico, perfil de gustos,
// retiros, REPROCANN acompañado, cuidador, padrino, pausa/baja y legajo portable.
//
// Se abre expandiéndose desde la fila del padrón (motion, layoutId): la placa de
// la fila crece hasta ser la hoja y el mini-carnet crece hasta el dorsal de la
// cabecera. Esc, clic afuera o "Cerrar" la cierran y el foco vuelve a la fila.

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as RKeyboardEvent } from "react";
import { Bandera, type TipoBandera } from "@/components/carrera";
import { BarraLiquida } from "@/components/marca2/Instrumentos";
import { Ola } from "@/components/marca2/Ola";
import { AlertBox, BarsH, Columns, GenTag, IdeaTag, Pill, QR, Radar, Tabs } from "@/components/ui";
import { GEN, TERPENOS, type Socio } from "@/lib/data";
import {
  CUPO_SOCIOS, LISTA_ESPERA, LUZ_TEXTO, PASOS_RENOVACION, avisosReprocann, cuotaAdeudada, firma, ordenarEspera, perfilGustos, primerNombre, semaforo, type Luz,
} from "@/lib/data/club";
import { HOY, dias, fechaCorta, fmt, horaAhora, mesNombre, money, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import { CarnetDigital, hojaCss, imprimirHoja } from "./piezas";
import { marcarEnviado, setClub, useClub } from "./useClub";
import css from "./club.module.css";

export type TabFicha = "resumen" | "gustos" | "retiros" | "reprocann" | "membresia" | "legajo";

const TABS: { id: TabFicha; label: string }[] = [
  { id: "resumen", label: "Resumen" },
  { id: "gustos", label: "Perfil de gustos" },
  { id: "retiros", label: "Retiros" },
  { id: "reprocann", label: "REPROCANN" },
  { id: "membresia", label: "Pausa o baja" },
  { id: "legajo", label: "Legajo" },
];

/** Curva de la marca para todo lo que viaja entre la fila y la ficha. */
const VIAJE = { duration: 0.42, ease: [0.2, 0.8, 0.2, 1] as const };

/** Lo de adentro de la hoja aparece cuando la hoja ya casi terminó de crecer. */
const APARECE = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { delay: 0.16, duration: 0.26 } },
  exit: { opacity: 0, transition: { duration: 0.1 } },
};

const ENFOCABLES = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Bandera de carrera para cada luz del semáforo. */
export const BANDERA_LUZ: Record<Luz, TipoBandera> = { ok: "verde", warn: "amarilla", crit: "roja" };

const iniciales = (nombre: string) => nombre.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();

/** Semáforo de calle: rojo arriba, amarillo al medio, verde abajo. Se prende solo la del estado. */
export function Luces({ luz, grande }: { luz: Luz; grande?: boolean }) {
  return (
    <span className={`${css.luces} ${grande ? css.lucesGrande : ""}`} role="img" aria-label={`Semáforo ${LUZ_TEXTO[luz].toLowerCase()}`}>
      <i className={luz === "crit" ? css.lucesRoja : undefined} />
      <i className={luz === "warn" ? css.lucesAmarilla : undefined} />
      <i className={luz === "ok" ? css.lucesVerde : undefined} />
    </span>
  );
}

/** El carnet en chico: dorsal en la mitad verde y el semáforo en la blanca, como
 *  el carnet de verdad. Con `viaja`, comparte layoutId con la cabecera de la ficha. */
export function MiniCarnet({ socio, luz, viaja }: { socio: Socio; luz: Luz; viaja?: boolean }) {
  return (
    <motion.span layoutId={viaja ? `carnet-${socio.n}` : undefined} className={css.miniCarnet} style={{ borderRadius: 6 }} transition={VIAJE}>
      <span className={css.miniVerde}>
        <span className={css.miniIni} aria-hidden="true">{iniciales(socio.nombre)}</span>
        <motion.span layoutId={viaja ? `dorsal-${socio.n}` : undefined} className={css.miniNum} transition={VIAJE}>{socio.n}</motion.span>
        <Ola className={css.miniOla} color="var(--panel)" respira={false} />
      </span>
      <span className={css.miniBlanca}><Luces luz={luz} /></span>
    </motion.span>
  );
}

export function FichaSocio({ n, tab, onClose, onAbrir }: { n: number | null; tab?: TabFicha; onClose: () => void; onAbrir: (n: number, tab?: TabFicha) => void }) {
  const { socio } = useStore();
  const s = n != null ? socio(n) : undefined;
  const abierta = !!s;
  const quienAbrio = useRef<HTMLElement | null>(null);

  // Foco: se recuerda qué abrió la ficha (antes de que la hoja tome el foco) y se le devuelve al cerrarla.
  useLayoutEffect(() => {
    if (abierta) {
      if (!quienAbrio.current && document.activeElement instanceof HTMLElement) quienAbrio.current = document.activeElement;
    } else if (quienAbrio.current) {
      quienAbrio.current.focus({ preventScroll: true });
      quienAbrio.current = null;
    }
  }, [abierta]);

  useEffect(() => {
    if (!abierta) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [abierta, onClose]);

  return (
    <AnimatePresence>
      {s && <motion.div key="fondo" className={css.fichaFondo} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} aria-hidden="true" />}
      {s && <Hoja key={s.n} s={s} tab={tab ?? "resumen"} onClose={onClose} onAbrir={onAbrir} />}
    </AnimatePresence>
  );
}

function Hoja({ s, tab, onClose, onAbrir }: { s: Socio; tab: TabFicha; onClose: () => void; onAbrir: (n: number, tab?: TabFicha) => void }) {
  const club = useClub();
  const mem = club.membresia[s.n];
  const sem = semaforo(s);
  const titulo = useId();
  const hoja = useRef<HTMLDivElement>(null);
  const cerrar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cerrar.current?.focus({ preventScroll: true });
  }, []);

  // El foco queda adentro de la ficha mientras está abierta.
  const atrapar = (e: RKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !hoja.current) return;
    const f = Array.from(hoja.current.querySelectorAll<HTMLElement>(ENFOCABLES)).filter((el) => el.offsetParent !== null);
    if (!f.length) return;
    const primero = f[0];
    const ultimo = f[f.length - 1];
    if (e.shiftKey && document.activeElement === primero) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero.focus();
    }
  };

  return (
    <div className={css.fichaMarco}>
      <motion.div
        ref={hoja}
        layoutId={`ficha-${s.n}`}
        className={css.fichaHoja}
        style={{ borderRadius: 12 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titulo}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.3 } }}
        transition={VIAJE}
        onKeyDown={atrapar}
      >
        {/* La cabecera es la etiqueta: dorsal en verde | datos en blanco, cortados por la ola */}
        <header className={css.fichaCabeza}>
          <motion.div layoutId={`carnet-${s.n}`} className={css.fichaDorsal} style={{ borderRadius: 0 }} transition={VIAJE}>
            <span className={css.fichaTipo}>{s.cuidador ? "Licencia de socio · con cuidador" : "Licencia de socio"}</span>
            <span className={css.fichaDorsalFila}>
              <span className={css.fichaIni} aria-hidden="true">{iniciales(s.nombre)}</span>
              <span className={css.fichaN}>N°</span>
              <motion.span layoutId={`dorsal-${s.n}`} className={css.fichaNumero} transition={VIAJE}>{s.n}</motion.span>
            </span>
            <span className={css.fichaTipo}>Socio desde {fechaCorta(s.alta)}</span>
            <Ola className={css.fichaOla} color="var(--panel)" respira={false} />
          </motion.div>
          <motion.div className={css.fichaInfo} {...APARECE}>
            <span className="rotulo">{s.objetivo} · nivel {s.nivel} · {s.edad} años</span>
            <h2 id={titulo} className={css.fichaNombre}>{s.nombre}</h2>
            <span className={css.fichaEstado}><Luces luz={sem.luz} grande />{sem.resumen}</span>
            <span className={css.fichaBanderas}>
              {sem.chequeos.map((c) => (
                <span key={c.clave} className={css.fichaBandera} title={c.texto}>
                  <Bandera tipo={BANDERA_LUZ[c.luz]} size={15} />{c.label}
                </span>
              ))}
              {mem?.tipo === "pausa" && <span className={css.fichaBandera}><Bandera tipo="azul" size={15} />Membresía en pausa</span>}
              {mem?.tipo === "baja" && <Pill tone="crit">Dado de baja</Pill>}
              {s.cumple === HOY.slice(5) && <Pill tone="rosa">Cumple hoy</Pill>}
            </span>
          </motion.div>
          <motion.div className={css.fichaAcciones} {...APARECE}>
            <button ref={cerrar} type="button" className="btn ghost sm" onClick={onClose}>Cerrar</button>
            <Link href={`/socio?n=${s.n}`} target="_blank" className={css.fichaApp}>Ver su app ↗</Link>
          </motion.div>
        </header>
        <motion.div className={css.fichaCuerpo} {...APARECE}>
          <FichaContenido key={tab} s={s} tabInicial={tab} onAbrir={onAbrir} />
        </motion.div>
      </motion.div>
    </div>
  );
}

function FichaContenido({ s, tabInicial, onAbrir }: { s: Socio; tabInicial: TabFicha; onAbrir: (n: number, tab?: TabFicha) => void }) {
  const [tab, setTab] = useState<TabFicha>(tabInicial);
  return (
    <>
      <div className={css.fichaTabs}>
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </div>
      {tab === "resumen" && <TabResumen s={s} onAbrir={onAbrir} />}
      {tab === "gustos" && <TabGustos s={s} />}
      {tab === "retiros" && <TabRetiros s={s} />}
      {tab === "reprocann" && <TabReprocann s={s} />}
      {tab === "membresia" && <TabMembresia s={s} />}
      {tab === "legajo" && <TabLegajo s={s} />}
    </>
  );
}

/* ---------------- Resumen ---------------- */

function TabResumen({ s, onAbrir }: { s: Socio; onAbrir: (n: number, tab?: TabFicha) => void }) {
  const st = useStore();
  const club = useClub();
  const sem = semaforo(s);
  const [nuevoCuidador, setNuevoCuidador] = useState("");
  const padrino = s.padrino ? st.socio(s.padrino) : undefined;
  const ahijados = st.socios.filter((x) => x.padrino === s.n);
  const premio = club.enviados[`padrino-${s.n}`];
  const deuda = cuotaAdeudada(s);
  const banderaCuota: TipoBandera = s.cuota === "Al día" ? "verde" : s.cuota === "Debe 1 mes" ? "amarilla" : "roja";

  return (
    <div className="stack">
      <div className="grid g2">
        <div className="stack">
          <section className="card flat">
            <div className="card-head">
              <h2>Semáforo</h2>
              <IdeaTag>Semáforo de cada socio</IdeaTag>
            </div>
            <ul className={css.chequeos}>
              {sem.chequeos.map((c) => (
                <li key={c.clave}>
                  <Bandera tipo={BANDERA_LUZ[c.luz]} size={17} />
                  <span className="rotulo">{c.label}</span>
                  <span className="small">{c.texto}</span>
                </li>
              ))}
            </ul>
            <AlertBox tone={sem.luz === "crit" ? "crit" : sem.luz === "ok" ? "ok" : "warn"} title={sem.resumen}>En la sede se ve así de un vistazo al escanear el carnet.</AlertBox>
          </section>
          <section className="card flat">
            <h2>Datos de la licencia</h2>
            <dl className={css.datos}>
              {[
                ["Edad", `${s.edad} años`],
                ["DNI", s.dni],
                ["Teléfono", s.telefono],
                ["Socio desde", fechaCorta(s.alta)],
                ["Objetivo", s.objetivo],
                ["Cupo mensual", `${s.cupo} g (usó ${s.usado} g)`],
                ["Cultiva en casa", s.cultivaEnCasa ? "Sí" : "No"],
                ["Consentimiento de datos", s.consentimientoDatos ? "Firmado" : "Pendiente"],
              ].map(([k, v]) => (
                <div key={k}><dt className="rotulo">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
            <div className="row" style={{ marginTop: 10, gap: 4 }}>
              <span className="rotulo" style={{ marginRight: 4 }}>Favoritas</span>
              {s.fav.map((g) => <GenTag key={g} gen={g} />)}
            </div>
          </section>
        </div>
        <div className="stack">
          <section>
            <div className="card-head">
              <h2>Carnet digital</h2>
              <IdeaTag>Carnet digital con QR dinámico</IdeaTag>
            </div>
            <CarnetDigital socio={s} wallet />
          </section>
          <section className="card flat">
            <div className={css.cuota}>
              <span className={css.cuotaEstado}>
                <Bandera tipo={banderaCuota} size={22} />
                <span>
                  <span className="rotulo" style={{ display: "block" }}>Cuota mensual</span>
                  <b className={s.cuota === "Al día" ? "ok-text" : s.cuota === "Debe 1 mes" ? "warn-text" : "crit-text"}>{s.cuota}</b>
                  {deuda > 0 && <span className="small muted" style={{ display: "block" }}>Adeuda {money(deuda)} (precio de ejemplo)</span>}
                </span>
              </span>
              {deuda > 0 ? (
                <button type="button" className="btn green" onClick={() => st.pagarCuota(s.n)}>Pagar cuota con MercadoPago</button>
              ) : (
                <Pill tone="ok">Débito automático activo</Pill>
              )}
            </div>
          </section>
        </div>
      </div>

      <div className="grid g2">
        <section className="card flat">
          <div className="card-head">
            <h2>Cuidador</h2>
            <IdeaTag>Grupo familiar o de cuidadores</IdeaTag>
          </div>
          {s.cuidador ? (
            <div className="stack">
              <CarnetDigital socio={s} cuidador compact qrSize={92} />
              <p className="small muted" style={{ margin: 0 }}>{s.cuidador} tiene su propia credencial: puede retirar dentro del cupo de {primerNombre(s.nombre)}, no ve datos de salud ni pagos.</p>
              <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }} onClick={() => { st.actualizarSocio(s.n, { cuidador: undefined }); st.addAudit("Cuidador desvinculado", `${s.cuidador} ya no retira por ${s.nombre} (#${s.n})`, true); st.toast("Cuidador desvinculado. Su credencial dejó de funcionar."); }}>Desvincular</button>
            </div>
          ) : (
            <div className="stack">
              <p className="small muted" style={{ margin: 0 }}>Para socios que no pueden retirar solos: el cuidador tiene credencial propia y permisos limitados.</p>
              <div className="row nowrap">
                <input type="text" placeholder="Nombre y vínculo, por ejemplo: Ana P. (hija)" value={nuevoCuidador} onChange={(e) => setNuevoCuidador(e.target.value)} aria-label="Nombre y vínculo del cuidador" />
                <button type="button" className="btn sm" disabled={nuevoCuidador.trim().length < 3} onClick={() => { st.actualizarSocio(s.n, { cuidador: nuevoCuidador.trim() }); st.addAudit("Cuidador vinculado", `${nuevoCuidador.trim()} puede retirar por ${s.nombre} (#${s.n})`, true); st.toast(`Credencial de cuidador creada para ${nuevoCuidador.trim()}`); setNuevoCuidador(""); }}>Vincular</button>
              </div>
            </div>
          )}
        </section>
        <section className="card flat">
          <div className="card-head">
            <h2>Padrinazgo</h2>
            <IdeaTag>Padrinazgo de nuevos socios</IdeaTag>
          </div>
          <div className="stack">
            {padrino ? (
              <div className={css.vinculo}>
                <span className={css.vinculoSocio}>
                  <MiniCarnet socio={padrino} luz={semaforo(padrino).luz} />
                  <span>Entró avalado/a por <b>{padrino.nombre}</b></span>
                </span>
                <button type="button" className="btn ghost sm" onClick={() => onAbrir(padrino.n)}>Ver padrino</button>
              </div>
            ) : (
              <span className="small muted">Entró sin padrino.</span>
            )}
            {ahijados.length > 0 ? (
              <>
                <div className="rotulo">Apadrinó a</div>
                {ahijados.map((a) => (
                  <div className={css.vinculo} key={a.n}>
                    <span className={css.vinculoSocio}><MiniCarnet socio={a} luz={semaforo(a).luz} />{a.nombre}</span>
                    <Pill tone={a.cuota === "Al día" ? "ok" : "warn"}>{a.cuota === "Al día" ? "Activo" : a.cuota}</Pill>
                  </div>
                ))}
                <div className="row between" style={{ marginTop: 4 }}>
                  <span className="small muted">Premio a padrinos activos: 200 puntos por ahijado al día.</span>
                  <button type="button" className="btn green sm" disabled={!!premio} onClick={() => { st.sumarPuntos(s.n, 200 * ahijados.length, `padrino activo de ${ahijados.map((a) => a.nombre).join(", ")}`); marcarEnviado(`padrino-${s.n}`, horaAhora()); }}>{premio ? `Acreditado ${premio}` : "Acreditar premio"}</button>
                </div>
              </>
            ) : (
              <span className="small muted">Todavía no apadrinó a nadie. Puede avalar a un aspirante desde su app.</span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ---------------- Perfil de gustos ---------------- */

function TabGustos({ s }: { s: Socio }) {
  const st = useStore();
  const club = useClub();
  const p = perfilGustos(s, st.retiros);
  const puntuadas = Object.keys(club.puntuaciones).filter((id) => st.retiros.find((r) => r.id === id)?.socio === s.n).length;
  const color = GEN[p.porGen[0]?.gen ?? s.fav[0]].color;
  return (
    <div className="stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h2>Lo que le gusta</h2>
        <IdeaTag>Perfil de gustos que aprende solo</IdeaTag>
      </div>
      <p style={{ margin: 0 }}><b>{p.frase}</b></p>
      <p className="muted small" style={{ margin: 0 }}>Se armó solo con sus {p.nRetiros} retiros ({p.total} g){puntuadas ? ` y ${puntuadas} puntuaciones` : ""}. Nunca tuvo que completar una encuesta.</p>
      {p.nRetiros === 0 ? (
        <div className="empty">Sin retiros todavía: el perfil arranca con el primero.</div>
      ) : (
        <div className="grid g2">
          <div className="card flat" style={{ display: "grid", placeItems: "center" }}>
            <Radar axes={TERPENOS.map((t) => ({ label: t[0].toUpperCase() + t.slice(1), value: p.terpenos[t], max: 0.72 }))} color={color} size={250} />
            <span className="tiny muted">Huella de terpenos de lo que retira</span>
          </div>
          <div className="stack">
            <div>
              <h3>Genéticas</h3>
              <BarsH rows={p.porGen.map((g) => ({ label: GEN[g.gen].nombre, value: g.g, color: GEN[g.gen].color, note: `${g.veces} retiros` }))} unit=" g" />
            </div>
            <div className="grid g2">
              <div>
                <h3>Sabores</h3>
                <BarsH rows={p.familias.map((f) => ({ label: f.label, value: f.pct, color: "var(--celeste)" }))} max={100} unit="%" height={6} />
              </div>
              <div>
                <h3>Tipo</h3>
                <BarsH rows={p.tipos.map((f) => ({ label: f.label, value: f.pct, color: "var(--violeta)" }))} max={100} unit="%" height={6} />
              </div>
            </div>
            <div>
              <h3>Efectos que busca</h3>
              <div className="chips">{p.efectos.map((e) => <span key={e.label} className="chip">{e.label} · {e.pct}%</span>)}</div>
            </div>
            <div>
              <div className="sensor"><span className="muted small">Formato</span><span className="small">{p.formato}</span></div>
              <div className="sensor"><span className="muted small">Horario</span><span className="small">{p.horario}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Retiros ---------------- */

function TabRetiros({ s }: { s: Socio }) {
  const st = useStore();
  const lista = st.retiros.filter((r) => r.socio === s.n);
  const meses = ["2026-08", "2026-09", "2026-10", "2026-11"];
  return (
    <div className="stack">
      <div className="card flat">
        <h2>Gramos por mes</h2>
        <Columns data={meses.map((m) => ({ label: mesNombre(+m.slice(5)).slice(0, 3), value: lista.filter((r) => !r.anulado && r.fecha.startsWith(m)).reduce((a, r) => a + r.gramos, 0) }))} unit=" g" height={130} color="#258a4e" />
        <p className="tiny muted" style={{ margin: 0 }}>Cupo mensual autorizado: {s.cupo} g. Nunca se supera: el sistema lo bloquea.</p>
      </div>
      <div className="tablewrap">
        <table>
          <thead><tr><th>Fecha</th><th>Hora</th><th>Genética</th><th>Gramos</th><th>Lote</th><th>Operador</th><th>Estado</th></tr></thead>
          <tbody>
            {lista.slice(0, 40).map((r) => (
              <tr key={r.id}>
                <td>{fechaCorta(r.fecha)}</td>
                <td className="mono">{r.hora}</td>
                <td><span className="swatch" style={{ background: GEN[r.gen].color }} />{GEN[r.gen].nombre}</td>
                <td>{r.gramos} g</td>
                <td className="mono small">{r.lote}</td>
                <td className="small">{r.operador}</td>
                <td>{r.anulado ? <Pill tone="crit">Anulado</Pill> : <Pill tone="ok">OK</Pill>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!lista.length && <div className="empty">Todavía no tiene retiros.</div>}
    </div>
  );
}

/* ---------------- REPROCANN ---------------- */

function TabReprocann({ s }: { s: Socio }) {
  const st = useStore();
  const club = useClub();
  const d = dias(s.vence);
  const av = avisosReprocann(s);
  const turno = club.enviados[`turno-${s.n}`];
  // Lo que le queda de vigencia, como líquido en el tubo (la autorización dura un año)
  const vigencia = Math.max(0, Math.min(1, d / 365));
  const colorVigencia = d < 0 ? "var(--roja)" : d <= 30 ? "var(--amarilla)" : d <= 60 ? "var(--celeste)" : "var(--verde)";
  return (
    <div className="stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h2>Renovación acompañada</h2>
        <IdeaTag>Renovación de REPROCANN acompañada</IdeaTag>
      </div>
      <AlertBox tone={d < 0 ? "crit" : d <= 30 ? "warn" : d <= 60 ? "info" : "ok"} title={d < 0 ? `REPROCANN vencido hace ${-d} días` : `Vence el ${fechaCorta(s.vence)}, en ${d} días`}>
        {d <= 60 ? "Ya está en el circuito de avisos. El equipo ve si inició el trámite." : "Todavía falta: el primer aviso sale solo a los 60 días."}
      </AlertBox>
      <div className={css.vigencia}>
        <span className="rotulo">Vigencia que le queda</span>
        <BarraLiquida valor={vigencia} color={colorVigencia} titulo={`Vigencia del REPROCANN: ${d < 0 ? "vencida" : `${d} días`}`} alto={12} />
        <b>{d < 0 ? "Vencida" : `${d} d`}</b>
      </div>
      <div className="grid g3">
        {av.map((a) => (
          <div key={a.antes} className="card flat" style={{ borderColor: a.estado === "Enviado" ? "var(--verde-line)" : undefined }}>
            <div className="row between">
              <b>{a.antes} días antes</b>
              {a.estado === "Enviado" ? <span className={css.avisoEnviado}><Bandera tipo="cuadros" size={15} />Enviado</span> : <Pill>Programado</Pill>}
            </div>
            <div className="mono small muted">{fechaCorta(a.fecha)}</div>
            <p className="small" style={{ margin: "6px 0 0" }}>{a.texto}</p>
          </div>
        ))}
      </div>
      <div className="card flat">
        <h2>Paso a paso que recibe</h2>
        <ol className="small" style={{ margin: 0, paddingLeft: 18 }}>
          {PASOS_RENOVACION.map((p) => <li key={p} style={{ marginBottom: 4 }}>{p}</li>)}
        </ol>
      </div>
      <div className="row">
        <button type="button" className="btn green" disabled={!!turno} onClick={() => { marcarEnviado(`turno-${s.n}`, horaAhora()); st.addAudit("Turno médico", `Turno de renovación para ${s.nombre} (#${s.n}) con Dra. Inés C. (red de médicos)`); st.toast(`Turno pedido para ${s.nombre}: lun 30/11 10:30, teleconsulta`); }}>{turno ? `Turno pedido ${turno}` : "Pedir turno con un médico de la red"}</button>
        <button type="button" className="btn ghost" onClick={() => st.toast(`Aviso reenviado por WhatsApp a ${s.nombre}`)}>Reenviar aviso ahora</button>
        <button type="button" className="btn ghost" onClick={() => { const nuevo = sumarDias(s.vence < HOY ? HOY : s.vence, 365); st.actualizarSocio(s.n, { vence: nuevo }); st.addAudit("REPROCANN renovado", `${s.nombre} (#${s.n}) cargó la constancia nueva, vence ${fechaCorta(nuevo)}`); st.toast(`REPROCANN actualizado: vence el ${fechaCorta(nuevo)}. El carnet ya lo muestra.`); }}>Cargar constancia renovada</button>
      </div>
    </div>
  );
}

/* ---------------- Pausa o baja ---------------- */

function TabMembresia({ s }: { s: Socio }) {
  const st = useStore();
  const club = useClub();
  const mem = club.membresia[s.n];
  const [motivo, setMotivo] = useState("Viaje");
  const [meses, setMeses] = useState(2);
  const [motivoBaja, setMotivoBaja] = useState("Me mudo de ciudad");
  const [ok, setOk] = useState(false);

  const constancia = (t: string) => `HC-${t}-${firma(`${s.n}${t}${HOY}`).slice(0, 6)}`;

  const pausar = () => {
    const c = constancia("P");
    const hasta = sumarDias(HOY, meses * 30);
    setClub((x) => ({ ...x, membresia: { ...x.membresia, [s.n]: { tipo: "pausa", desde: HOY, hasta, motivo, constancia: c } } }));
    st.addAudit("Pausa de membresía", `${s.nombre} (#${s.n}) pausó hasta ${fechaCorta(hasta)}. Motivo: ${motivo}. Constancia ${c}`);
    st.toast(`Membresía en pausa hasta el ${fechaCorta(hasta)}. Constancia ${c} enviada por mail.`);
  };
  const baja = () => {
    const c = constancia("B");
    const bajasAntes = Object.values(club.membresia).filter((m) => m.tipo === "baja").length;
    const libresDespues = CUPO_SOCIOS - (st.socios.length - bajasAntes - 1);
    const invitado = ordenarEspera(LISTA_ESPERA)[libresDespues - 1];
    setClub((x) => ({ ...x, membresia: { ...x.membresia, [s.n]: { tipo: "baja", desde: HOY, motivo: motivoBaja, constancia: c } } }));
    st.addAudit("Baja de socio", `${s.nombre} (#${s.n}) se dio de baja. Motivo: ${motivoBaja}. Constancia ${c}. El historial se conserva.`, true);
    st.toast(`Baja registrada. Constancia ${c}.`);
    if (invitado) setTimeout(() => st.toast(`Se liberó un lugar: el sistema invitó a ${invitado.nombre}, que seguía en la lista de espera`), 900);
  };
  const reactivar = () => {
    setClub((x) => {
      const m = { ...x.membresia };
      delete m[s.n];
      return { ...x, membresia: m };
    });
    st.addAudit("Reactivación", `${s.nombre} (#${s.n}) volvió a estar activo`);
    st.toast(`${s.nombre} vuelve a estar activo. Su historial estaba intacto.`);
  };

  return (
    <div className="stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h2>Pausa o baja sin papeles</h2>
        <IdeaTag>Baja y pausa sin papeles</IdeaTag>
      </div>
      {mem ? (
        <div className="card flat">
          <div className="row between">
            <div>
              <b>{mem.tipo === "baja" ? "Dado de baja" : "Membresía en pausa"}</b>
              <div className="small muted">Desde {fechaCorta(mem.desde)}{mem.hasta ? ` hasta ${fechaCorta(mem.hasta)}` : ""} · {mem.motivo}</div>
              <div className="small">Constancia <span className="mono">{mem.constancia}</span>, enviada por mail y WhatsApp.</div>
            </div>
            <button type="button" className="btn green" onClick={reactivar}>Reactivar</button>
          </div>
          <p className="small muted" style={{ margin: "10px 0 0" }}>El historial de retiros, puntos y diario queda guardado. Mientras tanto no se le cobra la cuota{mem.tipo === "pausa" ? " y el lugar no se libera" : " y su lugar pasó a la lista de espera"}.</p>
        </div>
      ) : (
        <div className="grid g2">
          <div className="card flat stack">
            <b>Pausar la membresía</b>
            <span className="small muted">Por viaje o tratamiento. No paga cuota y conserva su lugar.</span>
            <div className="grid g2">
              <label>Motivo
                <select value={motivo} onChange={(e) => setMotivo(e.target.value)}>
                  <option>Viaje</option><option>Tratamiento médico</option><option>Razones personales</option>
                </select>
              </label>
              <label>Durante
                <select value={meses} onChange={(e) => setMeses(+e.target.value)}>
                  <option value={1}>1 mes</option><option value={2}>2 meses</option><option value={3}>3 meses</option>
                </select>
              </label>
            </div>
            <button type="button" className="btn" onClick={pausar}>Pausar con constancia</button>
          </div>
          <div className="card flat stack">
            <b>Dar de baja</b>
            <span className="small muted">Desde la app, en un minuto. Recibe constancia y puede volver cuando quiera.</span>
            <label>Motivo
              <select value={motivoBaja} onChange={(e) => setMotivoBaja(e.target.value)}>
                <option>Me mudo de ciudad</option><option>Ya no lo necesito</option><option>Me paso a cultivo propio</option><option>Otro</option>
              </select>
            </label>
            <label className="row nowrap" style={{ gap: 8, color: "var(--fg)" }}>
              <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
              <span className="small">Entiendo que libera su lugar y que el historial se conserva</span>
            </label>
            <button type="button" className="btn danger" disabled={!ok} onClick={baja}>Dar de baja</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Legajo portable ---------------- */

function TabLegajo({ s }: { s: Socio }) {
  const st = useStore();
  const lista = st.retiros.filter((r) => r.socio === s.n && !r.anulado);
  const porMes = new Map<string, { g: number; gens: Set<string> }>();
  for (const r of lista) {
    const k = r.fecha.slice(0, 7);
    const x = porMes.get(k) ?? { g: 0, gens: new Set<string>() };
    x.g += r.gramos;
    x.gens.add(GEN[r.gen].nombre);
    porMes.set(k, x);
  }
  const huella = firma(`${s.n}|${s.nombre}|${s.vence}|${lista.length}|${HOY}`);
  const padrino = s.padrino ? st.socio(s.padrino) : undefined;
  const h = hojaCss;
  return (
    <div className="stack">
      <div className="row between">
        <div className="row" style={{ gap: 8 }}>
          <IdeaTag>Legajo único y portable</IdeaTag>
          <span className="small muted">Para llevar a otro club o al médico.</span>
        </div>
        <div className="row">
          <button type="button" className="btn ghost sm" onClick={() => st.toast(`Legajo de ${s.nombre} enviado a su mail como PDF firmado`)}>Enviar por mail</button>
          <button type="button" className="btn green sm" onClick={imprimirHoja}>Imprimir o guardar PDF</button>
        </div>
      </div>
      <div className={h.hoja}>
        <div className={h.hojaHead}>
          <div>
            <div className={h.hojaMarca}>HOLISTIC CLUB</div>
            <div className={h.hojaMuted}>Asociación civil sin fines de lucro · Ley 27.350</div>
            <div style={{ marginTop: 6, fontWeight: 700, fontSize: 15 }}>Legajo del socio N° {s.n}</div>
            <div className={h.hojaMuted}>Emitido el {fechaCorta(HOY)} · Datos de ejemplo</div>
          </div>
          <QR value={`HOLISTIC-LEGAJO|${s.n}|${huella}`} size={84} />
        </div>
        <h3>Datos del socio</h3>
        <div className={h.hojaGrid}>
          <div><span>Nombre</span><b>{s.nombre}</b></div>
          <div><span>Socio desde</span><b>{fechaCorta(s.alta)}</b></div>
          <div><span>Edad</span><b>{s.edad} años</b></div>
          <div><span>DNI</span><b>{s.dni}</b></div>
          <div><span>Nivel</span><b>{s.nivel}</b></div>
          <div><span>Objetivo declarado</span><b>{s.objetivo}</b></div>
        </div>
        <h3>Autorización REPROCANN</h3>
        <div className={h.hojaGrid}>
          <div><span>Vencimiento</span><b>{fechaCorta(s.vence)}</b></div>
          <div><span>Cupo mensual</span><b>{s.cupo} g</b></div>
          <div><span>Estado</span><b>{dias(s.vence) < 0 ? "Vencida" : "Vigente"}</b></div>
          <div><span>Cuidador autorizado</span><b>{s.cuidador ?? "No tiene"}</b></div>
        </div>
        <h3>Historial de retiros</h3>
        <div className="tablewrap"><table>
          <thead><tr><th>Mes</th><th>Gramos</th><th>Genéticas</th></tr></thead>
          <tbody>
            {[...porMes].sort((a, b) => b[0].localeCompare(a[0])).map(([m, v]) => (
              <tr key={m}><td>{mesNombre(+m.slice(5))} {m.slice(0, 4)}</td><td>{fmt(v.g)} g</td><td>{[...v.gens].join(", ")}</td></tr>
            ))}
          </tbody>
        </table></div>
        <h3>Cuotas y consentimientos</h3>
        <div className={h.hojaGrid}>
          <div><span>Cuota</span><b>{s.cuota}</b></div>
          <div><span>Reglamento interno</span><b>Firmado {fechaCorta(s.alta)}</b></div>
          <div><span>Consentimiento informado</span><b>Firmado {fechaCorta(s.alta)}</b></div>
          <div><span>Política de datos</span><b>{s.consentimientoDatos ? `Firmada ${fechaCorta(s.alta)}` : "Pendiente"}</b></div>
          <div><span>Padrino</span><b>{padrino ? `${padrino.nombre} #${padrino.n}` : "Sin padrino"}</b></div>
          <div><span>Retiros registrados</span><b>{lista.length}</b></div>
        </div>
        <div className={h.hojaPie}>
          <span>Firmado digitalmente por la comisión directiva. Huella <b className="mono">{huella}</b>. Escaneá el QR para verificar que no fue modificado.</span>
        </div>
      </div>
    </div>
  );
}
