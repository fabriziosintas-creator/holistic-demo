"use client";

import { useEffect, useRef, useState } from "react";
import { FlotaH } from "@/components/controlador/Flota";
import { BlockHead, Gauge, IdeaCard, css } from "@/components/cultivo/piezas";
import { Bar, BarsH, Kpi, PageHead, Pill, Toggle } from "@/components/ui";
import { DISPOSITIVOS, EQUIPO, PROD, enRango, planNutricion, vpd, type Dispositivo, type Sala } from "@/lib/data";
import { INTEGRACIONES, MANTENIMIENTO, TARIFA_KWH, TARIFA_NOCHE, consumoSala, dosisTexto, lineaDePlan, objetivoFlora, semanaPlanSala } from "@/lib/data/cultivo";
import { fmt, money, seeded } from "@/lib/format";
import { useStore } from "@/lib/store";

const corto = (s: Sala) => s.nombre.split(" · ")[0];
const NOMBRE_DEV = Object.fromEntries(DISPOSITIVOS.map((d) => [d.id, d.nombre])) as Record<Dispositivo, string>;

export default function AutomatizacionPage() {
  const { salas, eventos } = useStore();
  const costoDia = salas.reduce((a, s) => a + consumoSala(s).reduce((b, c) => b + c.costo, 0), 0);
  const alertas = eventos.filter((e) => e.nivel === "warn" || e.nivel === "crit").length;
  return (
    <>
      <PageHead
        fase="Cultivo · automatización"
        titulo="Las salas se cuidan solas"
        lead="Cada sala tiene un Controlador H que sabe en qué semana está y ajusta clima, riego y luz al objetivo de esa etapa. Si algo se sale de rango, actúa y avisa. Vos solo mirás."
      />
      <div className="grid g4">
        <Kpi lab="Reglas activas" val={REGLAS.length} sub="Clima, riego, luz y cortes" tone="ok" />
        <Kpi lab="Eventos registrados hoy" val={eventos.length} sub="Se actualiza en vivo" />
        <Kpi lab="Costo de energía hoy" val={money(costoDia)} sub={`Tarifa de ejemplo ${money(TARIFA_KWH)} por kWh`} />
        <Kpi lab="Alertas de salas" val={alertas} sub="Todas con respuesta automática" tone={alertas ? "warn" : "ok"} />
      </div>

      <div className="mt"><FlotaH /></div>
      <div className="mt"><PilotoClima /></div>

      <div className="grid g2 mt">
        <Reglas />
        <RegistroEventos />
      </div>
      <div className="grid g2 mt">
        <Fertirriego />
        <Alarmas />
      </div>
      <div className="grid g2 mt">
        <Escenas />
        <Apagon />
      </div>
      <div className="grid g2 mt">
        <Energia />
        <RiegoNecesidad />
      </div>
      <div className="grid g3 mt">
        <AmanecerAtardecer />
        <Mantenimiento />
        <Integracion />
      </div>
    </>
  );
}

/* ---------- Clima por etapa en piloto automático ---------- */

function accionPiloto(s: Sala): string {
  const v = vpd(s.t, s.h);
  if (s.h > s.obj.h[1]) return s.dev.deshum ? `Deshumidificador encendido: bajando de ${s.h}% a ${s.obj.h[1]}%` : "Encendiendo el deshumidificador";
  if (s.h < s.obj.h[0]) return s.dev.humidificador ? `Humidificador encendido: subiendo a ${s.obj.h[0]}%` : "Encendiendo el humidificador";
  if (s.t > s.obj.t[1]) return "Extractor al 100% para bajar la temperatura";
  if (s.t < s.obj.t[0]) return "Bajando el extractor para conservar calor";
  if (v > s.obj.vpd[1]) return "VPD alto: subiendo un poco la humedad";
  if (v < s.obj.vpd[0]) return "VPD bajo: más extracción para que la planta transpire";
  return "Todo en rango: manteniendo";
}

