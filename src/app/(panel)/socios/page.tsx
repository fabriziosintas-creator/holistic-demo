"use client";

// Padrón de socios. Tablero de instrumentos (cada uno filtra el padrón), lista de
// mini-carnets que se reordena y ficha que se abre expandiéndose desde la fila.

import { motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Bandera } from "@/components/carrera";
import { FichaSocio, MiniCarnet, type TabFicha } from "@/components/club/FichaSocio";
import { CarnetDigital, LuzDot } from "@/components/club/piezas";
import { marcarEnviado, useClub, type Membresia } from "@/components/club/useClub";
import { BidonCupo, Odometro, Reloj } from "@/components/marca2/Instrumentos";
import { Ola } from "@/components/marca2/Ola";
import { PanelFoto } from "@/components/marca2/PanelFoto";
import { Bar, IdeaTag, PageHead } from "@/components/ui";
import { GEN, type Socio } from "@/lib/data";
import { CUPO_SOCIOS, LISTA_ESPERA, avisosReprocann, ordenarEspera, perfilGustos, semaforo, type Luz } from "@/lib/data/club";
import { dias, fechaCorta, fechaDiaMes, horaAhora } from "@/lib/format";
import { FOTOS } from "@/lib/fotos";
import { useStore } from "@/lib/store";
import css from "./socios.module.css";

type Filtro = "todos" | "rojo" | "cuota" | "reprocann" | "cupo" | "docs" | "pausa";
type Orden = "n" | "nombre" | "vence" | "cupo";

const TABS_URL: TabFicha[] = ["resumen", "gustos", "retiros", "reprocann", "membresia", "legajo"];

/** La curva de la marca, para la fila que se reacomoda y la placa que viaja a la ficha. */
const CURVA = [0.2, 0.8, 0.2, 1] as const;

/** Permite abrir una ficha desde otro módulo: /socios?n=1023&tab=legajo */
function DesdeURL({ onAbrir }: { onAbrir: (n: number, tab?: TabFicha) => void }) {
  const p = useSearchParams();
  const n = Number(p.get("n"));
  const t = p.get("tab") as TabFicha | null;
  useEffect(() => {
    if (n) onAbrir(n, t && TABS_URL.includes(t) ? t : undefined);
  }, [n, t, onAbrir]);
  return null;
}

