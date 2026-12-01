"use client";

// Réplica del Controlador H: lo que se ve en la pantalla del equipo de la sala es
// lo mismo que se ve acá, con los mismos números, palabras y orden. La perilla se
// maneja con la rueda del mouse, arrastrando (también con el dedo) o con las
// flechas del teclado; Enter o un toque en la perilla confirma.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Spark } from "@/components/ui";
import { enRango, vpd, type Sala } from "@/lib/data";
import { DURACION_RIEGO, LIMITES, chipEtapa, fotoperiodo, objetivo, proximoRiego, textoVpd, zonasIniciales, type ZonaRiego } from "@/lib/data/controlador";
import { fmt } from "@/lib/format";
import { salaEnAlerta, useStore } from "@/lib/store";
import { useHora } from "@/lib/useHora";
import s from "./controlador.module.css";

type Vista = "inicio" | "t" | "h" | "riego";
type Estado = "ok" | "warn" | "crit" | "off";
interface Aviso { titulo: string; sub: string; icono: "ok" | "gota" }

const coma = (v: number, d = 1) => fmt(v, d);

/** Acabado del cuerpo: grafito brillante (por defecto) o plata (aluminio cepillado). */
export type Acabado = "plata" | "grafito";

export function ControladorH({ sala, ayuda = true, acabado = "grafito", onZonas }: { sala: Sala; ayuda?: boolean; acabado?: Acabado; /** Avisa el estado de las zonas (válvulas de la estación) */ onZonas?: (z: ZonaRiego[]) => void }) {
  const { historial, setObjetivo, setDevice } = useStore();
  const hora = useHora();
  const [vista, setVista] = useState<Vista>("inicio");
  const [valor, setValor] = useState(0);
  const [giro, setGiro] = useState(0);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [zonas, setZonas] = useState<ZonaRiego[]>(() => zonasIniciales(sala));
  const estado: Estado = salaEnAlerta(sala) ? "warn" : "ok";
  const editando = vista === "t" || vista === "h";

  // ---------- Riego: cuenta regresiva de cada zona ----------
  const zonasRef = useRef(zonas);
  const horaRef = useRef(hora);
  useEffect(() => {
    zonasRef.current = zonas;
    horaRef.current = hora;
  }, [zonas, hora]);
  useEffect(() => {
    onZonas?.(zonas);
  }, [zonas, onZonas]);
  const hayRiego = zonas.some((z) => z.resta > 0);
  useEffect(() => {
    if (!hayRiego) return;
    const id = setInterval(() => {
      const antes = zonasRef.current;
      const despues = antes.map((z) => (z.resta > 0 ? { ...z, resta: z.resta - 1, sustrato: Math.min(70, z.sustrato + 0.06) } : z));
      setZonas(despues);
      const listas = antes.filter((z) => z.resta === 1).map((z) => z.n);
      if (listas.length) {
        setAviso({ titulo: "Riego listo", sub: `${horaRef.current} · ${listas.length > 1 ? "zonas" : "zona"} ${listas.join(" y ")}`, icono: "gota" });
        if (!despues.some((z) => z.resta > 0)) setDevice(sala.id, "riego", false, "Terminó el riego programado");
      }
    }, 1000);
    return () => clearInterval(id);
  }, [hayRiego, sala.id, setDevice]);

  // El aviso se va solo, como en el equipo
  useEffect(() => {
    if (!aviso) return;
    const id = setTimeout(() => setAviso(null), 3800);
    return () => clearTimeout(id);
  }, [aviso]);

  const alternarZona = (n: number) => {
    const despues = zonas.map((z) => (z.n === n ? { ...z, resta: z.resta > 0 ? 0 : DURACION_RIEGO } : z));
    setZonas(despues);
    setDevice(sala.id, "riego", despues.some((z) => z.resta > 0));
  };

  // ---------- Perilla ----------
  const abrirObjetivo = (campo: "t" | "h") => {
    setValor(objetivo(sala.obj[campo], campo));
    setVista(campo);
  };
  const girar = (pasos: number) => {
    setGiro((g) => g + pasos * 18);
    if (editando) {
      const l = LIMITES[vista];
      setValor((v) => Math.min(l.max, Math.max(l.min, +(v + pasos * l.paso).toFixed(1))));
    } else if (zonas.length) {
      setVista(pasos > 0 ? "riego" : "inicio");
    }
  };
  const guardar = () => {
    if (!editando) return;
    const campo = vista;
    setObjetivo(sala.id, campo, valor);
    setVista("inicio");
    setAviso({ titulo: "Objetivo guardado", sub: `${campo === "t" ? `${coma(valor)}°` : `${valor} %`} · ${hora}`, icono: "ok" });
  };
  const pulsar = () => {
    if (editando) guardar();
    else if (vista === "riego") setVista("inicio");
    else abrirObjetivo("t");
  };

  // La rueda del mouse no tiene que mover la página mientras se gira la perilla
  const perilla = useRef<HTMLButtonElement>(null);
  const girarRef = useRef(girar);
  useEffect(() => {
    girarRef.current = girar;
  });
  useEffect(() => {
    const el = perilla.current;
    if (!el) return;
    let acumulado = 0;
    const rueda = (e: WheelEvent) => {
      e.preventDefault();
      acumulado += e.deltaY;
      if (Math.abs(acumulado) >= 40) {
        girarRef.current(acumulado < 0 ? 1 : -1);
        acumulado = 0;
      }
    };
    el.addEventListener("wheel", rueda, { passive: false });
    return () => el.removeEventListener("wheel", rueda);
  }, []);

  // Arrastre circular: cada 20° es un paso; un toque sin girar es "confirmar"
  const arrastre = useRef<{ cx: number; cy: number; ang: number; resto: number; total: number } | null>(null);
  const angulo = (x: number, y: number, cx: number, cy: number) => (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
  const alApretar = (e: PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    e.currentTarget.setPointerCapture(e.pointerId);
    arrastre.current = { cx, cy, ang: angulo(e.clientX, e.clientY, cx, cy), resto: 0, total: 0 };
  };
  const alMover = (e: PointerEvent<HTMLButtonElement>) => {
    const a = arrastre.current;
    if (!a) return;
    const ang = angulo(e.clientX, e.clientY, a.cx, a.cy);
    let d = ang - a.ang;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    a.ang = ang;
    a.resto += d;
    a.total += Math.abs(d);
    while (Math.abs(a.resto) >= 20) {
      girar(a.resto > 0 ? 1 : -1);
      a.resto -= Math.sign(a.resto) * 20;
    }
  };
  const alSoltar = () => {
    const a = arrastre.current;
    arrastre.current = null;
    if (a && a.total < 8) pulsar();
  };
  const tecla = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowUp" || e.key === "ArrowRight") { e.preventDefault(); girar(1); }
    else if (e.key === "ArrowDown" || e.key === "ArrowLeft") { e.preventDefault(); girar(-1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pulsar(); }
    else if (e.key === "Escape") setVista("inicio");
  };

  const l = editando ? LIMITES[vista] : null;
  const nombreSala = sala.nombre.split(" · ")[0];

  return (
    <div className={s.equipo} data-acabado={acabado}>
      <div className={s.cuerpo}>
        <div className={s.vidrio}>
          <div className={s.pantalla} aria-live="polite">
            {vista === "inicio" && <PantallaInicio sala={sala} hora={hora} historial={historial[sala.id]?.t ?? []} zonas={zonas} onObjetivo={abrirObjetivo} onRiego={() => zonas.length && setVista("riego")} />}
            {editando && <PantallaObjetivo campo={vista} valor={valor} actual={vista === "t" ? sala.t : sala.h} onCambiar={girar} onGuardar={guardar} onCancelar={() => setVista("inicio")} />}
            {vista === "riego" && <PantallaRiego zonas={zonas} onZona={alternarZona} onVolver={() => setVista("inicio")} />}
            {aviso && <AvisoH {...aviso} />}
          </div>
        </div>
        <div className={s.zonaPerilla}>
          <button
            ref={perilla}
            type="button"
            className={s.perilla}
            data-estado={editando ? "ajuste" : estado}
            role={editando ? "slider" : undefined}
            aria-label={editando ? `${l?.nombre} de ${nombreSala}` : `Perilla del Controlador H de ${nombreSala}. Girala para ver el riego, apretala para cambiar el objetivo de temperatura`}
            aria-valuemin={l?.min}
            aria-valuemax={l?.max}
            aria-valuenow={editando ? valor : undefined}
            aria-valuetext={editando ? `${coma(valor)}${l?.unidad}` : undefined}
            onPointerDown={alApretar}
            onPointerMove={alMover}
            onPointerUp={alSoltar}
            onPointerCancel={() => (arrastre.current = null)}
            onKeyDown={tecla}
          >
            <span className={s.tapa} style={{ transform: `rotate(${giro}deg)` }} />
          </button>
        </div>
        <span className={s.logoCuerpo} aria-hidden="true">H</span>
      </div>
      <div className={s.conectores} aria-hidden="true"><span /><span /><span /><span /><span /></div>
      {ayuda && <p className={s.ayuda}>Tocá un dato y cambialo con la perilla (rueda del mouse, arrastre o flechas). Girala para ver el riego.</p>}
    </div>
  );
}

function PantallaInicio({ sala, hora, historial, zonas, onObjetivo, onRiego }: {
  sala: Sala; hora: string; historial: number[]; zonas: ZonaRiego[];
  onObjetivo: (c: "t" | "h") => void; onRiego: () => void;
}) {
  const v = vpd(sala.t, sala.h);
  const vOk = enRango(v, sala.obj.vpd);
  const hOk = enRango(sala.h, sala.obj.h);
  const tOk = enRango(sala.t, [sala.obj.t[0] - 1, sala.obj.t[1] + 1]);
  const sustrato = zonas.length ? Math.round(zonas.reduce((a, z) => a + z.sustrato, 0) / zonas.length) : 0;
  const regando = zonas.filter((z) => z.resta > 0);
  return (
    <div className={s.pInicio}>
      <div className={s.barra}>
        <span className={s.logo}>H</span>
        <span className={s.chip}><span className={`${s.punto} ${salaEnAlerta(sala) ? s.warn : ""}`} />{chipEtapa(sala)}</span>
        <span className={s.hora}>{hora}</span>
      </div>
      <div className={s.medio}>
        <div>
          <button type="button" className={s.dato} onClick={() => onObjetivo("t")} aria-label={`Temperatura del aire ${coma(sala.t)} grados. Cambiar el objetivo`}>
            <span className={s.temp}>{coma(sala.t)}<sup>°</sup></span>
            <span className={s.rotulo}>Temperatura del aire</span>
            <span className={`${s.objetivo} ${tOk ? "" : s.warn}`}><span className={`${s.punto} ${tOk ? "" : s.warn}`} />Objetivo {coma(objetivo(sala.obj.t))}°</span>
          </button>
          <div className={s.grafico}><Spark values={historial} color="var(--h-menta)" height={40} relleno /></div>
          <span className={`${s.rotuloChico} ${s.ultimas}`}>Últimas lecturas</span>
        </div>
        <div className={s.derecha}>
          <button type="button" className={s.dato} onClick={() => onObjetivo("h")} aria-label={`Humedad relativa ${sala.h} por ciento. Cambiar el objetivo`}>
            <span className={`${s.valor} ${hOk ? "" : s.warn}`}>{sala.h}<small>%</small></span>
            <span className={s.rotulo}>Humedad relativa</span>
            <span className={`${s.objetivo} ${hOk ? "" : s.warn}`}><span className={`${s.punto} ${hOk ? "" : s.warn}`} />Objetivo {objetivo(sala.obj.h, "h")} %</span>
          </button>
          <div>
            <span className={`${s.valor} ${vOk ? "" : s.warn}`}>{coma(v, 2)}<small>kPa</small></span>
            <span className={s.rotulo}><span className={s.largo}>{textoVpd(sala)}</span><span className={s.corto}>{textoVpd(sala).replace(" para esta etapa", "")}</span></span>
          </div>
          <div>
            <span className={s.valor}>{sala.co2}<small>ppm</small></span>
            <span className={s.rotulo}>CO₂</span>
          </div>
        </div>
      </div>
      <div className={s.pie}>
        <div>
          <span className={s.rotuloChico}>Sustrato</span>
          <span className={s.pieValor}>{zonas.length ? `${sustrato} %` : "—"}</span>
          <span className={s.barraSus}><i style={{ width: `${sustrato}%` }} /></span>
        </div>
        <button type="button" onClick={onRiego} aria-label="Abrir el riego por zonas" disabled={!zonas.length}>
          <span className={s.rotuloChico}>{regando.length ? "Regando" : "Próximo riego"}</span>
          <span className={s.pieValor}>{regando.length ? `${regando.length > 1 ? "Zonas" : "Zona"} ${regando.map((z) => z.n).join(" y ")}` : proximoRiego(sala)}</span>
        </button>
        <div>
          <span className={s.rotuloChico}>Luz</span>
          <span className={s.pieValor}>{fotoperiodo(sala)}</span>
        </div>
      </div>
    </div>
  );
}

function PantallaObjetivo({ campo, valor, actual, onCambiar, onGuardar, onCancelar }: {
  campo: "t" | "h"; valor: number; actual: number; onCambiar: (p: number) => void; onGuardar: () => void; onCancelar: () => void;
}) {
  const l = LIMITES[campo];
  const f = (valor - l.min) / (l.max - l.min);
  // Arco de 270°: arranca abajo a la izquierda y termina abajo a la derecha
  const r = 42;
  const largo = 2 * Math.PI * r;
  const a = ((135 + 270 * f) * Math.PI) / 180;
  const unidad = campo === "t" ? "°" : " %";
  return (
    <div className={s.pObjetivo}>
      <span className={s.titulo}>{l.nombre}</span>
      <div className={s.arco}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="2.2" strokeLinecap="round" strokeDasharray={`${largo * 0.75} ${largo}`} transform="rotate(135 50 50)" />
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--h-menta)" strokeWidth="2.2" strokeLinecap="round" strokeDasharray={`${largo * 0.75 * f} ${largo}`} transform="rotate(135 50 50)" style={{ transition: "stroke-dasharray .18s" }} />
          <circle cx={50 + r * Math.cos(a)} cy={50 + r * Math.sin(a)} r="3.6" fill="var(--h-pantalla)" stroke="#f2f4f2" strokeWidth="1.6" style={{ transition: "cx .18s, cy .18s" }} />
        </svg>
        <div className={s.arcoCentro}>
          <span className={s.arcoValor}>{campo === "t" ? coma(valor) : valor}<small>{unidad}</small></span>
          <span className={s.arcoAhora}>Ahora {campo === "t" ? `${coma(actual)}°` : `${actual} %`}</span>
        </div>
        <div className={s.extremos}><span>{l.min}{unidad}</span><span>{l.max}{unidad}</span></div>
      </div>
      <div className={s.acciones}>
        <button type="button" className={s.boton} onClick={onCancelar}>Cancelar</button>
        <button type="button" className={`${s.boton} ${s.redondo}`} onClick={() => onCambiar(-1)} aria-label="Bajar">−</button>
        <button type="button" className={`${s.boton} ${s.redondo}`} onClick={() => onCambiar(1)} aria-label="Subir">+</button>
        <button type="button" className={`${s.boton} ${s.lleno}`} onClick={onGuardar}>Guardar</button>
      </div>
    </div>
  );
}

