"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { Bandera, CajaCambios, NOMBRE_MARCHA, marchaDeSala } from "@/components/carrera";
import { Icono } from "@/components/Icono";
import { GEN, enRango, vpd, type Dispositivo, type GeneticaId, type Sala } from "@/lib/data";
import { HOY, HOY_LARGO, fmt } from "@/lib/format";
import { salaEnAlerta, useStore } from "@/lib/store";
import s from "@/app/(panel)/inicio.module.css";
import { AreaSpark, Contador } from "./anim";

// "sábado 28 de noviembre de 2026" → "sábado 28 de noviembre"
const HOY_CORTO = HOY_LARGO.replace(/ de \d{4}$/, "");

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
  const hora = ahora ? ahora.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }) : "--:--:--";
  return (
    <>
      <span className={s.meta}>
        <span className="rotulo">{HOY_CORTO} · <span className={s.reloj}>{hora}</span></span>
        <span className="demo-flag" style={{ margin: 0 }}>Datos de ejemplo</span>
      </span>
      <h1 className={`titulo-largada ${s.saludo}`}>{saludo}, {nombre}</h1>
    </>
  );
}

/* ---------- Podio de genéticas: los tres primeros en escalones, el resto abajo ---------- */
const ESCALON: Record<number, { orden: number; alto: number }> = { 0: { orden: 2, alto: 96 }, 1: { orden: 1, alto: 70 }, 2: { orden: 3, alto: 52 } };

