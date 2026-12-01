"use client";

// Comparador 3D de cultivo Holistic contra fertilizante genérico.
// Portado de "Comparador-3D-Holistic.html" y pasado al sistema de la marca:
// mismas plantas procedurales (hojas de 7 foliolos, flores con tricomas, raíces
// con Trichoderma), vistas de cámara, línea de tiempo con play y velocidades,
// y valores de ejemplo editables. La escena es React Three Fiber
// (ComparadorEscena); el día avanza en un reloj compartido y la interfaz que
// cambia en cada cuadro (día, barras) se escribe por refs, sin re-renderizar 60
// veces por segundo. Sin WebGL, la interfaz (tiempo, barras, plan) sigue andando.

import { useReducedMotion } from "motion/react";
import { Component, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { Bandera } from "@/components/carrera";
import { ComparadorEscena, type Reloj, type Valores, type Vista } from "./ComparadorEscena";
import type { Parte } from "./partes";
import { useEnPantalla, useWebGL } from "./webgl";
import s from "./comparadorHolistic.module.css";

const DEF: Valores = { dG: 60, dH: 30, hG: 90, hH: 150, yG: 300, yH: 520, tG: 100, tH: 180, rG: 100, rH: 210 };
const CAMPOS: [keyof Valores, string][] = [
  ["dG", "Días a cosecha, genérico"], ["dH", "Días a cosecha, Holistic"],
  ["hG", "Altura final genérico (cm)"], ["hH", "Altura final Holistic (cm)"],
  ["yG", "Rinde genérico (g por planta)"], ["yH", "Rinde Holistic (g por planta)"],
  ["tG", "Tricomas genérico (índice)"], ["tH", "Tricomas Holistic (índice)"],
  ["rG", "Masa de raíz genérico (índice)"], ["rH", "Masa de raíz Holistic (índice)"],
];
// El plan Holistic con el color de cada PART (las variables cambian en la pantalla oscura).
const PLAN: { n: string; d: string; c: string; parte: Parte; a: number; b: number }[] = [
  { n: "Race 1", d: "Enraizado y vegetativo", c: "var(--verde)", parte: 1, a: 0, b: 0.45 },
  { n: "Race 2", d: "Pre floración", c: "var(--celeste)", parte: 2, a: 0.45, b: 0.6 },
  { n: "Race 3A + 3B", d: "Engorde de flor", c: "var(--violeta)", parte: 3, a: 0.6, b: 0.85 },
  { n: "Race 4", d: "Maduración", c: "var(--rosa)", parte: 4, a: 0.85, b: 0.97 },
  { n: "Day 0", d: "Finalizador", c: "var(--fg)", parte: 4, a: 0.97, b: 1.01 },
];
const VISTAS: [Vista, string][] = [["general", "Vista general"], ["flores", "Flores y tricomas"], ["raices", "Raíces y Trichoderma"]];
const VELOCIDADES: [number, string][] = [[0.5, "Lento"], [1, "Normal"], [2, "Rápido"]];
const DIA_INICIAL = 22; // arranca a mitad de camino para que se vea la diferencia apenas se abre

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => x * x * (3 - 2 * x);
const pct = (a: number, b: number) => Math.round((b / a - 1) * 100);
const signo = (n: number) => (n >= 0 ? "+" : "") + n;

const FILAS: { n: string; u: string; g: (p: number, V: Valores) => number; h: (p: number, V: Valores) => number; max: (V: Valores) => number }[] = [
  { n: "Altura", u: "cm", g: (p, V) => V.hG * (0.12 + 0.88 * ease(clamp(p / 0.75))), h: (p, V) => V.hH * (0.12 + 0.88 * ease(clamp(p / 0.75))), max: (V) => V.hH },
  { n: "Flores (rinde estimado)", u: "g", g: (p, V) => V.yG * ease(clamp((p - 0.45) / 0.55)), h: (p, V) => V.yH * ease(clamp((p - 0.45) / 0.55)), max: (V) => V.yH },
  { n: "Tricomas (potencia)", u: "índice", g: (p, V) => V.tG * clamp((p - 0.55) / 0.45), h: (p, V) => V.tH * clamp((p - 0.55) / 0.45), max: (V) => V.tH },
  { n: "Raíces", u: "índice", g: (p, V) => V.rG * ease(clamp(p / 0.55)), h: (p, V) => V.rH * ease(clamp(p / 0.55)), max: (V) => V.rH },
];

const etapa = (p: number) => (p >= 1 ? "Cosecha" : p > 0.9 ? "Maduración" : p > 0.45 ? "Floración" : p > 0.08 ? "Vegetativo" : "Plántula");

function calcularFase(dia: number, V: Valores) {
  const pG = clamp(dia / V.dG);
  const pH = clamp(dia / V.dH);
  const i = PLAN.findIndex((p) => pH >= p.a && pH < p.b);
  return { eG: etapa(pG), eH: etapa(pH), okG: pG >= 1, okH: pH >= 1, cur: i < 0 ? PLAN.length - 1 : i };
}

/* ---------- Valores editables: guardados en el navegador (se leen fuera del render) ---------- */
const CLAVE = "holi-cmp";
let guardado: string | null = null;
const oyentes = new Set<() => void>();
function leerGuardado(): string {
  if (guardado !== null) return guardado;
  try {
    guardado = localStorage.getItem(CLAVE) ?? "";
  } catch {
    guardado = ""; // sin almacenamiento: quedan en memoria
  }
  return guardado;
}
function guardar(v: Valores | null) {
  guardado = v ? JSON.stringify(v) : "";
  try {
    if (v) localStorage.setItem(CLAVE, guardado);
    else localStorage.removeItem(CLAVE);
  } catch { /* sin almacenamiento */ }
  oyentes.forEach((f) => f());
}
function suscribir(cb: () => void) {
  oyentes.add(cb);
  return () => {
    oyentes.delete(cb);
  };
}
function useValores(): Valores {
  const crudo = useSyncExternalStore(suscribir, leerGuardado, () => "");
  return useMemo(() => {
    const V = { ...DEF };
    try {
      const x = JSON.parse(crudo || "{}") as Partial<Valores>;
      for (const [k] of CAMPOS) {
        const v = x[k];
        if (typeof v === "number" && v > 0) V[k] = v;
      }
    } catch { /* valores rotos: los de ejemplo */ }
    return V;
  }, [crudo]);
}

/** Si el 3D falla al arrancar (contexto WebGL perdido, driver), queda la interfaz con un aviso. */
class Atajo extends Component<{ children: ReactNode; aviso: ReactNode }, { fallo: boolean }> {
  state = { fallo: false };
  static getDerivedStateFromError() {
    return { fallo: true };
  }
  render() {
    return this.state.fallo ? this.props.aviso : this.props.children;
  }
}

export default function ComparadorHolistic({ modo = "embebido", irADia }: { modo?: "pagina" | "embebido"; irADia?: number }) {
  const V = useValores();
  const webgl = useWebGL();
  const quieto = useReducedMotion() ?? false;
  const raiz = useRef<HTMLDivElement>(null);
  const escenario = useRef<HTMLDivElement>(null);
  const enPantalla = useEnPantalla(raiz);
  const reloj = useRef<Reloj>({ dia: DIA_INICIAL, play: false, vel: 1 });
  const [play, setPlay] = useState(false);
  const [vel, setVel] = useState(1);
  const [vista, setVista] = useState<Vista>("general");
  const [version, setVersion] = useState(0);
  const [fase, setFase] = useState(() => calcularFase(DIA_INICIAL, V));

  const slider = useRef<HTMLInputElement>(null);
  const diaN = useRef<HTMLSpanElement>(null);
  const textos = useRef<(HTMLElement | null)[]>([]);
  const barrasG = useRef<(HTMLElement | null)[]>([]);
  const barrasH = useRef<(HTMLElement | null)[]>([]);

  const max = Math.max(V.dG, V.dH);

  // Reloj: el día avanza en cada cuadro (si está en play) y se pinta lo que cambia seguido.
  // Lo que cambia de a ratos (etapa, PART, "lista para cosechar") pasa por el estado de React.
  useEffect(() => {
    if (!enPantalla) return;
    const r = reloj.current;
    const tope = Math.max(V.dG, V.dH);
    let previo = performance.now();
    let ultima = "";
    let raf = 0;
    const paso = () => {
      const ahora = performance.now();
      const dt = Math.min((ahora - previo) / 1000, 0.1);
      previo = ahora;
      if (r.dia > tope) r.dia = tope;
      // En play el reloj mueve la línea de tiempo; en pausa la mueve la persona.
      if (r.play) {
        r.dia += dt * 4 * r.vel;
        if (r.dia >= tope) {
          r.dia = tope;
          r.play = false;
          setPlay(false);
        }
        if (slider.current) slider.current.value = String(r.dia);
      }
      const pG = clamp(r.dia / V.dG);
      const pH = clamp(r.dia / V.dH);
      if (diaN.current) diaN.current.textContent = `Día ${Math.floor(r.dia)}`;
      FILAS.forEach((f, i) => {
        const g = f.g(pG, V);
        const h = f.h(pH, V);
        const mx = Math.max(f.max(V), 1);
        const bg = barrasG.current[i];
        const bh = barrasH.current[i];
        const tx = textos.current[i];
        if (bg) bg.style.width = `${(g / mx) * 100}%`;
        if (bh) bh.style.width = `${(h / mx) * 100}%`;
        if (tx) tx.textContent = `${Math.round(g)} vs ${Math.round(h)} ${f.u}`;
      });
      const fz = calcularFase(r.dia, V);
      const clave = `${fz.eG}|${fz.eH}|${fz.okG}|${fz.okH}|${fz.cur}`;
      if (clave !== ultima) {
        ultima = clave;
        setFase(fz);
      }
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [V, enPantalla]);

  // Saltar a un día desde afuera ("Ver la semana N en 3D" del ensayo). La primera vez no salta.
  const irPrevio = useRef(irADia);
  useEffect(() => {
    if (irADia === undefined || irADia === irPrevio.current) return;
    irPrevio.current = irADia;
    const r = reloj.current;
    r.dia = Math.max(0, irADia);
    if (slider.current) slider.current.value = String(r.dia);
    if (r.play) {
      r.play = false;
      requestAnimationFrame(() => setPlay(false));
    }
  }, [irADia]);

  const alternar = () => {
    const r = reloj.current;
    if (!r.play && r.dia >= max) {
      r.dia = 0;
      if (slider.current) slider.current.value = "0";
    }
    r.play = !r.play;
    setPlay(r.play);
  };
  const cambiarVel = (v: number) => {
    reloj.current.vel = v;
    setVel(v);
  };
  const pantallaCompleta = () => {
    const el = escenario.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else el.requestFullscreen().catch(() => {});
    } catch { /* sin pantalla completa */ }
  };
  const volver = () => {
    guardar(null);
    setVersion((n) => n + 1);
  };

  const Titulo = modo === "pagina" ? "h1" : "h2";
  const actual = PLAN[fase.cur];
  const marcas: [number, string, boolean][] = [[V.dH, `Holistic: día ${V.dH}`, true], [V.dG, `Genérico: día ${V.dG}`, false]];
  const aviso = <div className={s.sinWebgl}>Este navegador no puede mostrar 3D. Probá con Chrome actualizado.</div>;

  return (
    <div ref={raiz} className={`${s.cmp} ${modo === "pagina" ? s.pagina : ""} oscuro`} style={{ "--parte": actual.c } as CSSProperties}>
      <header className={s.cabecera}>
        <div className={s.cabeceraTexto}>
          <span className="rotulo">Comparador 3D · simulación con datos de ejemplo</span>
          <Titulo className={s.titulo}>La misma planta, en la mitad del tiempo</Titulo>
          <p className={s.sub}>Misma genética, misma luz y mismo riego. A la izquierda, un fertilizante genérico. A la derecha, el plan Holistic. Dale play y mirá crecer las dos.</p>
        </div>
        <div className={s.kpis}>
          <div className={s.kpi}><span className="rotulo">Días a cosecha</span><b className="numero">{V.dH} vs {V.dG}</b></div>
          <div className={s.kpi}><span className="rotulo">Rinde por planta</span><b className="numero">{signo(pct(V.yG, V.yH))}%</b></div>
          <div className={s.kpi}><span className="rotulo">Tricomas</span><b className="numero">{signo(pct(V.tG, V.tH))}%</b></div>
        </div>
      </header>

      <div ref={escenario} className={s.stage}>
        <div className={s.lienzo} role="img" aria-label="Simulación 3D de dos plantas creciendo: genérico a la izquierda, Holistic a la derecha, con sus macetas y bidones">
          {webgl ? (
            <Atajo aviso={aviso}>
              <ComparadorEscena V={V} reloj={reloj} vista={vista} quieto={quieto} activo={enPantalla} parte={actual.parte} />
            </Atajo>
          ) : aviso}
        </div>
        <div className={`${s.tag} ${s.tagL} ${fase.okG ? s.ok : ""}`}>
          <h3>Genérico</h3>
          <div className={s.st}>Etapa: <b>{fase.eG}</b></div>
          <div className={s.done}><Bandera tipo="cuadros" size={15} />Lista para cosechar</div>
        </div>
        <div className={`${s.tag} ${s.tagR} ${fase.okH ? s.ok : ""}`}>
          <h3>Holistic</h3>
          <div className={s.st}>Etapa: <b>{fase.eH}</b></div>
          <span className={s.chip}>{actual.n}</span>
          <div className={s.done}><Bandera tipo="cuadros" size={15} />Lista para cosechar</div>
        </div>
        <div className={s.hint}>Arrastrá para girar, rueda para acercar</div>
        <div className={s.vistas} role="group" aria-label="Vistas">
          {VISTAS.map(([v, txt]) => (
            <button key={v} type="button" className={`${s.vista} ${vista === v ? s.on : ""}`} aria-pressed={vista === v} onClick={() => setVista(v)}>{txt}</button>
          ))}
          <button type="button" className={s.vista} onClick={pantallaCompleta}>Pantalla completa</button>
        </div>
      </div>

      <div className={s.tiempo}>
        <button type="button" className={`btn green ${s.play}`} onClick={alternar} aria-pressed={play}>{play ? "Pausa" : "Play"}</button>
        <div className={s.track}>
          {marcas.map(([d, txt, holistic]) => (
            <div key={txt} className={`${s.mark} ${holistic ? s.markH : ""} ${d / max > 0.75 ? s.markFin : ""}`} style={{ left: `calc(${(d / max) * 100}% + ${(0.5 - d / max) * 16}px)` }}>
              <Bandera tipo="cuadros" size={13} />{txt}
            </div>
          ))}
          <input
            ref={slider}
            type="range"
            min={0}
            max={max}
            step={0.1}
            defaultValue={DIA_INICIAL}
            aria-label="Día de cultivo"
            onChange={(e) => {
              reloj.current.dia = +e.currentTarget.value;
            }}
          />
          {/* Debajo de la línea de tiempo, las PART del plan Holistic con su color */}
          <div className={s.tramos} aria-hidden="true">
            {PLAN.map((p) => (
              <i key={p.n} style={{ left: `${((p.a * V.dH) / max) * 100}%`, width: `${(((Math.min(1, p.b) - p.a) * V.dH) / max) * 100}%`, background: p.c }} />
            ))}
          </div>
        </div>
        <div className={s.dia}><span ref={diaN} className="numero">Día {DIA_INICIAL}</span><small>de cultivo</small></div>
      </div>
      <div className={s.velocidad} role="group" aria-label="Velocidad">
        <span className="rotulo">Velocidad</span>
        {VELOCIDADES.map(([v, txt]) => (
          <button key={v} type="button" className={`chip ${vel === v ? "on" : ""}`} aria-pressed={vel === v} onClick={() => cambiarVel(v)}>{txt}</button>
        ))}
      </div>

      <div className={s.grilla}>
        <section className={s.tarjeta}>
          <h3>Cómo van las dos plantas hoy</h3>
          <div className={s.leyenda}><span style={{ "--c": "var(--gen)" } as CSSProperties}>Genérico</span><span style={{ "--c": "var(--parte)" } as CSSProperties}>Holistic</span></div>
          {FILAS.map((f, i) => (
            <div key={f.n} className={s.fila}>
              <div className={s.lb}>
                <span>{f.n}</span>
                <b ref={(el) => { textos.current[i] = el; }} />
              </div>
              <div className={`${s.bar} ${s.barG}`}><i ref={(el) => { barrasG.current[i] = el; }} /></div>
              <div className={`${s.bar} ${s.barH}`}><i ref={(el) => { barrasH.current[i] = el; }} /></div>
            </div>
          ))}
        </section>
        <section className={s.tarjeta}>
          <h3>Plan de nutrición Holistic</h3>
          <ul className={s.plan}>
            {PLAN.map((p, i) => (
              <li key={p.n} className={i === fase.cur ? s.now : ""}>
                <span className={s.dot} style={{ background: p.c }} />
                <span>{p.n} <span style={{ fontWeight: 400 }}>· {p.d}</span></span>
                <small>día {Math.round(p.a * V.dH)}{i < 4 ? `–${Math.round(Math.min(1, p.b) * V.dH)}` : ""}</small>
              </li>
            ))}
          </ul>
          <ul className={s.porque}>
            <li>Más raíz desde el día uno: la Trichoderma coloniza el sustrato y protege contra hongos.</li>
            <li>Floración más corta y pareja, con colas más densas.</li>
            <li>Más tricomas por flor, que es donde está la potencia.</li>
          </ul>
        </section>
      </div>

      <details className={s.tarjeta}>
        <summary>Editar los valores de ejemplo</summary>
        <div key={version} className={s.form}>
          {CAMPOS.map(([k, l]) => (
            <label key={k}>
              {l}
              <input
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                defaultValue={V[k]}
                onChange={(e) => {
                  const v = +e.currentTarget.value;
                  if (v > 0) guardar({ ...V, [k]: v });
                }}
              />
            </label>
          ))}
          <label>
            &nbsp;
            <button type="button" className="btn ghost sm" onClick={volver}>Volver a los valores de ejemplo</button>
          </label>
        </div>
        <p className={s.nota}>Al cargar los resultados reales de los ensayos de Holistic, la simulación y los números se ajustan solos.</p>
      </details>
      <p className={s.nota}>Simulación ilustrativa. Todos los números son de ejemplo (60 días contra 30) y no son resultados medidos. Publicar solo con datos de ensayos reales.</p>
    </div>
  );
}
