"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icono } from "@/components/Icono";
import { GEN, enRango, vpd, type Dispositivo, type GeneticaId, type Sala } from "@/lib/data";
import { HOY, fmt } from "@/lib/format";
import { salaEnAlerta, useStore } from "@/lib/store";
import s from "@/app/(panel)/inicio.module.css";
import { AreaSpark, Contador } from "./anim";

/* ---------- Saludo con reloj ---------- */
export function Saludo({ nombre }: { nombre: string }) {
  const [ahora, setAhora] = useState<Date | null>(null);
  useEffect(() => {
    const t0 = setTimeout(() => setAhora(new Date()), 0);
    const id = setInterval(() => setAhora(new Date()), 1000);
    return () => { clearTimeout(t0); clearInterval(id); };
  }, []);
  const h = ahora?.getHours() ?? 12;
  const saludo = !ahora ? "Hola" : h < 6 ? "Buenas noches" : h < 13 ? "Buen día" : h < 20 ? "Buenas tardes" : "Buenas noches";
  const hora = ahora ? ahora.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "--:--:--";
  return (
    <>
      <span className={s.reloj}><Icono nombre="reloj" size={14} /> {hora}</span>
      <h1 className={s.saludo}>{saludo}, {nombre}</h1>
    </>
  );
}