function PantallaRiego({ zonas, onZona, onVolver }: { zonas: ZonaRiego[]; onZona: (n: number) => void; onVolver: () => void }) {
  const activas = zonas.filter((z) => z.resta > 0).length;
  const mmss = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
  return (
    <div className={s.pRiego}>
      <div className={s.riegoTop}>
        <button type="button" className={s.riegoTitulo} onClick={onVolver} aria-label="Volver al inicio del controlador"><span>‹</span>Riego</button>
        <span className={s.bomba}><span className={s.punto} style={activas ? undefined : { background: "#4a5560" }} />{activas ? `Bomba encendida · ${activas} ${activas > 1 ? "zonas" : "zona"}` : "Bomba apagada"}</span>
      </div>
      {zonas.map((z) => (
        <div key={z.n} className={s.zona}>
          <span><b>Zona {z.n}</b><small>Sustrato {Math.round(z.sustrato)} %</small></span>
          <span>
            <span className={`${s.estadoZona} ${z.resta ? s.on : ""}`}>{z.resta ? `Regando · ${mmss(z.resta)}` : "Apagada"}</span>
            <span className={s.cuenta}><i style={{ width: `${(z.resta / DURACION_RIEGO) * 100}%` }} /></span>
          </span>
          <button type="button" className={s.interruptor} aria-pressed={z.resta > 0} aria-label={`Riego de la zona ${z.n}`} onClick={() => onZona(z.n)} />
        </div>
      ))}
    </div>
  );
}