export function Podio({ data }: { data: { id: GeneticaId; label: string; value: number; color: string }[] }) {
  const tot = data.reduce((a, d) => a + d.value, 0) || 1;
  const orden = [...data].sort((a, b) => b.value - a.value);
  const lider = orden[0]?.value || 1;
  return (
    <div className={s.podio}>
      <ol className={s.escalones}>
        {orden.slice(0, 3).map((d, i) => (
          <li key={d.id} className={`${s.escalon} ${i === 0 ? s.escalonP1 : ""}`} style={{ order: ESCALON[i].orden, "--c": d.color, "--alto": `${ESCALON[i].alto}px`, animationDelay: `${120 + i * 110}ms` } as CSSProperties}>
            <span className={s.escalonNombre}><i />{d.label}</span>
            <span className={`mono ${s.escalonG}`}>{fmt(d.value)} g · {Math.round((d.value / tot) * 100)} %</span>
            <span className={s.escalonBloque}><span className="numero">P{i + 1}</span></span>
          </li>
        ))}
      </ol>
      <ol className={s.resto} start={4}>
        {orden.slice(3).map((d, i) => (
          <li key={d.id} style={{ "--c": d.color } as CSSProperties}>
            <span className={`numero ${s.restoN}`}>P{i + 4}</span>
            <span className={s.restoNombre}><i />{d.label}</span>
            <span className="mono">{fmt(d.value)} g</span>
            <span className={`mono ${s.restoGap}`}>a {fmt(lider - d.value)} g</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------- Retiros de hoy en vivo ---------- */
export function RetirosVivos() {
  const { retiros, socios } = useStore();
  const hoy = retiros.filter((r) => r.fecha === HOY && !r.anulado).slice(0, 5);
  const g = hoy.reduce((a, r) => a + r.gramos, 0);
  return (
    <section className={s.panel}>
      <div className={s.panelHead}>
        <h2>Retiros de hoy</h2>
        <span className="muted small"><b className={s.fuerte}><Contador value={g} suf=" g" /></b> dispensados</span>
      </div>
      <div className={s.feed}>
        {hoy.map((r, i) => {
          const so = socios.find((x) => x.n === r.socio);
          const ini = (so?.nombre ?? "?").split(" ").map((p) => p[0]).join("").slice(0, 2);
          return (
            <div key={r.id} className={s.feedItem} style={{ animationDelay: `${i * 70}ms`, "--c": GEN[r.gen].color } as CSSProperties}>
              <span className={s.avatar}>{ini}</span>
              <span className={s.feedTexto}>
                <b>{so?.nombre}</b>
                <span>{GEN[r.gen].nombre} · lote <span className="mono">{r.lote}</span></span>
              </span>
              <span className={s.feedDato}><b>{r.gramos} g</b><span className="mono">{r.hora}</span></span>
            </div>
          );
        })}
        {hoy.length === 0 && <p className="muted small">Todavía no hubo retiros hoy.</p>}
      </div>
      <Link href="/dispensa" className={`btn ghost sm ${s.feedBoton}`}>Registrar un retiro →</Link>
    </section>
  );
}

/* ---------- Sala en vivo ---------- */
const EQUIPOS: { id: Dispositivo; icono: string; nombre: string }[] = [
  { id: "luces", icono: "sol", nombre: "Luces" },
  { id: "extractor", icono: "viento", nombre: "Extractor" },
  { id: "deshum", icono: "gota", nombre: "Deshumidificador" },
  { id: "riego", icono: "cultivo", nombre: "Riego" },
];

/** Posición en la escala de humedad (30 a 80%) para el medidor horizontal. */
const escalaH = (v: number) => Math.max(0, Math.min(100, ((v - 30) / 50) * 100));

export function SalaViva({ sala, hist, i }: { sala: Sala; hist: number[]; i: number }) {
  const alerta = salaEnAlerta(sala);
  const hOk = enRango(sala.h, sala.obj.h);
  const marcha = marchaDeSala(sala);
  const [nombre, tipo] = sala.nombre.split(" · ");
  return (
    <Link href="/cultivo" className={`${s.sala} ${alerta ? s.salaAlerta : ""}`} style={{ animationDelay: `${i * 80}ms` }}>
      <div className={s.salaHead}>
        <span className={s.salaNombre}><b>{nombre}</b><span>{tipo}</span></span>
        <span className={s.salaEstado}>
          <Bandera tipo={alerta ? "amarilla" : "verde"} size={15} />
          {alerta ? "Alerta" : "En rango"}
        </span>
      </div>

      <div className={s.salaMedio}>
        <span className={s.salaTemp}>
          <span className={`numero ${s.temp}`}><Contador value={sala.t} dec={1} ms={700} /><small>°C</small></span>
          <span className="muted tiny">VPD {fmt(vpd(sala.t, sala.h), 2)} kPa · CO₂ {sala.co2}</span>
        </span>
        <span className={s.salaCambio} title={NOMBRE_MARCHA[marcha]}>
          <CajaCambios marcha={marcha} size={54} />
          <span>{marcha === 0 ? "Punto muerto" : `Parte ${marcha}`}</span>
        </span>
      </div>

      <div className={s.medidor}>
        <div className={s.medidorPista}>
          <span className={s.medidorBanda} style={{ left: `${escalaH(sala.obj.h[0])}%`, width: `${escalaH(sala.obj.h[1]) - escalaH(sala.obj.h[0])}%` }} />
          <span className={`${s.medidorMarca} ${hOk ? "" : s.medidorAlto}`} style={{ left: `${escalaH(sala.h)}%` }} />
        </div>
        <div className={s.medidorTxt}>
          <span>Humedad <b className={hOk ? "" : "warn-text"}>{sala.h}%</b></span>
          <span>objetivo {sala.obj.h[0]}–{sala.obj.h[1]}%</span>
        </div>
      </div>

      <AreaSpark values={hist} color={hOk ? "var(--etiqueta)" : "var(--warn)"} band={sala.obj.h} height={34} />

      <div className={s.equipos}>
        {EQUIPOS.map((e) => (
          <span key={e.id} className={`${s.equipo} ${sala.dev[e.id] ? s.equipoOn : ""}`} title={`${e.nombre} ${sala.dev[e.id] ? "encendido" : "apagado"}`}>
            <Icono nombre={e.icono} size={13} />
          </span>
        ))}
        <span className={s.salaEtapa}>{sala.detalleEtapa}</span>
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
    <section className={`etq ${s.panel} ${s.informePanel}`}>
      <div className={s.panelHead}>
        <h2>Informe semanal</h2>
        <span className={s.ia}><Icono nombre="asistente" size={13} /> Lo escribe el asistente</span>
      </div>
      <div className={s.informe}>
        {visibles.map((p, i) => (p.t ? (
          <p key={i}><b>{p.t}</b> {p.d}{escribiendo && !p.completo && <span className={s.cursor} />}</p>
        ) : null))}
      </div>
      <div className={s.informeAcciones}>
        <button type="button" className="btn green sm" disabled={escribiendo} onClick={() => { toast("Informe enviado por WhatsApp a la comisión directiva"); addAudit("Informe semanal", "Enviado a la comisión directiva"); }}>
          <Icono nombre="enviar" size={13} /> Enviar a la comisión
        </button>
        <button type="button" className="btn ghost sm" onClick={() => { setN(0); setRonda((r) => r + 1); }} disabled={escribiendo}>
          Escribir de nuevo
        </button>
        <span className="muted tiny">Llega solo cada lunes.</span>
      </div>
    </section>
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
    <section className={s.panel}>
      <div className={s.panelHead}>
        <h2>Actividad de las salas</h2>
        <Link href="/automatizacion" className={s.verMas}>Ver reglas →</Link>
      </div>
      <div className={s.filtros} role="tablist" aria-label="Filtrar por sala">
        {[{ id: "todas", nombre: "Todas" }, ...salas.map((x) => ({ id: x.id, nombre: x.nombre.split(" · ")[0] }))].map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={sala === f.id} className={`${s.filtro} ${sala === f.id ? s.filtroOn : ""}`} onClick={() => setSala(f.id)}>{f.nombre}</button>
        ))}
      </div>
      <ol className={s.timeline}>
        {lista.map((e) => (
          <li key={e.id} className={`${s.evento} ${s[`tono_${e.nivel}`]}`}>
            <span className={`mono ${s.eventoHora}`}>{e.hora}</span>
            <span className={s.eventoIco}><Icono nombre={iconoEvento(e.mensaje)} size={14} /></span>
            <span className={s.eventoTexto}>
              <b>{salas.find((x) => x.id === e.sala)?.nombre.split(" · ")[0]}</b>
              <span>{e.mensaje}</span>
            </span>
          </li>
        ))}
        {lista.length === 0 && <li className="muted small">Sin actividad en esta sala todavía.</li>}
      </ol>
    </section>
  );
}