/* ---------- Dona interactiva ---------- */
export function Dona({ data }: { data: { id: GeneticaId; label: string; value: number; color: string }[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const [listo, setListo] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setListo(true));
    return () => cancelAnimationFrame(r);
  }, []);
  const tot = data.reduce((a, d) => a + d.value, 0) || 1;
  const R = 70;
  const C = 2 * Math.PI * R;
  const lens = data.map((d) => (d.value / tot) * C);
  const offs = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));
  const sel = activo !== null ? data[activo] : null;
  const orden = data.map((d, i) => ({ ...d, i })).sort((a, b) => b.value - a.value);

  return (
    <div className={s.dona}>
      <svg viewBox="0 0 200 200" className={s.donaSvg} role="img" aria-label="Distribución de retiros por genética" onMouseLeave={() => setActivo(null)}>
        <circle r={R} cx="100" cy="100" fill="none" stroke="var(--panel-3)" strokeWidth="20" />
        {data.map((d, i) => (
          <circle
            key={d.id}
            r={R} cx="100" cy="100" fill="none"
            stroke={d.color}
            strokeWidth={activo === i ? 27 : 20}
            strokeDasharray={listo ? `${Math.max(0, lens[i] - 3)} ${C - lens[i] + 3}` : `0 ${C}`}
            strokeDashoffset={-offs[i]}
            transform="rotate(-90 100 100)"
            style={{ transition: `stroke-dasharray 1s cubic-bezier(.2,.8,.2,1) ${i * 90}ms, stroke-width .25s, opacity .25s`, opacity: activo === null || activo === i ? 1 : 0.28, cursor: "pointer" }}
            onMouseEnter={() => setActivo(i)}
            onClick={() => setActivo(activo === i ? null : i)}
          />
        ))}
        <text x="100" y={sel ? 88 : 96} textAnchor="middle" className={s.donaGrande}>{sel ? `${fmt(sel.value)} g` : `${fmt(tot)} g`}</text>
        <text x="100" y={sel ? 108 : 116} textAnchor="middle" className={s.donaChica}>{sel ? sel.label : "en total"}</text>
        {sel && <text x="100" y="126" textAnchor="middle" className={s.donaChica} fill={sel.color}>{Math.round((sel.value / tot) * 100)}%</text>}
      </svg>
      <div className={s.donaLeyenda}>
        {orden.map((d) => (
          <button key={d.id} type="button" className={`${s.donaItem} ${activo === d.i ? s.donaItemOn : ""}`} onMouseEnter={() => setActivo(d.i)} onMouseLeave={() => setActivo(null)} onFocus={() => setActivo(d.i)} onBlur={() => setActivo(null)}>
            <span className="row between nowrap">
              <span><i style={{ background: d.color }} />{d.label}</span>
              <b>{Math.round((d.value / tot) * 100)}%</b>
            </span>
            <span className={s.donaBarra}><i style={{ width: listo ? `${Math.round((d.value / tot) * 1000) / 10}%` : 0, background: d.color }} /></span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Retiros de hoy en vivo ---------- */
export function RetirosVivos() {
  const { retiros, socios } = useStore();
  const hoy = retiros.filter((r) => r.fecha === HOY && !r.anulado).slice(0, 5);
  const g = hoy.reduce((a, r) => a + r.gramos, 0);
  return (
    <div className={`card ${s.panel}`}>
      <div className={s.panelHead}>
        <h2>Retiros de hoy</h2>
        <span className="muted small"><Contador value={g} suf=" g" /> dispensados</span>
      </div>
      <div className={s.feed}>
        {hoy.map((r, i) => {
          const so = socios.find((x) => x.n === r.socio);
          const ini = (so?.nombre ?? "?").split(" ").map((p) => p[0]).join("").slice(0, 2);
          return (
            <div key={r.id} className={s.feedItem} style={{ animationDelay: `${i * 70}ms` }}>
              <span className={s.avatar} style={{ background: `${GEN[r.gen].color}22`, color: GEN[r.gen].color, borderColor: `${GEN[r.gen].color}55` }}>{ini}</span>
              <span className={s.feedTexto}>
                <b>{so?.nombre}</b>
                <span>{GEN[r.gen].nombre} · lote {r.lote}</span>
              </span>
              <span className={s.feedDato}><b>{r.gramos} g</b><span className="mono">{r.hora}</span></span>
            </div>
          );
        })}
      </div>
      <Link href="/dispensa" className={`btn ghost sm ${s.feedBoton}`}>Registrar un retiro →</Link>
    </div>
  );
}

/* ---------- Sala en vivo ---------- */
const EQUIPOS: { id: Dispositivo; icono: string; nombre: string }[] = [
  { id: "luces", icono: "sol", nombre: "Luces" },
  { id: "extractor", icono: "viento", nombre: "Extractor" },
  { id: "deshum", icono: "gota", nombre: "Deshumidificador" },
  { id: "riego", icono: "cultivo", nombre: "Riego" },
];

export function SalaViva({ sala, hist, i }: { sala: Sala; hist: number[]; i: number }) {
  const alerta = salaEnAlerta(sala);
  const hOk = enRango(sala.h, sala.obj.h);
  // Mismos colores que el anillo de la perilla del Controlador H
  const color = hOk ? "#96e4c0" : "#f2c25e";
  // Anillo: humedad 0-100 con la franja objetivo marcada
  const R = 30;
  const C = 2 * Math.PI * R;
  const arco = (a: number, b: number) => `${((b - a) / 100) * C} ${C}`;
  return (
    <Link href="/cultivo" className={`card ${s.sala} ${alerta ? s.salaAlerta : ""}`} style={{ animationDelay: `${i * 80}ms` }}>
      <div className="row between nowrap">
        <span className={s.salaNombre}><span className={`${s.vivo} ${alerta ? s.vivoWarn : ""}`} />{sala.nombre}</span>
        <span className={`pill ${alerta ? "warn" : "ok"}`}>{alerta ? "Alerta" : "Normal"}</span>
      </div>
      <p className={s.salaEtapa}>{sala.detalleEtapa}</p>
      <div className={s.salaDatos}>
        <svg viewBox="0 0 80 80" className={s.anillo} aria-label={`Humedad ${sala.h}%`}>
          <circle r={R} cx="40" cy="40" fill="none" stroke="var(--panel-3)" strokeWidth="7" />
          <circle r={R} cx="40" cy="40" fill="none" stroke="#96e4c0" strokeOpacity=".28" strokeWidth="7" strokeDasharray={arco(sala.obj.h[0], sala.obj.h[1])} strokeDashoffset={-(sala.obj.h[0] / 100) * C} transform="rotate(-90 40 40)" />
          <circle r={R} cx="40" cy="40" fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(sala.h / 100) * C} ${C}`} transform="rotate(-90 40 40)" style={{ transition: "stroke-dasharray .8s ease, stroke .4s" }} />
          <text x="40" y="44" textAnchor="middle" className={s.anilloTxt} fill={color}>{sala.h}%</text>
        </svg>
        <div className={s.salaNums}>
          <span className={s.temp}><Contador value={sala.t} dec={1} suf=" °C" ms={700} /></span>
          <span className="muted small">VPD {fmt(vpd(sala.t, sala.h), 2)} kPa · {sala.co2} ppm</span>
        </div>
      </div>
      <AreaSpark values={hist} color={color} band={sala.obj.h} id={`sala-${sala.id}`} height={42} />
      <div className={s.equipos}>
        {EQUIPOS.map((e) => (
          <span key={e.id} className={`${s.equipo} ${sala.dev[e.id] ? s.equipoOn : ""}`} title={`${e.nombre} ${sala.dev[e.id] ? "encendido" : "apagado"}`}>
            <Icono nombre={e.icono} size={13} />
          </span>
        ))}
      </div>
    </Link>
  );
}

/* ---------- Informe que se escribe solo ---------- */
export function Informe({ partes }: { partes: { t: string; d: string }[] }) {
  const { toast, addAudit } = useStore();
  const [ronda, setRonda] = useState(0);
  const [n, setN] = useState(0);
  const total = partes.reduce((a, p) => a + p.t.length + p.d.length + 1, 0);
  useEffect(() => {
    const id = setInterval(() => setN((x) => (x >= total ? x : x + 3)), 16);
    return () => clearInterval(id);
  }, [ronda, total]);
  const escribiendo = n < total;
  const largos = partes.map((p) => p.t.length + p.d.length + 1);
  const inicios = largos.map((_, i) => largos.slice(0, i).reduce((a, b) => a + b, 0));
  const visibles = partes.map((p, i) => {
    const local = Math.max(0, n - inicios[i]);
    return { t: p.t.slice(0, local), d: p.d.slice(0, Math.max(0, local - p.t.length - 1)), completo: local >= largos[i] };
  });
  return (
    <div className={`card ${s.panel}`}>
      <div className={s.panelHead}>
        <h2>Informe semanal en lenguaje simple</h2>
        <span className={s.ia}><Icono nombre="asistente" size={13} /> IA</span>
      </div>
      <div className={s.informe}>
        {visibles.map((p, i) => (p.t ? (
          <p key={i}><b>{p.t}</b> {p.d}{escribiendo && !p.completo && <span className={s.cursor} />}</p>
        ) : null))}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button type="button" className="btn ghost sm" onClick={() => { setN(0); setRonda((r) => r + 1); }} disabled={escribiendo}>
          <Icono nombre="asistente" size={13} /> Escribir de nuevo
        </button>
        <button type="button" className="btn green sm" disabled={escribiendo} onClick={() => { toast("Informe enviado por WhatsApp a la comisión directiva"); addAudit("Informe semanal", "Enviado a la comisión directiva"); }}>
          <Icono nombre="enviar" size={13} /> Enviar a la comisión
        </button>
        <span className="muted tiny">Llega solo cada lunes.</span>
      </div>
    </div>
  );
}

/* ---------- Actividad de las salas como línea de tiempo ---------- */
function iconoEvento(m: string): string {
  if (/riego/i.test(m)) return "gota";
  if (/humedad/i.test(m)) return "viento";
  if (/temperatura|extractor/i.test(m)) return "termometro";
  if (/amanecer|luces/i.test(m)) return "sol";
  return "automatizacion";
}

export function Actividad() {
  const { eventos, salas } = useStore();
  const [sala, setSala] = useState<string>("todas");
  const lista = eventos.filter((e) => sala === "todas" || e.sala === sala).slice(0, 7);
  return (
    <div className={`card ${s.panel}`}>
      <div className={s.panelHead}>
        <h2>Actividad de las salas</h2>
        <Link href="/automatizacion" className="small muted">Ver reglas →</Link>
      </div>
      <div className={s.filtros}>
        {[{ id: "todas", nombre: "Todas" }, ...salas.map((x) => ({ id: x.id, nombre: x.nombre.split(" · ")[0] }))].map((f) => (
          <button key={f.id} type="button" className={`${s.filtro} ${sala === f.id ? s.filtroOn : ""}`} onClick={() => setSala(f.id)}>{f.nombre}</button>
        ))}
      </div>
      <ol className={s.timeline}>
        {lista.map((e) => (
          <li key={e.id} className={`${s.evento} ${s[`tono_${e.nivel}`]}`}>
            <span className={s.eventoIco}><Icono nombre={iconoEvento(e.mensaje)} size={14} /></span>
            <div className={s.eventoTexto}>
              <span className="row between nowrap">
                <b>{salas.find((x) => x.id === e.sala)?.nombre}</b>
                <span className="mono muted tiny">{e.hora}</span>
              </span>
              <span>{e.mensaje}</span>
            </div>
          </li>
        ))}
        {lista.length === 0 && <li className="muted small">Sin actividad en esta sala todavía.</li>}
      </ol>
    </div>
  );
}
