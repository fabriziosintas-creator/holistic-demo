"use client";

// App del socio (pantalla suelta, sin menú lateral). Mobile first: en escritorio
// se muestra dentro de un marco de celular. Se instala desde el navegador (PWA).

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { CarnetDigital } from "@/components/club/piezas";
import { BidonCupo } from "@/components/marca2/Instrumentos";
import { Ola } from "@/components/marca2/Ola";
import { Resumen2026 } from "@/components/socio/Resumen2026";
import { Semaforo } from "@/components/ui";
import { useMedia } from "@/lib/useMedia";
import { DiarioForm, PuntuarFlor, Votacion } from "@/components/club/compartidos";
import { Cara } from "@/components/club2/Cara";
import { marcarEnviado, setClub, useClub, type Reserva } from "@/components/club/useClub";
import { Bar, IdeaTag, Pill, QR } from "@/components/ui";
import { GEN, GENETICAS, OBJETIVOS, type GeneticaId, type Objetivo, type Socio } from "@/lib/data";
import {
  DIAS_RESERVA, MOMENTOS, NIVELES, SABORES, cuotaAdeudada, diarioBase, firma, franjas, movimientosPuntos, notificacionesDe,
  primerNombre, proximoNivel, recomendar, type Momento, type Sabor,
} from "@/lib/data/club";
import { HOY, HOY_LARGO, dias, fechaCorta, fechaDiaMes, horaAhora, money, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import css from "./socio.module.css";

type Tab = "inicio" | "reservar" | "geneticas" | "bienestar" | "yo";

const ICONOS: Record<Tab, ReactNode> = {
  inicio: <path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  reservar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  geneticas: <><path d="M5 19C5 10.5 10.5 5 20 4c-.5 9.5-6 15-15 15z" /><path d="M5 19l8-8" /></>,
  bienestar: <path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" />,
  yo: <><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20.5c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6" /></>,
};
const TABS: { id: Tab; label: string }[] = [
  { id: "inicio", label: "Inicio" },
  { id: "reservar", label: "Reservar" },
  { id: "geneticas", label: "Genéticas" },
  { id: "bienestar", label: "Bienestar" },
  { id: "yo", label: "Yo" },
];

function DesdeURL({ onN }: { onN: (n: number) => void }) {
  const p = useSearchParams();
  const n = Number(p.get("n"));
  useEffect(() => {
    if (n) onN(n);
  }, [n, onN]);
  return null;
}

export default function AppSocioPage() {
  const st = useStore();
  const [n, setN] = useState(1023);
  const s = st.socio(n) ?? st.socios[0];
  return (
    <div className={`${css.stage} oscuro oscuro-pagina`}>
      <Ola sentido="horizontal" className={css.stageOla} color="var(--etiqueta)" />
      <Suspense fallback={null}><DesdeURL onN={setN} /></Suspense>
      <aside className={css.aside}>
        <div>
          <span className="demo-flag">Datos de ejemplo</span>
          <div className="phase">Pantalla · app del socio</div>
          <h1 className="titulo-largada">La app del socio</h1>
          <Semaforo />
          <p className="lead" style={{ marginBottom: 0 }}>Así la ve cada socio en su celular. Se instala desde el navegador, sin pasar por las tiendas de apps, que suelen rechazar temas de cannabis.</p>
        </div>
        <div className={css.lista}>
          <span>Cupo del mes en vivo y carnet con QR que cambia cada 30 s</span>
          <span>Reserva con turno y QR para el retiro express</span>
          <span>Sommelier que recomienda según el stock real</span>
          <span>Puntuar la flor y diario de bienestar</span>
          <span>Cuota con MercadoPago, Holistic Points y votación</span>
        </div>
        <div className="chips">
          <IdeaTag>Carnet digital con QR dinámico</IdeaTag>
          <IdeaTag>Sommelier de genéticas</IdeaTag>
          <IdeaTag>Diario de bienestar</IdeaTag>
          <IdeaTag>Holistic Points sin fricción</IdeaTag>
          <IdeaTag>Votación de la próxima genética</IdeaTag>
        </div>
        <p className="note">Cambiá de socio con el selector de arriba del celular. Todo lo que hagas acá impacta en el panel: reservas, pagos y puntos.</p>
      </aside>
      <AppTelefono key={s.n} s={s} onCambiar={setN} />
    </div>
  );
}

function AppTelefono({ s, onCambiar }: { s: Socio; onCambiar: (n: number) => void }) {
  const st = useStore();
  const [tab, setTab] = useState<Tab>("inicio");
  const [genPre, setGenPre] = useState<GeneticaId | undefined>(undefined);
  const notis = notificacionesDe(s, st.stock);
  const pantalla = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  // Hasta 520 px la app ocupa toda la pantalla y scrollea la ventana; más ancho, scrollea el celular.
  const angosto = useMedia("(max-width: 520px)", false);
  const quieto = useMedia("(prefers-reduced-motion: reduce)", false);

  // Scroll suave (lenis) sincronizado con GSAP: solo en esta pantalla de presentación.
  useEffect(() => {
    const el = pantalla.current;
    if (quieto || !el) return;
    const l = angosto
      ? new Lenis({ autoRaf: false })
      : new Lenis({ wrapper: el, content: el.firstElementChild as HTMLElement, autoRaf: false });
    lenis.current = l;
    l.on("scroll", ScrollTrigger.update);
    const latido = (t: number) => l.raf(t * 1000);
    gsap.ticker.add(latido);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(latido);
      l.destroy();
      lenis.current = null;
    };
  }, [angosto, quieto]);

  const arriba = () => {
    lenis.current?.scrollTo(0, { immediate: true });
    pantalla.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  };
  const ir = (t: Tab) => {
    setTab(t);
    arriba();
    if (t !== "reservar") setGenPre(undefined);
  };

  return (
    <div className={css.phone}>
      <div className={css.notch} aria-hidden="true" />
      <div className={css.status} aria-hidden="true"><span>17:05</span><span>5G ▮▮▮ 82%</span></div>
      <header className={css.head}>
        <div className={css.brand}>HOLISTIC<small>APP DEL SOCIO</small></div>
        <div className={css.quien}>
          <select value={s.n} onChange={(e) => onCambiar(+e.target.value)} aria-label="Ver la app como otro socio (demo)">
            {st.socios.filter((x) => x.destacado || x.n > 1500).map((x) => <option key={x.n} value={x.n}>{x.nombre}</option>)}
          </select>
          <button type="button" className={css.campana} onClick={() => ir("yo")} aria-label={`${notis.length} notificaciones`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4" /></svg>
            <span className={css.badge}>{notis.length}</span>
          </button>
        </div>
      </header>

      <div className={css.screen} ref={pantalla} data-scroller="">
        <div className={css.screenIn}>
          {tab === "inicio" && <Inicio s={s} ir={ir} resumen={<Resumen2026 socio={s} angosto={angosto} quieto={quieto} />} />}
          {tab === "reservar" && <Reservar s={s} genPre={genPre} />}
          {tab === "geneticas" && <Geneticas s={s} onReservar={(g) => { setGenPre(g); setTab("reservar"); arriba(); }} />}
          {tab === "bienestar" && <Bienestar s={s} />}
          {tab === "yo" && <Yo s={s} />}
        </div>
      </div>

      <nav className={css.tabbar} aria-label="Secciones de la app">
        {TABS.map((t) => (
          <button key={t.id} type="button" className={tab === t.id ? css.tabOn : ""} onClick={() => ir(t.id)} aria-current={tab === t.id ? "page" : undefined}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONOS[t.id]}</svg>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

/* ---------------- Piezas ---------------- */

function Tile({ children, tono, titulo, idea }: { children: ReactNode; tono?: "hl" | "rosa"; titulo?: string; idea?: string }) {
  return (
    <section className={`${css.tile} ${tono === "hl" ? css.tileHl : tono === "rosa" ? css.tileRosa : ""}`}>
      {(titulo || idea) && (
        <div className="row between" style={{ marginBottom: 8, gap: 6 }}>
          {titulo && <h2 style={{ margin: 0 }}>{titulo}</h2>}
          {idea && <IdeaTag>{idea}</IdeaTag>}
        </div>
      )}
      {children}
    </section>
  );
}

function useReservado(s: Socio) {
  const club = useClub();
  const mias = club.reservas.filter((r) => r.socio === s.n);
  return { mias, reservado: mias.reduce((a, r) => a + r.gramos, 0) };
}

function TicketReserva({ r, onCancelar }: { r: Reserva; onCancelar?: () => void }) {
  return (
    <div className={css.ticket}>
      <Pill tone="ok">Reserva confirmada</Pill>
      <QR value={`HOLISTIC-RESERVA|${r.id}|socio:${r.socio}|${r.gen}|${r.gramos}g|${r.fecha}|${r.franja}`} size={150} />
      <b>{r.gramos} g de {GEN[r.gen].nombre}</b>
      <span className="small muted">{r.fecha === HOY ? "Hoy" : fechaCorta(r.fecha)} · {r.franja} · código <span className="mono">{r.id}</span></span>
      <span className="tiny muted">Mostralo en la sede: el retiro express valida identidad, cupo y stock en segundos.</span>
      {onCancelar && <button type="button" className="btn ghost sm" onClick={onCancelar}>Cancelar reserva</button>}
    </div>
  );
}

/* ---------------- Inicio ---------------- */

function Inicio({ s, ir, resumen }: { s: Socio; ir: (t: Tab) => void; resumen: ReactNode }) {
  const st = useStore();
  const club = useClub();
  const { mias, reservado } = useReservado(s);
  const resto = Math.max(0, s.cupo - s.usado);
  const d = dias(s.vence);
  const cumple = s.cumple === HOY.slice(5);
  const regalo = club.enviados[`cumple-${s.n}`];
  const prox = proximoNivel(s);
  const notis = notificacionesDe(s, st.stock);
  return (
    <>
      <div>
        <div className="muted small">{HOY_LARGO[0].toUpperCase() + HOY_LARGO.slice(1)}</div>
        <div className={css.hola}>Hola, {primerNombre(s.nombre)}</div>
      </div>

      {cumple && (
        <Tile tono="rosa" idea="Regalo de cumpleaños">
          <b>¡Feliz cumpleaños, {primerNombre(s.nombre)}!</b>
          <p className="small muted" style={{ margin: "4px 0 10px" }}>Te regalamos 100 Holistic Points y 10% en el growshop toda la semana.</p>
          <button type="button" className="btn sm" disabled={!!regalo} onClick={() => { st.sumarPuntos(s.n, 100, "regalo de cumpleaños"); marcarEnviado(`cumple-${s.n}`, horaAhora()); }}>{regalo ? "Regalo recibido ✓" : "Recibir mi regalo"}</button>
        </Tile>
      )}

      <Tile titulo="Tu cupo de noviembre" idea="Cupo que se ve en vivo">
        <div className={css.cupo}>
          {/* El cupo es el bidón: se vacía a medida que retirás */}
          <BidonCupo valor={resto / (s.cupo || 1)} color={resto / (s.cupo || 1) < 0.25 ? "var(--warn)" : "var(--verde)"} titulo={`Te quedan ${resto} de ${s.cupo} gramos`} texto={<><b className={css.cupoResto}>{resto} g</b> de {s.cupo}</>} className={css.cupoBidon} />
          <div style={{ minWidth: 0 }}>
            <div className="small">Usaste <b>{s.usado} g</b> de <b>{s.cupo} g</b>.</div>
            {reservado > 0 && <div className="small info-text">{reservado} g reservados para retirar</div>}
            <div className="tiny muted">Se renueva el 1 de diciembre.</div>
            <button type="button" className="btn green sm" style={{ marginTop: 8 }} disabled={resto <= 0} onClick={() => ir("reservar")}>{resto <= 0 ? "Cupo completo" : "Reservar retiro"}</button>
          </div>
        </div>
      </Tile>

      {mias[0] && <TicketReserva r={mias[0]} />}

      {s.cuota !== "Al día" && (
        <Tile tono="hl">
          <div className="row between">
            <div>
              <b className="warn-text">Cuota: {s.cuota.toLowerCase()}</b>
              <div className="tiny muted">{money(cuotaAdeudada(s))} · precio de ejemplo</div>
            </div>
            <button type="button" className="btn green sm" onClick={() => st.pagarCuota(s.n)}>Pagar con MercadoPago</button>
          </div>
        </Tile>
      )}
      {d <= 60 && (
        <Tile>
          <b className={d <= 7 ? "crit-text" : "warn-text"}>{d < 0 ? "Tu REPROCANN venció" : `Tu REPROCANN vence en ${d} días`}</b>
          <p className="tiny muted" style={{ margin: "4px 0 8px" }}>Te acompañamos: paso a paso y turno con un médico de la red.</p>
          <button type="button" className="btn ghost sm" onClick={() => st.toast("Turno pedido: lun 30/11 10:30, teleconsulta con Dra. Inés C.")}>Pedir turno para renovar</button>
        </Tile>
      )}

      <div>
        <div className="row between" style={{ marginBottom: 8 }}>
          <h2 style={{ margin: 0, fontSize: 13 }}>Tu carnet</h2>
          <IdeaTag>Carnet digital con QR dinámico</IdeaTag>
        </div>
        <CarnetDigital socio={s} compact qrSize={100} />
      </div>

      <Tile titulo="Holistic Points" idea="Holistic Points sin fricción">
        <div className="row between">
          <div><span className={css.cupoNum}>{s.puntos.toLocaleString("es-AR")}</span> <span className="small muted">puntos</span></div>
          <Pill tone={s.nivel === "Cosecha" ? "violeta" : s.nivel === "Planta" ? "info" : "ok"}>Nivel {s.nivel}</Pill>
        </div>
        <div style={{ margin: "10px 0 4px" }}><Bar value={prox.avance} color="var(--violeta)" /></div>
        <div className="tiny muted">{prox.siguiente ? `${prox.falta} para ${prox.siguiente}` : prox.falta}. Se suman solos con tu DNI o teléfono.</div>
      </Tile>

      <Tile titulo="Novedades">
        {notis.slice(0, 3).map((nn) => (
          <div key={nn.id} className={css.noti}>
            <span className={css.notiDot} style={{ background: `var(--${nn.tono === "violeta" ? "violeta" : nn.tono})` }} />
            <div style={{ minWidth: 0 }}>
              <b className="small">{nn.titulo}</b>
              <div className="tiny muted">{nn.texto}</div>
            </div>
          </div>
        ))}
        <button type="button" className="btn ghost sm" style={{ marginTop: 6 }} onClick={() => ir("yo")}>Ver todas</button>
      </Tile>

      {resumen}

      <Instalar />
    </>
  );
}

function Instalar() {
  return (
    <Tile>
      <div className={css.instalar}>
        <span className={css.instalarIcono}>H</span>
        <div style={{ minWidth: 0 }}>
          <b className="small">Instalala desde el navegador</b>
          <div className="tiny muted">iPhone: Compartir → Agregar a inicio. Android: menú ⋮ → Instalar app. Sin tiendas de apps y sin ocupar lugar.</div>
        </div>
      </div>
    </Tile>
  );
}

/* ---------------- Reservar ---------------- */

function Reservar({ s, genPre }: { s: Socio; genPre?: GeneticaId }) {
  const st = useStore();
  const { mias, reservado } = useReservado(s);
  const [gen, setGen] = useState<GeneticaId | null>(genPre ?? null);
  const [gramos, setGramos] = useState(5);
  const [dia, setDia] = useState(HOY);
  const [franja, setFranja] = useState<string | null>(null);
  const [hecha, setHecha] = useState<Reserva | null>(null);

  const resto = Math.max(0, s.cupo - s.usado - reservado);
  const d = dias(s.vence);
  const bloqueo = d < 0
    ? "Tu REPROCANN está vencido. Renovalo para volver a reservar: te acompañamos con el paso a paso."
    : s.cuota === "Debe 2 meses"
      ? "Tenés dos cuotas pendientes. Regularizá con MercadoPago y reservá enseguida."
      : resto <= 0
        ? `Ya usaste o reservaste todo tu cupo de noviembre (${s.cupo} g). Se renueva el 1 de diciembre.`
        : null;
  const stockG = gen ? st.stock[gen] ?? 0 : 0;
  const max = Math.max(1, Math.min(resto, stockG, 20));
  const g = Math.min(gramos, max);
  const listas = franjas(dia);

  const confirmar = () => {
    if (!gen || !franja) return;
    const r: Reserva = { id: `R-${firma(`${s.n}${gen}${g}${dia}${franja}${mias.length}`).slice(0, 5)}`, socio: s.n, gen, gramos: g, fecha: dia, franja, creada: horaAhora() };
    setClub((x) => ({ ...x, reservas: [r, ...x.reservas] }));
    st.addAudit("Reserva de retiro", `${s.nombre} (#${s.n}) reservó ${g} g de ${GEN[gen].nombre} para ${dia === HOY ? "hoy" : fechaCorta(dia)} ${franja}. Código ${r.id}`);
    st.toast(`Reserva confirmada: ${g} g de ${GEN[gen].nombre}, ${franja}`);
    setHecha(r);
  };
  const cancelar = (id: string) => {
    setClub((x) => ({ ...x, reservas: x.reservas.filter((r) => r.id !== id) }));
    st.toast("Reserva cancelada. Los gramos vuelven a tu cupo.");
    setHecha(null);
  };

  if (hecha) {
    return (
      <>
        <TicketReserva r={hecha} onCancelar={() => cancelar(hecha.id)} />
        <button type="button" className="btn ghost" onClick={() => { setHecha(null); setGen(null); setFranja(null); }}>Hacer otra reserva</button>
      </>
    );
  }

  return (
    <>
      <div>
        <div className={css.hola} style={{ fontSize: 20 }}>Reservá tu retiro</div>
        <div className="small muted">Elegís flor, gramos y horario. En la sede mostrás el QR y listo.</div>
      </div>
      <div className="row" style={{ gap: 6 }}>
        <IdeaTag>Turnos para evitar filas</IdeaTag>
        <IdeaTag>Retiro express con QR</IdeaTag>
      </div>
      {mias.length > 0 && (
        <Tile titulo="Tus reservas">
          {mias.map((r) => (
            <div key={r.id} className="row between small" style={{ padding: "4px 0" }}>
              <span><span className="swatch" style={{ background: GEN[r.gen].color }} />{r.gramos} g {GEN[r.gen].nombre} · {r.fecha === HOY ? "hoy" : fechaDiaMes(r.fecha)} {r.franja.split(" a ")[0]}</span>
              <button type="button" className="btn ghost sm" onClick={() => setHecha(r)}>Ver QR</button>
            </div>
          ))}
        </Tile>
      )}
      {bloqueo ? (
        <Tile>
          <b className="warn-text">No podés reservar por ahora</b>
          <p className="small muted" style={{ margin: "6px 0 10px" }}>{bloqueo}</p>
          {s.cuota === "Debe 2 meses" && <button type="button" className="btn green sm" onClick={() => st.pagarCuota(s.n)}>Pagar con MercadoPago</button>}
        </Tile>
      ) : (
        <>
          <Tile titulo="1 · Elegí la flor">
            <div className="stack tight">
              {GENETICAS.map((x) => {
                const stock = st.stock[x.id] ?? 0;
                return (
                  <button key={x.id} type="button" className={`${css.gen} ${gen === x.id ? css.genOn : ""}`} disabled={!x.disponible || stock <= 0} onClick={() => setGen(x.id)}>
                    <span className={css.genColor} style={{ background: x.color }}>{x.nombre.split(" ").map((p) => p[0]).join("")}</span>
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <b className="small">{x.nombre}</b>
                      <span className="tiny muted" style={{ display: "block" }}>{x.disponible ? `${x.tipo} · ${x.terp} · ${stock} g en stock` : "Llega en febrero"}</span>
                    </span>
                    {s.fav.includes(x.id) && <Pill tone="rosa">Favorita</Pill>}
                  </button>
                );
              })}
            </div>
          </Tile>
          <Tile titulo="2 · ¿Cuántos gramos?">
            <div className="row between">
              <span className={css.cupoNum}>{gen ? g : "–"} g</span>
              <span className="tiny muted" style={{ textAlign: "right" }}>Disponible en tu cupo: {resto} g<br />{gen ? `Stock: ${stockG} g` : "Elegí una flor primero"}</span>
            </div>
            <input type="range" min={1} max={max} value={g} disabled={!gen} onChange={(e) => setGramos(+e.target.value)} aria-label="Gramos" />
            <div className={css.chipsMini}>
              {[5, 10].filter((v) => v <= max).map((v) => <button key={v} type="button" className={`chip ${g === v ? "on" : ""}`} disabled={!gen} onClick={() => setGramos(v)}>Frasco de {v} g</button>)}
            </div>
          </Tile>
          <Tile titulo="3 · Día y horario">
            <div className={css.chipsMini} style={{ marginBottom: 8 }}>
              {DIAS_RESERVA.map((x) => <button key={x.id} type="button" className={`chip ${dia === x.fecha ? "on" : ""}`} onClick={() => { setDia(x.fecha); setFranja(null); }}>{x.label} · {x.sub}</button>)}
            </div>
            <div className={css.franjas}>
              {listas.map((f) => {
                const libres = f.cupo - f.ocupados;
                return (
                  <button key={f.id} type="button" className={`${css.franja} ${franja === f.label ? css.franjaOn : ""}`} disabled={libres <= 0} onClick={() => setFranja(f.label)}>
                    <b>{f.label}</b>
                    <span className={`tiny ${libres <= 2 ? "warn-text" : "muted"}`} style={{ display: "block" }}>{libres <= 0 ? "Completo" : `Quedan ${libres} lugares`}</span>
                  </button>
                );
              })}
            </div>
          </Tile>
          <button type="button" className="btn green" disabled={!gen || !franja} onClick={confirmar}>
            {!gen ? "Elegí una flor" : !franja ? "Elegí un horario" : `Confirmar ${g} g de ${GEN[gen].nombre}`}
          </button>
        </>
      )}
    </>
  );
}

/* ---------------- Genéticas ---------------- */

function Geneticas({ s, onReservar }: { s: Socio; onReservar: (g: GeneticaId) => void }) {
  const st = useStore();
  const club = useClub();
  const [objetivo, setObjetivo] = useState<Objetivo>(s.objetivo);
  const [momento, setMomento] = useState<Momento>("Noche");
  const [sabor, setSabor] = useState<Sabor>("Cualquiera");
  const recs = recomendar({ socio: s, objetivo, sabor, momento, stock: st.stock, retiros: st.retiros, socios: st.socios });
  const top = recs[0];
  const avisame = club.enviados[`avisame-${s.n}`];
  return (
    <>
      <Tile titulo="¿Qué buscás hoy?" idea="Sommelier de genéticas">
        <div className="stack tight">
          <div className={css.chipsMini}>{OBJETIVOS.map((o) => <button key={o} type="button" className={`chip ${objetivo === o ? "on" : ""}`} onClick={() => setObjetivo(o)}>{o}</button>)}</div>
          <div className={css.chipsMini}>{MOMENTOS.map((m) => <button key={m} type="button" className={`chip ${momento === m ? "on" : ""}`} onClick={() => setMomento(m)}>{m}</button>)}</div>
          <select value={sabor} onChange={(e) => setSabor(e.target.value as Sabor)} aria-label="Sabor">
            {SABORES.map((x) => <option key={x} value={x}>{x === "Cualquiera" ? "Cualquier sabor" : `Sabor ${x.toLowerCase()}`}</option>)}
          </select>
        </div>
        {top && (
          <div className={`${css.tile} ${css.tileHl}`} style={{ marginTop: 10 }}>
            <div className="row between">
              <span className="row nowrap" style={{ gap: 8 }}><span className={css.genColor} style={{ background: GEN[top.gen].color }}>{top.pct}%</span><b>{GEN[top.gen].nombre}</b></span>
              {top.nueva && <Pill tone="info">Para probar</Pill>}
            </div>
            <ul className="small" style={{ margin: "8px 0", paddingLeft: 18 }}>
              {top.razones.slice(0, 4).map((r) => <li key={r}>{r}</li>)}
            </ul>
            <button type="button" className="btn green sm" onClick={() => onReservar(top.gen)}>Reservar esta</button>
            {recs.length > 1 && <div className="tiny muted" style={{ marginTop: 8 }}>También: {recs.slice(1, 3).map((r) => `${GEN[r.gen].nombre} (${r.pct}%)`).join(" · ")}</div>}
          </div>
        )}
      </Tile>

      <Tile titulo="Disponibles hoy">
        <div className="stack tight">
          {GENETICAS.filter((x) => x.disponible).map((x) => {
            const stock = st.stock[x.id] ?? 0;
            return (
              <div key={x.id} className={css.gen}>
                <span className={css.genColor} style={{ background: x.color }}>{x.thc}%</span>
                <span style={{ minWidth: 0, flex: 1 }}>
                  <b className="small">{x.nombre}</b>
                  <span className="tiny muted" style={{ display: "block" }}>{x.tipo} · {x.efectos.join(", ").toLowerCase()}</span>
                  <Bar value={stock} max={700} color={x.color} />
                </span>
                <button type="button" className="btn ghost sm" disabled={stock <= 0} onClick={() => onReservar(x.id)}>{stock > 0 ? "Reservar" : "Sin stock"}</button>
              </div>
            );
          })}
        </div>
        <div className="tiny muted" style={{ marginTop: 6 }}>THC según el análisis de cada lote.</div>
      </Tile>

      <Tile titulo="Lo que viene">
        <div className={css.gen}>
          <span className={css.genColor} style={{ background: GEN.purple.color }}>PP</span>
          <span style={{ minWidth: 0, flex: 1 }}>
            <b className="small">{GEN.purple.nombre}</b>
            <span className="tiny muted" style={{ display: "block" }}>{GEN.purple.proxima}</span>
          </span>
        </div>
        <button type="button" className="btn ghost sm" style={{ marginTop: 8 }} disabled={!!avisame} onClick={() => { marcarEnviado(`avisame-${s.n}`, horaAhora()); st.toast("Listo: te avisamos por WhatsApp cuando llegue Purple Punch"); }}>{avisame ? "Te vamos a avisar ✓" : "Avisame cuando llegue"}</button>
      </Tile>

      <Tile titulo="Votá la próxima genética" idea="Votación de la próxima genética">
        <Votacion socio={s} />
      </Tile>
    </>
  );
}

/* ---------------- Bienestar ---------------- */

function Bienestar({ s }: { s: Socio }) {
  const st = useStore();
  const club = useClub();
  const entradas = [...club.diario.filter((e) => e.socio === s.n), ...diarioBase(s)];
  const porGen = new Map<GeneticaId, number[]>();
  for (const e of entradas) porGen.set(e.gen, [...(porGen.get(e.gen) ?? []), e.objetivo]);
  const mejor = [...porGen].map(([gen, v]) => ({ gen, prom: v.reduce((a, b) => a + b, 0) / v.length, n: v.length })).sort((a, b) => b.prom - a.prom)[0];
  return (
    <>
      <div>
        <div className={css.hola} style={{ fontSize: 20 }}>Bienestar</div>
        <div className="small muted">Registro personal y acompañamiento. No reemplaza a tu médico.</div>
      </div>
      <Tile titulo="Puntuá tus flores">
        <PuntuarFlor socio={s} max={3} />
        <div className="tiny muted" style={{ marginTop: 6 }}>Cada puntuación suma 5 puntos y mejora tus recomendaciones.</div>
      </Tile>
      <Tile titulo="¿Cómo te sentiste?" idea="Diario de bienestar">
        <DiarioForm socio={s} />
      </Tile>
      <Tile titulo="Tu diario">
        {mejor && <p className="small" style={{ marginTop: 0 }}>Con <b style={{ color: GEN[mejor.gen].color }}>{GEN[mejor.gen].nombre}</b> te fue mejor: {mejor.prom.toFixed(1)} de 5 en {mejor.n} registros.</p>}
        {entradas.slice(0, 6).map((e) => (
          <div key={e.id} className={css.noti}>
            <Cara valor={e.objetivo || 3} size={22} titulo={`Objetivo: ${e.objetivo} de 5`} />
            <div style={{ minWidth: 0 }}>
              <b className="small">{GEN[e.gen].nombre}</b> <span className="tiny muted">· {e.fecha === HOY ? "hoy" : fechaDiaMes(e.fecha)}</span>
              <div className="tiny muted">Descanso {e.descanso}/5 · dolor {e.dolor}/10 · ánimo {e.animo}/5{e.nota ? ` · ${e.nota}` : ""}</div>
            </div>
          </div>
        ))}
        <button type="button" className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => st.toast("Te mandamos por mail el informe para tu médico (PDF)")}>Armar informe para mi médico</button>
      </Tile>
    </>
  );
}

/* ---------------- Yo ---------------- */

function Yo({ s }: { s: Socio }) {
  const st = useStore();
  const club = useClub();
  const prox = proximoNivel(s);
  const movs = movimientosPuntos(s);
  const notis = notificacionesDe(s, st.stock);
  const padrino = s.padrino ? st.socio(s.padrino) : undefined;
  const mem = club.membresia[s.n];
  return (
    <>
      <Tile titulo="Holistic Points" idea="Holistic Points sin fricción">
        <div className="row between">
          <span className={css.cupoNum}>{s.puntos.toLocaleString("es-AR")}</span>
          <Pill tone={s.nivel === "Cosecha" ? "violeta" : s.nivel === "Planta" ? "info" : "ok"}>Nivel {s.nivel}</Pill>
        </div>
        <div className="row" style={{ gap: 4, margin: "10px 0 4px" }}>
          {NIVELES.map((nv) => (
            <div key={nv.id} style={{ flex: 1, textAlign: "center" }}>
              <div style={{ height: 6, borderRadius: 3, background: NIVELES.findIndex((x) => x.id === s.nivel) >= NIVELES.indexOf(nv) ? nv.color : "var(--panel-3)" }} />
              <span className="tiny" style={{ color: nv.id === s.nivel ? "var(--fg)" : "var(--muted)" }}>{nv.id}</span>
            </div>
          ))}
        </div>
        <div className="tiny muted">{prox.siguiente ? `${prox.falta} para ${prox.siguiente}.` : prox.falta + "."}</div>
        <div className="divider" />
        <div className="small" style={{ marginBottom: 4 }}>Últimos puntos (se suman solos):</div>
        {movs.slice(0, 4).map((m, i) => (
          <div key={i} className="row between tiny" style={{ padding: "3px 0" }}>
            <span>{m.detalle} <span className="muted">· {m.canal}, por {m.identificado}</span></span>
            <b className="ok-text">+{m.puntos}</b>
          </div>
        ))}
      </Tile>

      <Tile titulo="Cuota">
        <div className="row between">
          <div>
            <b className={s.cuota === "Al día" ? "ok-text" : "warn-text"}>{s.cuota}</b>
            <div className="tiny muted">{s.cuota === "Al día" ? `Próximo débito automático: 10/12 · ${money(36000)} (precio de ejemplo)` : `${money(cuotaAdeudada(s))} · precio de ejemplo`}</div>
          </div>
          {s.cuota !== "Al día" && <button type="button" className="btn green sm" onClick={() => st.pagarCuota(s.n)}>Pagar</button>}
        </div>
      </Tile>

      <Tile titulo="Notificaciones">
        {notis.map((nn) => (
          <div key={nn.id} className={css.noti}>
            <span className={css.notiDot} style={{ background: `var(--${nn.tono})` }} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="row between"><b className="small">{nn.titulo}</b><span className="tiny muted">{nn.cuando}</span></div>
              <div className="tiny muted">{nn.texto}</div>
            </div>
          </div>
        ))}
      </Tile>

      <Tile titulo="Mis datos">
        {[
          ["Socio N°", String(s.n)],
          ["REPROCANN", `hasta ${fechaCorta(s.vence)}`],
          ["Cupo mensual", `${s.cupo} g`],
          ["Cuidador", s.cuidador ?? "No tengo"],
          ["Padrino", padrino ? padrino.nombre : "Sin padrino"],
        ].map(([k, v]) => <div className="sensor" key={k}><span className="small muted">{k}</span><span className="small">{v}</span></div>)}
        <div className="row" style={{ marginTop: 10 }}>
          <button type="button" className="btn ghost sm" onClick={() => st.toast("Link de padrinazgo copiado: compartilo con quien quieras avalar")}>Apadrinar a alguien</button>
          {mem ? (
            <span className="pill warn">Membresía en pausa hasta {fechaCorta(mem.hasta ?? HOY)}</span>
          ) : (
            <button type="button" className="btn ghost sm" onClick={() => { const hasta = sumarDias(HOY, 30); setClub((x) => ({ ...x, membresia: { ...x.membresia, [s.n]: { tipo: "pausa", desde: HOY, hasta, motivo: "Pedido desde la app", constancia: `HC-P-${firma(`${s.n}${HOY}`).slice(0, 6)}` } } })); st.addAudit("Pausa de membresía", `${s.nombre} (#${s.n}) pausó desde la app hasta ${fechaCorta(hasta)}`); st.toast(`Membresía en pausa hasta el ${fechaCorta(hasta)}. Te mandamos la constancia.`); }}>Pausar 1 mes</button>
          )}
        </div>
      </Tile>

      <Instalar />
      <p className="tiny muted" style={{ textAlign: "center" }}>Holistic Club · versión de demostración</p>
    </>
  );
}