function PilotoClima() {
  const { salas, toast, addAudit } = useStore();
  const [piloto, setPiloto] = useState<Record<string, boolean>>({ s1: true, s2: true, s3: true, s4: true });
  const [semana, setSemana] = useState(6);
  const obj = objetivoFlora(semana);
  const curva = Array.from({ length: 9 }, (_, i) => objetivoFlora(i + 1));
  return (
    <div className="card">
      <BlockHead titulo="Clima por etapa en piloto automático" idea="Clima por etapa en piloto automático" />
      <p className="muted small" style={{ marginTop: -4 }}>Objetivo de la etapa contra el valor actual de cada sala. La franja verde es el objetivo, la marca es el valor de ahora.</p>
      <div className="grid g4">
        {salas.map((s) => {
          const v = vpd(s.t, s.h);
          const on = piloto[s.id];
          const ok = enRango(s.h, s.obj.h) && enRango(s.t, s.obj.t) && enRango(v, s.obj.vpd);
          return (
            <div key={s.id} className="card flat">
              <div className="row between">
                <b>{corto(s)}</b>
                <span className="row nowrap" style={{ gap: 6 }}>
                  <span className="tiny muted">Piloto</span>
                  <Toggle
                    on={on}
                    label={`Piloto automático de ${s.nombre}`}
                    onClick={() => {
                      setPiloto((p) => ({ ...p, [s.id]: !on }));
                      addAudit("Piloto automático", `${s.nombre}: piloto ${on ? "apagado (modo manual)" : "encendido"}`);
                      toast(on ? `${corto(s)} en modo manual: el sistema solo avisa` : `${corto(s)} vuelve al piloto automático`);
                    }}
                  />
                </span>
              </div>
              <div className="tiny muted" style={{ marginBottom: 6 }}>{s.detalleEtapa}</div>
              {([
                ["Temp.", `${fmt(s.t, 1)} °C`, s.t, s.obj.t, 14, 32, `${s.obj.t[0]} a ${s.obj.t[1]}`],
                ["Humedad", `${s.h}%`, s.h, s.obj.h, 30, 90, `${s.obj.h[0]} a ${s.obj.h[1]}`],
                ["VPD", `${fmt(v, 2)}`, v, s.obj.vpd, 0.3, 2, `${fmt(s.obj.vpd[0], 1)} a ${fmt(s.obj.vpd[1], 1)}`],
              ] as const).map(([lab, txt, val, r, mn, mx, objTxt]) => (
                <div key={lab} style={{ marginBottom: 6 }}>
                  <div className="row between tiny"><span className="muted">{lab} <span style={{ opacity: 0.7 }}>obj. {objTxt}</span></span><b className={`mono ${enRango(val, r as [number, number]) ? "" : "warn-text"}`}>{txt}</b></div>
                  <Gauge value={val} rango={r as [number, number]} min={mn} max={mx} />
                </div>
              ))}
              <div className={`tiny ${ok ? "ok-text" : "warn-text"}`} style={{ marginTop: 6 }}>{on ? accionPiloto(s) : "Modo manual: solo avisa por WhatsApp"}</div>
            </div>
          );
        })}
      </div>
      <div className="divider" />
      <div className="grid g2">
        <div>
          <label htmlFor="sem-flora">Sala 1 ajusta sola el objetivo semana a semana. Mové la semana de floración: <b className="mono">semana {semana}</b>{semana === 6 ? " (hoy)" : ""}</label>
          <input id="sem-flora" type="range" min={1} max={9} value={semana} onChange={(e) => setSemana(+e.target.value)} />
          <div className="row small" style={{ gap: 6, marginTop: 6 }}>
            <Pill tone="info">Temperatura {obj.t[0]} a {obj.t[1]} °C</Pill>
            <Pill tone="info">Humedad {obj.h[0]} a {obj.h[1]}%</Pill>
            <Pill tone="info">VPD {fmt(obj.vpd[0], 1)} a {fmt(obj.vpd[1], 1)} kPa</Pill>
          </div>
        </div>
        <div>
          <div className="tiny muted">Humedad máxima por semana de flora</div>
          <svg viewBox="0 0 270 70" width="100%" height="70" role="img" aria-label="Humedad objetivo por semana" preserveAspectRatio="none">
            {curva.map((c, i) => (
              <g key={i}>
                <rect x={i * 30 + 4} y={70 - (c.h[1] - 40) * 2.4} width="22" height={(c.h[1] - 40) * 2.4} rx="3" fill={i + 1 === semana ? "var(--celeste)" : "var(--line-2)"} />
                <text x={i * 30 + 15} y={70 - (c.h[1] - 40) * 2.4 - 3} fill="var(--muted)" fontSize="8" textAnchor="middle">{c.h[1]}</text>
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}

/* ---------- Reglas y registro ---------- */

const REGLAS = [
  { id: "hum", si: "la humedad pasa el objetivo de la etapa", entonces: "prende el deshumidificador y avisa por WhatsApp al responsable" },
  { id: "temp", si: "la temperatura pasa el objetivo", entonces: "extractor al 100%" },
  { id: "riego", si: "el sustrato baja de 35%", entonces: "riega 2 L por maceta con la dosis Holistic de la semana" },
  { id: "co2", si: "el CO2 baja de 600 ppm con las luces prendidas", entonces: "inyecta CO2 hasta 900 ppm" },
  { id: "luz", si: "se corta la luz", entonces: "avisa al instante y reenciende de a uno" },
  { id: "foto", si: "la sala pasa a floración", entonces: "cambia solo el fotoperíodo a 12/12" },
];

function Reglas() {
  const { eventos, toast, addAudit } = useStore();
  const [activas, setActivas] = useState<Record<string, boolean>>(Object.fromEntries(REGLAS.map((r) => [r.id, true])));
  const veces = (id: string) => eventos.filter((e) => (id === "hum" ? /humedad/i.test(e.mensaje) : id === "temp" ? /temperatura/i.test(e.mensaje) : id === "riego" ? /riego/i.test(e.mensaje) : id === "luz" ? /luz|apag/i.test(e.mensaje) : false)).length;
  return (
    <div className="card">
      <BlockHead titulo="Reglas activas" />
      <p className="note" style={{ margin: "-4px 0 10px" }}>Corren en cada Controlador H, no en la nube: si se corta internet, la sala sigue igual y el registro se sube cuando vuelve.</p>
      <div className="stack tight">
        {REGLAS.map((r) => (
          <div key={r.id} className="row nowrap" style={{ alignItems: "flex-start", padding: "6px 0", borderBottom: "1px dashed var(--line)" }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="small"><span className="muted">Si</span> {r.si} <span className="muted">→</span> {r.entonces}</div>
              <div className="tiny muted">{veces(r.id)} veces hoy</div>
            </div>
            <Toggle
              on={activas[r.id]}
              label={`Regla: ${r.si}`}
              onClick={() => {
                const on = !activas[r.id];
                setActivas((a) => ({ ...a, [r.id]: on }));
                addAudit("Regla", `${on ? "Activada" : "Pausada"}: ${r.si}`);
                toast(on ? "Regla activada" : "Regla pausada. Queda en el registro.");
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function RegistroEventos() {
  const { eventos, salas, addEvento, toast } = useStore();
  return (
    <div className="card">
      <BlockHead titulo="Registro de eventos en vivo">
        <button
          type="button"
          className="btn ghost sm"
          onClick={() => {
            addEvento("s3", "info", "Prueba de regla: CO2 en 640 ppm, sin acción (luces de madres con CO2 apagado a propósito)");
            toast("Regla probada: quedó en el registro");
          }}
        >
          Probar una regla
        </button>
      </BlockHead>
      <div className={`stack tight ${css.scroll}`}>
        {eventos.map((e) => (
          <div key={e.id} className="row nowrap small" style={{ alignItems: "flex-start" }}>
            <span className="mono muted">{e.hora}</span>
            <span className={`pill ${e.nivel}`}>{salas.find((s) => s.id === e.sala)?.nombre.split(" · ")[0] ?? "Todas"}</span>
            <span>{e.mensaje}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Fertirriego con receta Holistic ---------- */

const EC_ETAPA: Record<string, number> = { Enraizamiento: 0.8, Vegetativo: 1.3, Preflora: 1.6, Floración: 1.9, Final: 0.3 };
const PASOS_FERTI = ["Dosificando la receta", "Midiendo pH y EC", "Corrigiendo", "Regando las macetas", "Listo"];

function Fertirriego() {
  const { salas, addEvento, addAudit, toast } = useStore();
  const regables = salas.filter((s) => s.etapa !== "Secado");
  const [salaId, setSalaId] = useState("s1");
  const sala = regables.find((s) => s.id === salaId) ?? regables[0];
  const [semana, setSemana] = useState(semanaPlanSala(sala));
  const [litros, setLitros] = useState(100);
  const [paso, setPaso] = useState(-1);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const linea = lineaDePlan(sala.plan);
  const plan = planNutricion(linea, "fotoperiodica");
  const w = plan[Math.min(plan.length, semana) - 1];
  const r = seeded(salas.indexOf(sala) * 100 + semana);
  const phMedido = +(6.4 + r() * 0.5).toFixed(1);
  const ecObj = EC_ETAPA[w.etapa];
  const ecMedido = +(ecObj + (r() - 0.35) * 0.5).toFixed(2);
  const phMenos = Math.round((phMedido - 6.0) * 2.5 * (litros / 10) * 10) / 10;
  const ecCorr = ecMedido > ecObj ? `agregar ${Math.round(((ecMedido - ecObj) / ecMedido) * litros)} L de agua` : ecMedido < ecObj - 0.05 ? `sumar ${fmt(((ecObj - ecMedido) / ecObj) * 100, 0)}% más de la receta` : "sin corrección";

  const preparar = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    setPaso(0);
    timers.current = PASOS_FERTI.map((_, i) => window.setTimeout(() => {
      setPaso(i);
      if (i === PASOS_FERTI.length - 1) {
        addEvento(sala.id, "ok", `Fertirriego: ${litros} L con ${sala.plan} semana ${semana} (${w.productos.map(dosisTexto).join(" + ")}). pH corregido de ${fmt(phMedido, 1)} a 6,0 y EC ${fmt(ecObj, 1)}.`);
        addAudit("Fertirriego", `${sala.nombre}: ${litros} L, ${sala.plan} semana ${semana}`);
        toast(`${corto(sala)} regada con la receta Holistic de la semana ${semana}`);
      }
    }, 700 * i));
  };

  return (
    <div className="card">
      <BlockHead titulo="Fertirriego con receta Holistic" idea="Fertirriego con receta Holistic" />
      <p className="muted small" style={{ marginTop: -4 }}>El dosificador mezcla la dosis exacta de la línea Holistic de esa semana, mide pH y EC, y corrige antes de regar. Dosis de ejemplo.</p>
      <div className="grid g3" style={{ gap: 8 }}>
        <div>
          <label htmlFor="f-sala">Sala</label>
          <select id="f-sala" value={sala.id} onChange={(e) => { const s = regables.find((x) => x.id === e.target.value)!; setSalaId(s.id); setSemana(semanaPlanSala(s)); setPaso(-1); }}>
            {regables.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-sem">Semana del plan: <b className="mono">{semana}</b> ({w.etapa})</label>
          <input id="f-sem" type="range" min={1} max={plan.length} value={semana} onChange={(e) => { setSemana(+e.target.value); setPaso(-1); }} />
        </div>
        <div>
          <label htmlFor="f-lit">Tanque: <b className="mono">{litros} L</b></label>
          <input id="f-lit" type="range" min={50} max={200} step={10} value={litros} onChange={(e) => { setLitros(+e.target.value); setPaso(-1); }} />
        </div>
      </div>
      <div className="tablewrap mt">
        <table>
          <thead><tr><th>Producto</th><th>Por litro</th><th>Para {litros} L</th></tr></thead>
          <tbody>
            {w.productos.map((p) => (
              <tr key={p.id}>
                <td><span className="swatch" style={{ background: PROD[p.id].color }} />{PROD[p.id].nombre}</td>
                <td className="mono">{fmt(p.dosis, 2)} {PROD[p.id].unidad}</td>
                <td className="mono">{fmt(p.dosis * litros, 0)} {PROD[p.id].unidad}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid g2 mt" style={{ gap: 8 }}>
        <div className="card flat">
          <div className="tiny muted">pH medido → objetivo 5,8 a 6,2</div>
          <b className="mono">{fmt(phMedido, 1)} → 6,0</b>
          <div className="tiny muted">Corrección: {fmt(phMenos, 1)} ml de regulador pH−</div>
        </div>
        <div className="card flat">
          <div className="tiny muted">EC medida → objetivo {fmt(ecObj, 1)}</div>
          <b className="mono">{fmt(ecMedido, 2)} → {fmt(ecObj, 1)}</b>
          <div className="tiny muted">Corrección: {ecCorr}</div>
        </div>
      </div>
      <div className="row between mt">
        <div className="row" style={{ gap: 6 }}>
          {PASOS_FERTI.map((p, i) => (
            <Pill key={p} tone={paso >= i ? (i === PASOS_FERTI.length - 1 ? "ok" : "info") : undefined}>{p}</Pill>
          ))}
        </div>
        <button type="button" className="btn green" disabled={paso >= 0 && paso < PASOS_FERTI.length - 1} onClick={preparar}>{paso === PASOS_FERTI.length - 1 ? "Preparar otra vez" : "Preparar y regar"}</button>
      </div>
    </div>
  );
}

/* ---------- Alarmas que escalan ---------- */

function Alarmas() {
  const { addEvento, addAudit, toast } = useStore();
  const [min, setMin] = useState<number | null>(null);
  const [atendio, setAtendio] = useState<string | null>(null);
  const iv = useRef<number | null>(null);
  useEffect(() => () => { if (iv.current) window.clearInterval(iv.current); }, []);
  const gaston = EQUIPO.find((p) => p.id === "gaston")!;
  const bruno = EQUIPO.find((p) => p.id === "bruno")!;
  const gonzalo = EQUIPO.find((p) => p.id === "gonzalo")!;
  const niveles = [
    { a: 0, quien: gaston, como: "WhatsApp" },
    { a: 10, quien: bruno, como: "WhatsApp" },
    { a: 20, quien: gonzalo, como: "Llamada telefónica" },
  ];
  const parar = () => { if (iv.current) window.clearInterval(iv.current); iv.current = null; };

  const simular = () => {
    parar();
    setAtendio(null);
    setMin(0);
    addEvento("s1", "crit", "Alarma: temperatura 31 °C en Sala 1. Aviso por WhatsApp a Gastón R.");
    toast("Alarma enviada por WhatsApp a Gastón R.");
    let m = 0;
    iv.current = window.setInterval(() => {
      m++;
      setMin(m);
      if (m === 10) { addEvento("s1", "crit", `Sin respuesta en 10 minutos: aviso a ${bruno.nombre}`); toast(`Nadie respondió: ahora se avisa a ${bruno.nombre}`); }
      if (m === 20) { addEvento("s1", "crit", `Sin respuesta en 20 minutos: llamada a ${gonzalo.nombre}`); toast(`Llamando por teléfono a ${gonzalo.nombre}`); }
      if (m >= 25) parar();
    }, 450);
  };
  const atender = () => {
    if (min === null) return;
    parar();
    const nivel = [...niveles].reverse().find((n) => (min ?? 0) >= n.a)!;
    setAtendio(nivel.quien.nombre);
    addEvento("s1", "ok", `Alarma atendida por ${nivel.quien.nombre} a los ${min} minutos`);
    addAudit("Alarma atendida", `Sala 1: ${nivel.quien.nombre} respondió a los ${min} minutos`);
    toast(`${nivel.quien.nombre} atendió la alarma`);
  };

  return (
    <div className="card">
      <BlockHead titulo="Alarmas que escalan" idea="Alarmas que escalan" />
      <p className="muted small" style={{ marginTop: -4 }}>Si el responsable no contesta en 10 minutos, avisa al siguiente; a los 20, llama por teléfono. En la demo, cada minuto dura medio segundo.</p>
      <div className={css.steps}>
        {niveles.map((n) => {
          const activo = min !== null && min >= n.a;
          return (
            <div key={n.a} className={`${css.step} ${activo ? (atendio === n.quien.nombre ? css.on : css.bad) : ""}`}>
              <span className={css.stepNum}>{n.a}′</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b className="small">{n.como} a {n.quien.nombre}</b>
                <div className="tiny muted">{n.quien.puesto} · {n.quien.telefono}</div>
              </div>
              {activo && !atendio && min !== null && min < n.a + 10 && <span className={`tiny crit-text ${css.blink}`}>Sonando</span>}
              {atendio === n.quien.nombre && <span className="tiny ok-text">Atendió</span>}
            </div>
          );
        })}
      </div>
      <div className="row between mt">
        <span className="mono">{min === null ? "Sin alarmas" : `${min} min sin respuesta`}</span>
        <div className="row" style={{ gap: 6 }}>
          <button type="button" className="btn danger sm" onClick={simular}>Simular alarma</button>
          <button type="button" className="btn green sm" disabled={min === null || !!atendio} onClick={atender}>Entendido, la atiendo</button>
        </div>
      </div>
      <Bar value={min ?? 0} max={25} color={min !== null && min >= 20 ? "var(--crit)" : min !== null && min >= 10 ? "var(--warn)" : "var(--verde)"} />
    </div>
  );
}

/* ---------- Escenas ---------- */

const ESCENAS: { id: string; nombre: string; detalle: string; dev: Record<Dispositivo, boolean> }[] = [
  { id: "cosecha", nombre: "Modo cosecha", detalle: "Luces apagadas (se trabaja con luz verde), extracción y deshumidificador al máximo, sin riego ni CO2.", dev: { luces: false, extractor: true, deshum: true, humidificador: false, riego: false, co2: false } },
  { id: "limpieza", nombre: "Modo limpieza", detalle: "Luces prendidas para ver bien, extractor para ventilar los productos, todo lo demás apagado.", dev: { luces: true, extractor: true, deshum: false, humidificador: false, riego: false, co2: false } },
  { id: "visita", nombre: "Modo visita", detalle: "Luces prendidas, CO2 cortado por seguridad, riego en pausa mientras hay gente.", dev: { luces: true, extractor: true, deshum: true, humidificador: false, riego: false, co2: false } },
];

function Escenas() {
  const { salas, setDevice, addAudit, addEvento, toast } = useStore();
  const [salaId, setSalaId] = useState("s1");
  const sala = salas.find((s) => s.id === salaId)!;
  const aplicar = (e: (typeof ESCENAS)[number]) => {
    const cambios = DISPOSITIVOS.filter((d) => sala.dev[d.id] !== e.dev[d.id]);
    for (const d of cambios) setDevice(sala.id, d.id, e.dev[d.id]);
    addAudit("Escena", `${sala.nombre}: ${e.nombre} (${cambios.length} equipos cambiados)`);
    addEvento(sala.id, "info", `${e.nombre} activado: ${cambios.map((d) => `${d.nombre.toLowerCase()} ${e.dev[d.id] ? "on" : "off"}`).join(", ") || "sin cambios"}`);
    toast(`${e.nombre} en ${corto(sala)}: ${cambios.length} equipos cambiados de una`);
  };
  return (
    <div className="card">
      <BlockHead titulo="Escenas con un toque" idea="Escenas con un toque" />
      <div className="chips" style={{ marginBottom: 10 }}>
        {salas.map((s) => <button key={s.id} type="button" className={`chip ${s.id === salaId ? "on" : ""}`} onClick={() => setSalaId(s.id)}>{corto(s)}</button>)}
      </div>
      <div className="stack">
        {ESCENAS.map((e) => {
          const cambios = DISPOSITIVOS.filter((d) => sala.dev[d.id] !== e.dev[d.id]);
          return (
            <div key={e.id} className="card flat">
              <div className="row between">
                <b>{e.nombre}</b>
                <button type="button" className="btn sm" onClick={() => aplicar(e)}>Activar</button>
              </div>
              <div className="tiny muted" style={{ margin: "4px 0 6px" }}>{e.detalle}</div>
              <div className="row" style={{ gap: 4 }}>
                {DISPOSITIVOS.map((d) => (
                  <span key={d.id} className={`pill ${cambios.includes(d) ? (e.dev[d.id] ? "ok" : "warn") : ""}`} style={{ opacity: cambios.includes(d) ? 1 : 0.55 }}>
                    {d.nombre} {e.dev[d.id] ? "on" : "off"}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="tiny muted" style={{ marginTop: 8 }}>Resaltado: lo que cambia respecto de cómo está la sala ahora.</div>
    </div>
  );
}

/* ---------- Modo apagón ---------- */

function Apagon() {
  const { salas, addEvento, addAudit, toast } = useStore();
  const [estado, setEstado] = useState<"normal" | "corte" | "volviendo" | "ok">("normal");
  const [seg, setSeg] = useState(0);
  const [encendidos, setEncendidos] = useState<string[]>([]);
  const inicio = useRef(0);
  const iv = useRef<number | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => { if (iv.current) window.clearInterval(iv.current); timers.current.forEach((t) => window.clearTimeout(t)); }, []);

  const equipos = salas.flatMap((s) => DISPOSITIVOS.filter((d) => s.dev[d.id]).sort((a, b) => a.watts - b.watts).map((d) => ({ key: `${s.id}-${d.id}`, txt: `${corto(s)}: ${d.nombre.toLowerCase()}`, w: d.watts })));

  const cortar = () => {
    inicio.current = Date.now();
    setSeg(0);
    setEncendidos([]);
    setEstado("corte");
    iv.current = window.setInterval(() => setSeg(Math.round((Date.now() - inicio.current) / 1000)), 500);
    addEvento("s1", "crit", "Corte de luz en la sede. Aviso por WhatsApp a Gastón R. y Gonzalo P.");
    toast("Se cortó la luz: aviso enviado al instante");
  };
  const volver = () => {
    if (iv.current) window.clearInterval(iv.current);
    const dur = Math.round((Date.now() - inicio.current) / 1000);
    setSeg(dur);
    setEstado("volviendo");
    timers.current = equipos.map((e, i) => window.setTimeout(() => {
      setEncendidos((x) => [...x, e.key]);
      if (i === equipos.length - 1) {
        setEstado("ok");
        addEvento("s1", "ok", `Volvió la luz después de ${dur} s. Reencendido escalonado de ${equipos.length} equipos, de a uno, sin saltar la térmica.`);
        addAudit("Corte de luz", `Duró ${dur} s. ${equipos.length} equipos reencendidos de a uno`);
        toast(`Todo encendido de nuevo: ${equipos.length} equipos de a uno`);
      }
    }, 280 * (i + 1)));
  };

  return (
    <div className="card">
      <BlockHead titulo="Modo apagón" idea="Modo apagón" />
      <p className="muted small" style={{ marginTop: -4 }}>Si se corta la luz, avisa al instante y registra cuánto duró. Al volver, prende los equipos de a uno, primero los chicos, para no saltar la térmica.</p>
      <div className="row between">
        <div>
          <div className="tiny muted">Estado de la red</div>
          <div className={`${css.big} ${estado === "corte" ? "crit-text" : estado === "volviendo" ? "warn-text" : "ok-text"}`}>
            {estado === "corte" ? `Sin luz · ${seg} s` : estado === "volviendo" ? "Reencendiendo…" : estado === "ok" ? `Normal · duró ${seg} s` : "Normal"}
          </div>
        </div>
        {estado === "corte" ? (
          <button type="button" className="btn green" onClick={volver}>Volvió la luz</button>
        ) : (
          <button type="button" className="btn danger" disabled={estado === "volviendo"} onClick={cortar}>Simular corte de luz</button>
        )}
      </div>
      <div className="grid g2 mt" style={{ gap: "4px 20px" }}>
        {equipos.map((e, i) => {
          const on = estado === "normal" || estado === "ok" || encendidos.includes(e.key);
          return (
            <div key={e.key} className="row between nowrap tiny" style={{ padding: "3px 0" }}>
              <span className={on ? "" : "muted"}><span className="mono muted">{String(i + 1).padStart(2, "0")}</span> {e.txt}</span>
              <span className={on ? "ok-text" : "crit-text"}>{on ? "on" : "off"}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Energía ---------- */

function Energia() {
  const { salas } = useStore();
  const [noche, setNoche] = useState(false);
  const filas = salas.map((s) => {
    const c = consumoSala(s);
    let costo = c.reduce((a, x) => a + x.costo, 0);
    const deshum = c.find((x) => x.dev === "deshum")!;
    if (noche) costo -= deshum.kwh * 0.6 * (TARIFA_KWH - TARIFA_NOCHE);
    return { s, costo, kwh: c.reduce((a, x) => a + x.kwh, 0), mayor: [...c].sort((a, b) => b.costo - a.costo)[0] };
  });
  const total = filas.reduce((a, f) => a + f.costo, 0);
  return (
    <div className="card">
      <BlockHead titulo="Ahorro de energía" idea="Ahorro de energía" />
      <p className="muted small" style={{ marginTop: -4 }}>Cuánto cuesta en pesos cada sala por día, según los equipos prendidos ahora. Tarifa de ejemplo: {money(TARIFA_KWH)} por kWh, {money(TARIFA_NOCHE)} de noche.</p>
      <BarsH rows={filas.map((f) => ({ label: `${f.s.nombre}`, value: Math.round(f.costo), color: f.s.etapa === "Floración" ? "var(--violeta)" : f.s.etapa === "Secado" ? "var(--warn)" : "var(--verde)", note: `${fmt(f.kwh, 1)} kWh, más gasta: ${NOMBRE_DEV[f.mayor.dev].toLowerCase()}` }))} unit="" />
      <div className="row between mt">
        <div>
          <div className="tiny muted">Total por día · por mes</div>
          <b className="mono">{money(total)} · {money(total * 30)}</b>
        </div>
        <label className="row nowrap" style={{ margin: 0, color: "var(--fg)", fontSize: 13 }}>
          <Toggle on={noche} onClick={() => setNoche((n) => !n)} label="Mover el deshumidificador al horario nocturno" />
          Deshumidificar más de noche
        </label>
      </div>
      {noche && <p className="small ok-text" style={{ margin: "8px 0 0" }}>Pasando el 60% del deshumidificado a la tarifa nocturna ahorrás unos {money(filas.reduce((a, f) => a + consumoSala(f.s).find((x) => x.dev === "deshum")!.kwh * 0.6 * (TARIFA_KWH - TARIFA_NOCHE), 0) * 30)} por mes.</p>}
    </div>
  );
}

/* ---------- Riego por necesidad real ---------- */

function RiegoNecesidad() {
  const { salas } = useStore();
  const regables = salas.filter((s) => s.etapa !== "Secado");
  return (
    <IdeaCard idea="Riego por necesidad real" desc="Sensores de humedad del sustrato y peso de la maceta deciden cuándo y cuánto regar, en vez de horarios fijos. Valores en vivo de cada sala:">
      <div className="stack">
        {regables.map((s) => {
          const peso = 4 + s.sustrato * 0.06;
          const horas = Math.max(0, (s.sustrato - 35) / 1.5);
          return (
            <div key={s.id}>
              <div className="row between small">
                <span><b>{corto(s)}</b> <span className="muted">sustrato {fmt(s.sustrato, 1)}% · maceta {fmt(peso, 1)} kg</span></span>
                <span className={horas < 3 ? "warn-text" : "muted"}>{horas < 0.5 ? "Riega ahora" : `Próximo riego en ${fmt(horas, 0)} h`}</span>
              </div>
              <Gauge value={s.sustrato} rango={[35, 70]} min={20} max={80} color="var(--celeste)" />
            </div>
          );
        })}
      </div>
      <div className="tiny muted">Riega cuando baja de 35%: 2 L por maceta con la dosis de la semana.</div>
    </IdeaCard>
  );
}

/* ---------- Tarjetas "así funcionaría" ---------- */

function AmanecerAtardecer() {
  const { salas } = useStore();
  const curva = (horasLuz: number) => {
    const pts: string[] = [];
    for (let h = 0; h <= 24; h += 0.25) {
      const on = h >= 6 && h <= 6 + horasLuz;
      const sube = Math.min(1, Math.max(0, (h - 6) / 0.5));
      const baja = Math.min(1, Math.max(0, (6 + horasLuz - h) / 0.5));
      const v = on ? Math.min(sube, baja) : 0;
      pts.push(`${(h / 24) * 240},${48 - v * 40}`);
    }
    return pts.join(" ");
  };
  const s2 = salas.find((s) => s.id === "s2")!;
  return (
    <IdeaCard idea="Amanecer y atardecer" desc="Las luces suben y bajan en 30 minutos para imitar el sol, y el fotoperíodo cambia solo al pasar a floración.">
      <svg viewBox="0 0 240 60" width="100%" height="80" role="img" aria-label="Intensidad de luz durante el día">
        <polyline points={curva(18)} fill="none" stroke="var(--verde)" strokeWidth="1.6" />
        <polyline points={curva(12)} fill="none" stroke="var(--violeta)" strokeWidth="1.6" strokeDasharray="4 2" />
        {[0, 6, 12, 18, 24].map((h) => <text key={h} x={Math.min(232, (h / 24) * 240)} y="58" fill="var(--muted)" fontSize="7" textAnchor="middle">{h}h</text>)}
      </svg>
      <div className={css.legendRow}><span><i style={{ background: "var(--verde)" }} />Vegetativo 18/6</span><span><i style={{ background: "var(--violeta)" }} />Floración 12/12</span></div>
      <div className="tiny muted">La {s2.nombre} pasa sola a 12/12 en {s2.semanasTotal - s2.semana} semanas.</div>
    </IdeaCard>
  );
}

function Mantenimiento() {
  return (
    <IdeaCard idea="Mantenimiento predictivo" desc="Mide horas de uso y consumo de cada equipo y avisa antes de que falle.">
      <div className="stack tight">
        {MANTENIMIENTO.map((m) => {
          const p = m.uso / m.vida;
          const quedan = m.vida - m.uso;
          const dias = m.unidad === "h" ? Math.round(quedan / 18) : quedan;
          return (
            <div key={m.equipo + m.sala}>
              <div className="row between small nowrap">
                <span><b>{m.equipo}</b> <span className="muted tiny">{m.sala}</span></span>
                <span className={p > 0.85 ? "warn-text tiny" : "muted tiny"}>{p > 0.85 ? `Cambiar en ${dias} días` : `${Math.round(p * 100)}% de vida`}</span>
              </div>
              <Bar value={p * 100} color={p > 0.85 ? "var(--warn)" : "var(--verde)"} />
              <div className="tiny muted">{m.senal}</div>
            </div>
          );
        })}
      </div>
    </IdeaCard>
  );
}

function Integracion() {
  return (
    <IdeaCard idea="Integración con lo que ya tienen" desc="Se conecta con los controladores y enchufes que ya están en las salas, para no tirar equipos que funcionan.">
      <div className="stack tight">
        {INTEGRACIONES.map((i) => (
          <div key={i.nombre} className="row between nowrap small" style={{ alignItems: "flex-start", gap: 8 }}>
            <span style={{ minWidth: 0 }}>{i.nombre}<br /><span className="tiny muted">{i.tipo}</span></span>
            <Pill tone={i.estado === "Conectado" ? "ok" : "info"}>{i.estado}</Pill>
          </div>
        ))}
      </div>
    </IdeaCard>
  );
}