export function AvisoH({ titulo, sub, icono }: Aviso) {
  return (
    <div className={s.aviso} role="status">
      <span className={s.avisoIco} aria-hidden="true">
        {icono === "gota" ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><path d="M12 3.5c3.2 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2.3-6 5.5-10z" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        )}
      </span>
      <span><b>{titulo}</b><small>{sub}</small></span>
    </div>
  );
}

/** La H en el anillo: arranque del equipo y vinculación. */
export function ArranqueH({ texto }: { texto?: ReactNode }) {
  return (
    <div className={s.arranque}>
      <span className={s.anilloH}><span>H</span></span>
      {texto && <span className={s.arranqueTxt}>{texto}</span>}
    </div>
  );
}

/** Pantalla suelta (sin cuerpo), para usar ArranqueH dentro de un modal. */
export function PantallaSuelta({ children, ancho = 360 }: { children: ReactNode; ancho?: number }) {
  return (
    <div style={{ width: "100%", maxWidth: ancho, margin: "0 auto", containerType: "inline-size" } as CSSProperties}>
      <div className={s.pantalla}>{children}</div>
    </div>
  );
}

/** El anillo de la perilla como indicador de estado: mismo color que en el equipo. */
export function EstadoH({ estado, size = 40, children = "H", titulo }: { estado: Estado; size?: number; children?: ReactNode; titulo?: string }) {
  return (
    <span className={s.estadoH} data-estado={estado} style={{ width: size, fontSize: size * 0.36 }} title={titulo} role={titulo ? "img" : undefined} aria-label={titulo}>
      {children}
    </span>
  );
}

export const estadoDeSala = (sala: Sala): Estado => (salaEnAlerta(sala) ? "warn" : "ok");