export default function SociosPage() {
  const st = useStore();
  const { socios, retiros } = st;
  const club = useClub();
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [orden, setOrden] = useState<Orden>("n");
  const [todos, setTodos] = useState(false);
  const [sel, setSel] = useState<{ n: number; tab?: TabFicha } | null>(null);
  const abrir = useCallback((n: number, tab?: TabFicha) => setSel({ n, tab }), []);
  const cerrar = useCallback(() => setSel(null), []);

  const bajas = Object.entries(club.membresia).filter(([, m]) => m.tipo === "baja").length;
  const pausas = Object.entries(club.membresia).filter(([, m]) => m.tipo === "pausa").length;
  const activos = socios.length - bajas;
  const libres = Math.max(0, CUPO_SOCIOS - activos);

  const sems = useMemo(() => new Map(socios.map((s) => [s.n, semaforo(s)])), [socios]);
  const cuentaLuz = (l: Luz) => socios.filter((s) => sems.get(s.n)?.luz === l).length;
  const verdes = cuentaLuz("ok");
  const amarillos = cuentaLuz("warn");
  const rojos = cuentaLuz("crit");
  const porVencer = socios.filter((s) => dias(s.vence) <= 60);
  const deudores = socios.filter((s) => s.cuota !== "Al día");
  const alDia = socios.length - deudores.length;
  const debenDos = deudores.filter((s) => s.cuota === "Debe 2 meses").length;

  const pasa = (s: Socio, f: Filtro) => {
    switch (f) {
      case "rojo": return sems.get(s.n)?.luz === "crit";
      case "cuota": return s.cuota !== "Al día";
      case "reprocann": return dias(s.vence) <= 60;
      case "cupo": return s.usado >= s.cupo;
      case "docs": return !s.documentacionCompleta;
      case "pausa": return !!club.membresia[s.n];
      default: return true;
    }
  };
  const FILTROS: { id: Filtro; label: string }[] = [
    { id: "todos", label: "Todos" },
    { id: "rojo", label: "Semáforo rojo" },
    { id: "cuota", label: "Cuota pendiente" },
    { id: "reprocann", label: "REPROCANN por vencer" },
    { id: "cupo", label: "Cupo agotado" },
    { id: "docs", label: "Falta documentación" },
    { id: "pausa", label: "En pausa o baja" },
  ];

  const qn = q.trim().toLowerCase();
  const lista = socios
    .filter((s) => pasa(s, filtro))
    .filter((s) => !qn || s.nombre.toLowerCase().includes(qn) || String(s.n).includes(qn) || s.objetivo.toLowerCase().includes(qn))
    .sort((a, b) => (orden === "nombre" ? a.nombre.localeCompare(b.nombre) : orden === "vence" ? a.vence.localeCompare(b.vence) : orden === "cupo" ? b.usado / b.cupo - a.usado / a.cupo : a.n - b.n));
  const visibles = todos || qn || filtro !== "todos" ? lista : lista.slice(0, 18);

  const espera = ordenarEspera(LISTA_ESPERA);
  const renovar = porVencer.slice().sort((a, b) => a.vence.localeCompare(b.vence));

  const lucia = st.socio(1023);
  const rosa = st.socio(1123);
  const micaela = st.socio(1150);
  const perfilLucia = lucia ? perfilGustos(lucia, retiros) : null;
  const padrinos = socios.filter((s) => socios.some((x) => x.padrino === s.n));

  return (
    <div className={css.pagina}>
      <Suspense fallback={null}><DesdeURL onAbrir={abrir} /></Suspense>
      <PageHead fase="Club · padrón de socios" titulo="Socios" lead="Todo el padrón con su semáforo. Tocá un socio para ver su ficha, su carnet y su historial.">
        <Link href="/socios/alta" className="btn green">+ Alta en 5 minutos</Link>
      </PageHead>

      {/* ---------- Tablero: cada instrumento también filtra el padrón ---------- */}
      <section className={`etq ${css.tablero}`} aria-label="Indicadores del padrón">
        <Instrumento i={0} rotulo="Socios activos" activo={filtro === "todos"} onClick={() => setFiltro("todos")}
          etiqueta={`Socios activos: ${activos} de ${CUPO_SOCIOS}. Ver todo el padrón`}
          valor={<Odometro valor={activos} suf={`/${CUPO_SOCIOS}`} />}
          indicador={<BidonCupo className={css.bidon} valor={activos / CUPO_SOCIOS} titulo={`Cupo del padrón: ${activos} de ${CUPO_SOCIOS} lugares ocupados`} />}
          detalle={libres ? <><b>{libres}</b> {libres === 1 ? "lugar libre" : "lugares libres"}, ya se invitó de la lista de espera</> : "Cupo completo, hay lista de espera"} />
        <Instrumento i={1} rotulo="Semáforo en rojo" activo={filtro === "rojo"} onClick={() => setFiltro("rojo")}
          etiqueta={`Semáforo del padrón: ${verdes} en verde, ${amarillos} en amarillo y ${rojos} en rojo. Filtrar los socios en rojo`}
          valor={<Odometro valor={rojos} />}
          indicador={<Reparto ok={verdes} warn={amarillos} crit={rojos} />}
          detalle={<>{rojos === 1 ? "No puede retirar" : "No pueden retirar"} hasta regularizar</>} />
        <Instrumento i={2} rotulo="REPROCANN por vencer" activo={filtro === "reprocann"} onClick={() => setFiltro("reprocann")}
          etiqueta={`REPROCANN por vencer en los próximos 60 días: ${porVencer.length}. Filtrar`}
          valor={<Odometro valor={porVencer.length} />}
          indicador={<Pista items={porVencer.map((s) => ({ n: s.n, d: dias(s.vence) }))} />}
          detalle="en los próximos 60 días, con aviso automático" />
        <Instrumento i={3} rotulo="Cuota pendiente" activo={filtro === "cuota"} onClick={() => setFiltro("cuota")}
          etiqueta={`Cuota pendiente: ${deudores.length} socios, ${debenDos} deben 2 meses. Filtrar`}
          valor={<Odometro valor={deudores.length} />}
          indicador={<Reloj valor={alDia / (socios.length || 1)} zona={[0.85, 1]} etiqueta="Cuotas al día" alerta={alDia / (socios.length || 1) < 0.85} />}
          detalle={<><b>{Math.round((alDia / (socios.length || 1)) * 100)} %</b> al día · {debenDos} deben 2 meses</>} />
      </section>

      {/* ---------- Padrón: una fila por socio, con su mini-carnet ---------- */}
      <section className={`etq ${css.padron}`} aria-labelledby="padron-titulo">
        <div className={css.padronHead}>
          <div>
            <span className="rotulo">Club · {socios.length} licencias · {CUPO_SOCIOS} lugares</span>
            <h2 id="padron-titulo">Padrón</h2>
          </div>
          <IdeaTag>Semáforo de cada socio</IdeaTag>
        </div>
        <div className={css.barra}>
          <input type="search" placeholder="Buscá por nombre, número u objetivo" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar socio" />
          <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)} aria-label="Ordenar" className={css.orden}>
            <option value="n">Por número</option>
            <option value="nombre">Por nombre</option>
            <option value="vence">Por vencimiento REPROCANN</option>
            <option value="cupo">Por cupo usado</option>
          </select>
        </div>
        <div className={css.filtros} role="group" aria-label="Filtrar el padrón">
          {FILTROS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filtro === f.id} className={`${css.filtro} ${filtro === f.id ? css.filtroOn : ""}`} onClick={() => setFiltro(f.id)}>
              {f.label} <span>{socios.filter((s) => pasa(s, f.id)).length}</span>
            </button>
          ))}
        </div>
        <div className={css.lista}>
          <div className={css.cabeza} aria-hidden="true">
            <span>Licencia</span>
            <span>Socio</span>
            <span className={css.colObjetivo}>Objetivo</span>
            <span>Cupo del mes</span>
            <span className={css.colRepro}>REPROCANN</span>
            <span>Cuota</span>
            <span className={css.colUltimo}>Último retiro</span>
            <span className={css.colNivel}>Nivel</span>
          </div>
          <ul className={css.filas}>
            {visibles.map((s) => {
              const sem = sems.get(s.n)!;
              return <FilaSocio key={s.n} s={s} luz={sem.luz} resumen={sem.resumen} mem={club.membresia[s.n]} onAbrir={abrir} />;
            })}
          </ul>
        </div>
        {!visibles.length && <div className="empty">Ningún socio coincide con la búsqueda.</div>}
        <div className={css.pie}>
          <span className={css.contador}>Mostrando <b>{visibles.length}</b> de <b>{lista.length}</b>{lista.length !== socios.length ? ` · ${socios.length} en el padrón` : ""}</span>
          {visibles.length < lista.length && (
            <button type="button" className="btn ghost sm" onClick={() => setTodos(true)}>Mostrar los {lista.length} socios</button>
          )}
        </div>
      </section>

      <div className={css.dos}>
        {/* Lista de espera como grilla de largada: el primero de la fila entra cuando se libera un lugar */}
        <section className={`card ${css.bloque}`}>
          <div className="card-head">
            <h2>Lista de espera</h2>
            <IdeaTag>Lista de espera inteligente</IdeaTag>
          </div>
          <p className="small muted" style={{ marginTop: -4 }}>La comisión definió un cupo de {CUPO_SOCIOS} socios. Cuando se libera un lugar, el sistema invita solo al primero de la fila y le da 48 h para completar el alta.</p>
          <ol className={css.grilla}>
            {espera.map((a, i) => {
              const invitado = i < libres || !!club.enviados[`invita-${a.id}`];
              return (
                <li key={a.id} className={css.puesto}>
                  <span className={`numero ${css.pos} ${invitado ? css.posOn : ""}`}>{i + 1}</span>
                  <span className={css.puestoTexto}>
                    <b className="small">{a.nombre}</b> <span className="tiny muted">· {a.objetivo}</span>
                    <span className={css.motivo}>{a.motivo}</span>
                  </span>
                  {invitado ? (
                    <Link href="/socios/alta" className={css.invitado}><Bandera tipo="verde" size={14} />Invitado · completar alta</Link>
                  ) : (
                    <button type="button" className="btn ghost sm" onClick={() => { marcarEnviado(`invita-${a.id}`, horaAhora()); st.toast(`Invitación enviada por WhatsApp a ${a.nombre}`); }}>Invitar</button>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="tiny muted" style={{ margin: "10px 0 0" }}>Orden: primero REPROCANN vigente, después con padrino, después por fecha de pedido.</p>
        </section>

        <section className={`card ${css.bloque}`}>
          <div className="card-head">
            <h2>Renovaciones en curso</h2>
            <IdeaTag>Renovación de REPROCANN acompañada</IdeaTag>
          </div>
          <p className="small muted" style={{ marginTop: -4 }}>Avisos automáticos a los 60, 30 y 7 días con el paso a paso y turno con un médico de la red.</p>
          <ul className={css.renovs}>
            {renovar.slice(0, 7).map((s) => {
              const d = dias(s.vence);
              const av = avisosReprocann(s);
              return (
                <li key={s.n}>
                  <button type="button" className={css.renov} onClick={() => abrir(s.n, "reprocann")}>
                    <span className={css.renovTexto}>
                      <b className="small">{s.nombre}</b> <span className="mono tiny muted">#{s.n}</span>
                      <span className={`tiny ${d <= 7 ? "crit-text" : d <= 30 ? "warn-text" : "info-text"}`} style={{ display: "block" }}>{d < 0 ? "Vencido" : `Vence el ${fechaDiaMes(s.vence)}, en ${d} días`}</span>
                    </span>
                    <span className={css.avisos}>
                      {av.map((a) => (
                        <span key={a.antes} className={`${css.aviso} ${a.estado === "Enviado" ? css.avisoOk : ""}`} title={`${a.antes} días antes: ${a.estado}`}>{a.antes}</span>
                      ))}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="legend" style={{ marginTop: 10 }}>
            <span><i style={{ background: "var(--verde)" }} />aviso enviado</span>
            <span><i style={{ background: "var(--panel-3)", boxShadow: "inset 0 0 0 1px var(--line-2)" }} />programado</span>
          </div>
        </section>
      </div>

      <section aria-labelledby="asi-funciona">
        <h2 id="asi-funciona" className={css.seccionTitulo}>Así funciona en cada ficha</h2>
        <div className="grid g3">
          {lucia && (
            <div className="card">
              <div className="card-head"><h3 style={{ margin: 0 }}>Carnet en el celular</h3><IdeaTag>Carnet digital con QR dinámico</IdeaTag></div>
              <CarnetDigital socio={lucia} compact qrSize={88} />
              <button type="button" className="btn ghost sm mt" onClick={() => abrir(1023)}>Ver la ficha de {lucia.nombre}</button>
            </div>
          )}
          {perfilLucia && lucia && (
            <div className="card">
              <div className="card-head"><h3 style={{ margin: 0 }}>Gustos que aprende solo</h3><IdeaTag>Perfil de gustos que aprende solo</IdeaTag></div>
              <p className="small" style={{ marginTop: 0 }}><b>{lucia.nombre}:</b> {perfilLucia.frase}</p>
              <div className="stack tight">
                {perfilLucia.porGen.map((g) => (
                  <div key={g.gen} className="row nowrap small" style={{ gap: 8 }}>
                    <span style={{ flex: "0 0 118px", whiteSpace: "nowrap" }}>{GEN[g.gen].nombre}</span>
                    <Bar value={g.g} max={perfilLucia.total} color={GEN[g.gen].color} width="100%" />
                    <span className="mono muted" style={{ whiteSpace: "nowrap" }}>{g.g} g</span>
                  </div>
                ))}
              </div>
              <p className="tiny muted">Sale de {perfilLucia.nRetiros} retiros, sin encuestas.</p>
              <button type="button" className="btn ghost sm" onClick={() => abrir(1023, "gustos")}>Ver perfil completo</button>
            </div>
          )}
          {rosa && (
            <div className="card">
              <div className="card-head"><h3 style={{ margin: 0 }}>Cuidadores</h3><IdeaTag>Grupo familiar o de cuidadores</IdeaTag></div>
              <div className="row nowrap" style={{ gap: 10 }}>
                <LuzDot luz="ok" />
                <span className="small"><b>{rosa.nombre}</b>, {rosa.edad} años, no puede venir sola. Retira <b>{rosa.cuidador ?? "su cuidador"}</b> con credencial propia.</span>
              </div>
              <div className={css.permisos}>
                <span className="ok-text">✓ Retirar dentro del cupo</span>
                <span className="ok-text">✓ Reservar turno</span>
                <span className="crit-text">✕ Ver datos de salud</span>
                <span className="crit-text">✕ Cambiar datos o pagos</span>
              </div>
              <p className="tiny muted">{socios.filter((s) => s.cuidador).length} socio(s) con cuidador vinculado.</p>
              <button type="button" className="btn ghost sm" onClick={() => abrir(1123)}>Ver credencial</button>
            </div>
          )}
          {micaela && (
            <div className="card">
              <div className="card-head"><h3 style={{ margin: 0 }}>Padrinazgo</h3><IdeaTag>Padrinazgo de nuevos socios</IdeaTag></div>
              <div className={css.padrinos}>
                {padrinos.map((p) => (
                  <div key={p.n} className="row nowrap small" style={{ gap: 6 }}>
                    <b>{p.nombre}</b><span className="muted">trajo a</span>
                    {socios.filter((x) => x.padrino === p.n).map((x) => <span key={x.n} className="pill">{x.nombre} #{x.n}</span>)}
                  </div>
                ))}
              </div>
              <p className="small muted">El sistema registra quién trajo a quién y premia a los padrinos activos con puntos.</p>
              <button type="button" className="btn ghost sm" onClick={() => abrir(1150)}>Ver ficha de {micaela.nombre}</button>
            </div>
          )}
          <div className="card">
            <div className="card-head"><h3 style={{ margin: 0 }}>Pausa o baja sin papeles</h3><IdeaTag>Baja y pausa sin papeles</IdeaTag></div>
            <div className="row" style={{ gap: 18 }}>
              <div><div className="kpi"><div className="val warn-text">{pausas}</div></div><span className="tiny muted">en pausa</span></div>
              <div><div className="kpi"><div className="val crit-text">{bajas}</div></div><span className="tiny muted">bajas este mes</span></div>
            </div>
            <p className="small muted">El socio pausa por viaje o tratamiento, o se da de baja desde la app. Recibe constancia y no pierde su historial.</p>
            <button type="button" className="btn ghost sm" onClick={() => abrir(1131, "membresia")}>Probar con Tomás H.</button>
          </div>
          {lucia && (
            <div className="card">
              <div className="card-head"><h3 style={{ margin: 0 }}>Legajo portable</h3><IdeaTag>Legajo único y portable</IdeaTag></div>
              <div className={css.minihoja}>
                <b>HOLISTIC CLUB</b>
                <span>Legajo del socio N° {lucia.n}</span>
                <i /><i /><i style={{ width: "60%" }} />
                <span className="mono">Firma digital ✓</span>
              </div>
              <p className="small muted">Si se muda, descarga su historial en PDF firmado para otro club o su médico.</p>
              <button type="button" className="btn ghost sm" onClick={() => abrir(1023, "legajo")}>Ver el legajo de {lucia.nombre}</button>
            </div>
          )}
        </div>
      </section>

      {/* ---------- Alta: un plantín en duotono verde (nivel Semilla) cortado por la ola ---------- */}
      <section className={`etq ${css.alta}`} aria-labelledby="alta-titulo">
        <PanelFoto foto={FOTOS.plantinManos} linea="verde" sizes="(max-width: 700px) 100vw, 320px" enfoque="50% 55%" className={css.altaFoto}>
          <span className={`rotulo ${css.altaRot}`}>Nivel Semilla · día uno</span>
          <Ola className={css.altaOla} color="var(--panel)" respira={false} />
          <Ola className={css.altaOlaH} sentido="horizontal" color="var(--panel)" respira={false} />
        </PanelFoto>
        <div className={css.altaTexto}>
          <span className="rotulo">Trámite de licencia</span>
          <h2 id="alta-titulo">¿Entra alguien nuevo?</h2>
          <p className="small muted" style={{ margin: 0, maxWidth: "62ch" }}>El aspirante saca foto al DNI y al REPROCANN desde su celular, el sistema lee los datos y la directiva aprueba con un toque.</p>
          <div className={css.altaAcciones}>
            <Link href="/socios/alta" className="btn green">Empezar un alta</Link>
            <IdeaTag>Alta en 5 minutos desde el celular</IdeaTag>
          </div>
        </div>
      </section>

      <FichaSocio n={sel?.n ?? null} tab={sel?.tab} onClose={cerrar} onAbrir={abrir} />
    </div>
  );
}

/* ---------------- Piezas del padrón ---------------- */

/** Un instrumento del tablero: rótulo, número de odómetro, su indicador y el detalle. Tocarlo filtra el padrón. */
function Instrumento({ i, rotulo, etiqueta, valor, indicador, detalle, activo, onClick }: {
  i: number; rotulo: string; etiqueta: string; valor: ReactNode; indicador: ReactNode; detalle: ReactNode; activo: boolean; onClick: () => void;
}) {
  return (
    <button type="button" className={`${css.instr} ${activo ? css.instrOn : ""}`} aria-pressed={activo} aria-label={etiqueta} onClick={onClick} style={{ animationDelay: `${120 + i * 70}ms` }}>
      <span className={`rotulo ${css.instrRot}`}>{rotulo}<span className={css.instrHint} aria-hidden="true">{activo ? "Filtrado" : "Filtrar →"}</span></span>
      <span className={css.instrCuerpo}>
        <span className={`numero ${css.instrVal}`}>{valor}</span>
        <span className={css.instrInd}>{indicador}</span>
      </span>
      <span className={css.instrDet}>{detalle}</span>
    </button>
  );
}

/** Reparto del semáforo del padrón en tres tramos cortados a 15°. */
function Reparto({ ok, warn, crit }: { ok: number; warn: number; crit: number }) {
  const tramos = [
    { id: "ok", n: ok, color: "var(--verde)" },
    { id: "warn", n: warn, color: "var(--amarilla)" },
    { id: "crit", n: crit, color: "var(--roja)" },
  ];
  return (
    <span className={css.reparto} role="img" aria-label={`Semáforo del padrón: ${ok} en verde, ${warn} en amarillo y ${crit} en rojo`}>
      <span className={css.repartoBarra}>
        {tramos.filter((t) => t.n > 0).map((t) => <i key={t.id} style={{ flexGrow: t.n, background: t.color }} />)}
      </span>
      <span className={css.repartoNums}>
        {tramos.map((t) => <b key={t.id} style={{ "--c": t.color } as CSSProperties}>{t.n}</b>)}
      </span>
    </span>
  );
}

/** Los próximos 60 días como una recta: una marca por cada REPROCANN que vence. */
function Pista({ items }: { items: { n: number; d: number }[] }) {
  return (
    <span className={css.pista} role="img" aria-label={`${items.length} vencimientos de REPROCANN en los próximos 60 días, ${items.filter((x) => x.d <= 30).length} en los primeros 30`}>
      <span className={css.pistaRiel}>
        <span className={css.pistaZona} />
        {items.map((x, i) => (
          <i key={x.n} className={x.d <= 7 ? css.pistaCrit : x.d <= 30 ? css.pistaWarn : undefined} style={{ left: `${Math.round(Math.max(0, Math.min(60, x.d)) / 60 * 1000) / 10}%`, animationDelay: `${300 + i * 40}ms` }} />
        ))}
      </span>
      <span className={css.pistaEje}><span>hoy</span><span>30</span><span>60 d</span></span>
    </span>
  );
}

/** Una fila del padrón. La placa de fondo y el mini-carnet comparten layoutId con
 *  la ficha: al tocarla, la ficha crece desde acá y al cerrarla vuelve. */
function FilaSocio({ s, luz, resumen, mem, onAbrir }: { s: Socio; luz: Luz; resumen: string; mem?: Membresia; onAbrir: (n: number) => void }) {
  const d = dias(s.vence);
  const dr = dias(s.ultimoRetiro);
  const uso = s.usado / s.cupo;
  return (
    <motion.li layout="position" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: CURVA }} className={`${css.filaItem} ${mem?.tipo === "baja" ? css.filaBaja : ""}`}>
      <button type="button" className={css.fila} onClick={() => onAbrir(s.n)} aria-label={`${s.nombre}, socio ${s.n}. ${resumen}. Cuota: ${s.cuota}. Abrir su ficha`}>
        <motion.span layoutId={`ficha-${s.n}`} className={css.placa} style={{ borderRadius: 8 }} transition={{ duration: 0.42, ease: CURVA }} aria-hidden="true" />
        <span className={css.colCarnet}><MiniCarnet socio={s} luz={luz} viaja /></span>
        <span className={css.colSocio}>
          <span className={css.nombre}>
            {s.nombre}
            {s.cuidador && <span className={css.marcaCuidador}>Cuidador</span>}
            {mem?.tipo === "pausa" && <span className={css.marcaPausa}><Bandera tipo="azul" size={13} />Pausa</span>}
            {mem?.tipo === "baja" && <span className={css.marcaBaja}>Baja</span>}
          </span>
          <span className={`${css.resumen} ${luz === "crit" ? css.resumenCrit : ""}`}>{resumen}</span>
        </span>
        <span className={`${css.colObjetivo} ${css.objetivo}`}>{s.objetivo}</span>
        {/* En escritorio cada dato es su columna; en celular van juntos en un renglón que se acomoda */}
        <span className={css.meta}>
          <span className={css.colCupo}>
            <span className={`${css.tubo} ${s.usado >= s.cupo ? css.tuboCrit : uso >= 0.8 ? css.tuboWarn : ""}`}>
              <i style={{ width: `${Math.round(Math.min(1, uso) * 1000) / 10}%` }} />
            </span>
            <span className={css.cupoTxt}>{s.usado}<span>/{s.cupo} g</span></span>
          </span>
          <span className={`${css.colRepro} ${css.repro} ${d < 0 ? "crit-text" : d <= 30 ? "warn-text" : d <= 60 ? "info-text" : ""}`}>{d < 0 ? "Vencido" : d <= 60 ? `en ${d} días` : fechaCorta(s.vence)}</span>
          <span className={css.cuota}>
            {s.cuota === "Al día" ? <span className={css.cuotaOk}>Al día</span> : <><Bandera tipo={s.cuota === "Debe 1 mes" ? "amarilla" : "roja"} size={15} />{s.cuota}</>}
          </span>
        </span>
        <span className={`${css.colUltimo} ${css.ultimo} ${dr <= -35 ? css.ultimoWarn : ""}`}>{dr === 0 ? "Hoy" : `hace ${-dr} d`}</span>
        <span className={`${css.colNivel} ${css.nivel}`}>{s.nivel}</span>
      </button>
    </motion.li>
  );
}
