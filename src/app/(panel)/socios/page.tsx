"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { CarnetDigital, LuzDot, Semaforo } from "@/components/club/piezas";
import { FichaSocio, type TabFicha } from "@/components/club/FichaSocio";
import { marcarEnviado, useClub } from "@/components/club/useClub";
import { Bar, IdeaTag, Kpi, PageHead, Pill } from "@/components/ui";
import { GEN, type Socio } from "@/lib/data";
import { CUPO_SOCIOS, LISTA_ESPERA, avisosReprocann, ordenarEspera, perfilGustos, semaforo } from "@/lib/data/club";
import { dias, fechaCorta, fechaDiaMes, horaAhora } from "@/lib/format";
import { useStore } from "@/lib/store";
import css from "./socios.module.css";

type Filtro = "todos" | "rojo" | "cuota" | "reprocann" | "cupo" | "docs" | "pausa";
type Orden = "n" | "nombre" | "vence" | "cupo";

const TABS_URL: TabFicha[] = ["resumen", "gustos", "retiros", "reprocann", "membresia", "legajo"];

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
  const abrir = useMemo(() => (n: number, tab?: TabFicha) => setSel({ n, tab }), []);

  const bajas = Object.entries(club.membresia).filter(([, m]) => m.tipo === "baja").length;
  const pausas = Object.entries(club.membresia).filter(([, m]) => m.tipo === "pausa").length;
  const activos = socios.length - bajas;
  const libres = Math.max(0, CUPO_SOCIOS - activos);

  const sems = useMemo(() => new Map(socios.map((s) => [s.n, semaforo(s)])), [socios]);
  const cuentaLuz = (l: "ok" | "warn" | "crit") => socios.filter((s) => sems.get(s.n)?.luz === l).length;
  const porVencer = socios.filter((s) => dias(s.vence) <= 60);
  const deudores = socios.filter((s) => s.cuota !== "Al día");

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
    <>
      <Suspense fallback={null}><DesdeURL onAbrir={abrir} /></Suspense>
      <PageHead fase="Club · padrón de socios" titulo="Socios" lead="Todo el padrón con su semáforo. Tocá un socio para ver su ficha, su carnet y su historial.">
        <Link href="/socios/alta" className="btn green">+ Alta en 5 minutos</Link>
      </PageHead>

      <div className="grid g4">
        <Kpi lab="Socios activos" val={`${activos} / ${CUPO_SOCIOS}`} sub={libres ? `${libres} ${libres === 1 ? "lugar libre" : "lugares libres"}, ya se invitó de la lista de espera` : "Cupo completo, hay lista de espera"} />
        <div className="card kpi">
          <div className="lab">Semáforo del padrón</div>
          <div className="val row" style={{ gap: 14 }}>
            <span className="ok-text">{cuentaLuz("ok")}</span>
            <span className="warn-text">{cuentaLuz("warn")}</span>
            <span className="crit-text">{cuentaLuz("crit")}</span>
          </div>
          <div className="sub">verde, amarillo y rojo</div>
        </div>
        <Kpi lab="REPROCANN por vencer" val={porVencer.length} sub="en los próximos 60 días" tone={porVencer.length ? "warn" : undefined} />
        <Kpi lab="Cuota pendiente" val={deudores.length} sub={`${deudores.filter((s) => s.cuota === "Debe 2 meses").length} deben 2 meses`} tone={deudores.length ? "warn" : undefined} />
      </div>

      <div className="card mt">
        <div className="card-head">
          <h2>Padrón</h2>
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
        <div className="chips" style={{ margin: "10px 0 12px" }}>
          {FILTROS.map((f) => (
            <button key={f.id} type="button" className={`chip ${filtro === f.id ? "on" : ""}`} onClick={() => setFiltro(f.id)}>
              {f.label} <span className="muted">{socios.filter((s) => pasa(s, f.id)).length}</span>
            </button>
          ))}
        </div>
        <div className="tablewrap">
          <table>
            <thead>
              <tr><th>Semáforo</th><th>N°</th><th>Socio</th><th>Objetivo</th><th>Cupo del mes</th><th>REPROCANN</th><th>Cuota</th><th>Último retiro</th><th>Nivel</th></tr>
            </thead>
            <tbody>
              {visibles.map((s) => {
                const sem = sems.get(s.n)!;
                const d = dias(s.vence);
                const mem = club.membresia[s.n];
                const dr = dias(s.ultimoRetiro);
                return (
                  <tr key={s.n} className="click" tabIndex={0} onClick={() => abrir(s.n)} onKeyDown={(e) => e.key === "Enter" && abrir(s.n)} style={mem?.tipo === "baja" ? { opacity: 0.5 } : undefined}>
                    <td><Semaforo socio={s} /></td>
                    <td className="mono muted">{s.n}</td>
                    <td>
                      <span className="row nowrap" style={{ gap: 6 }}>
                        <b style={{ fontWeight: 600 }}>{s.nombre}</b>
                        {s.cuidador && <Pill tone="violeta">Cuidador</Pill>}
                        {mem && <Pill tone={mem.tipo === "baja" ? "crit" : "warn"}>{mem.tipo === "baja" ? "Baja" : "Pausa"}</Pill>}
                      </span>
                      <span className="tiny muted">{sem.resumen}</span>
                    </td>
                    <td className="small">{s.objetivo}</td>
                    <td>
                      <div className="row nowrap" style={{ gap: 8 }}>
                        <Bar value={s.usado} max={s.cupo} width={70} color={s.usado >= s.cupo ? "var(--crit)" : s.usado / s.cupo >= 0.8 ? "var(--warn)" : undefined} />
                        <span className="small mono">{s.usado}/{s.cupo} g</span>
                      </div>
                    </td>
                    <td className={`small ${d < 0 ? "crit-text" : d <= 30 ? "warn-text" : d <= 60 ? "info-text" : ""}`}>{d < 0 ? "Vencido" : d <= 60 ? `en ${d} días` : fechaCorta(s.vence)}</td>
                    <td><Pill tone={s.cuota === "Al día" ? "ok" : s.cuota === "Debe 1 mes" ? "warn" : "crit"}>{s.cuota}</Pill></td>
                    <td className={`small ${dr <= -35 ? "warn-text" : "muted"}`}>{dr === 0 ? "Hoy" : `hace ${-dr} d`}</td>
                    <td className="small">{s.nivel}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!visibles.length && <div className="empty">Ningún socio coincide con la búsqueda.</div>}
        {visibles.length < lista.length && (
          <div className="row" style={{ justifyContent: "center", marginTop: 12 }}>
            <button type="button" className="btn ghost sm" onClick={() => setTodos(true)}>Mostrar los {lista.length} socios</button>
          </div>
        )}
      </div>

      <div className="grid g2 mt">
        <div className="card">
          <div className="card-head">
            <h2>Lista de espera</h2>
            <IdeaTag>Lista de espera inteligente</IdeaTag>
          </div>
          <p className="small muted" style={{ marginTop: -4 }}>La comisión definió un cupo de {CUPO_SOCIOS} socios. Cuando se libera un lugar, el sistema invita solo al primero de la fila y le da 48 h para completar el alta.</p>
          <div className="stack tight">
            {espera.map((a, i) => {
              const invitado = i < libres || !!club.enviados[`invita-${a.id}`];
              return (
                <div key={a.id} className={css.fila}>
                  <span className={css.pos}>{i + 1}</span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <b className="small">{a.nombre}</b> <span className="tiny muted">· {a.objetivo}</span>
                    <div className="tiny muted">{a.motivo}</div>
                  </div>
                  {invitado ? (
                    <Link href="/socios/alta" className="pill ok" style={{ textDecoration: "none" }}>Invitado · completar alta</Link>
                  ) : (
                    <button type="button" className="btn ghost sm" onClick={() => { marcarEnviado(`invita-${a.id}`, horaAhora()); st.toast(`Invitación enviada por WhatsApp a ${a.nombre}`); }}>Invitar</button>
                  )}
                </div>
              );
            })}
          </div>
          <div className="row between" style={{ marginTop: 10, gap: 8 }}>
            <p className="tiny muted" style={{ margin: 0 }}>Orden: primero REPROCANN vigente, después con padrino, después por fecha de pedido.</p>
            <a href="/sumate" target="_blank" rel="noopener" className="btn ghost sm">Ver el formulario para sumarse ↗</a>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>Renovaciones en curso</h2>
            <IdeaTag>Renovación de REPROCANN acompañada</IdeaTag>
          </div>
          <p className="small muted" style={{ marginTop: -4 }}>Avisos automáticos a los 60, 30 y 7 días con el paso a paso y turno con un médico de la red.</p>
          <div className="stack tight">
            {renovar.slice(0, 7).map((s) => {
              const d = dias(s.vence);
              const av = avisosReprocann(s);
              return (
                <button key={s.n} type="button" className={css.renov} onClick={() => abrir(s.n, "reprocann")}>
                  <span style={{ minWidth: 0, flex: 1, textAlign: "left" }}>
                    <b className="small">{s.nombre}</b> <span className="mono tiny muted">#{s.n}</span>
                    <span className={`tiny ${d <= 7 ? "crit-text" : d <= 30 ? "warn-text" : "info-text"}`} style={{ display: "block" }}>{d < 0 ? "Vencido" : `Vence el ${fechaDiaMes(s.vence)}, en ${d} días`}</span>
                  </span>
                  <span className="row nowrap" style={{ gap: 4 }}>
                    {av.map((a) => (
                      <span key={a.antes} className={`${css.aviso} ${a.estado === "Enviado" ? css.avisoOk : ""}`} title={`${a.antes} días antes: ${a.estado}`}>{a.antes}</span>
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="legend" style={{ marginTop: 10 }}>
            <span><i style={{ background: "var(--verde)" }} />aviso enviado</span>
            <span><i style={{ background: "var(--line-2)" }} />programado</span>
          </div>
        </div>
      </div>

      <h2 className="mt2">Así funciona en cada ficha</h2>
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

      <div className="card mt">
        <div className="row between">
          <div>
            <h2 style={{ marginBottom: 4 }}>¿Entra alguien nuevo?</h2>
            <span className="small muted">El aspirante saca foto al DNI y al REPROCANN desde su celular, el sistema lee los datos y la directiva aprueba con un toque.</span>
          </div>
          <div className="row">
            <IdeaTag>Alta en 5 minutos desde el celular</IdeaTag>
            <Link href="/socios/alta" className="btn green">Empezar un alta</Link>
          </div>
        </div>
      </div>

      <FichaSocio n={sel?.n ?? null} tab={sel?.tab} onClose={() => setSel(null)} onAbrir={abrir} />
    </>
  );
}
