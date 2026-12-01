"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Bandera } from "@/components/carrera";
import { Icono } from "@/components/Icono";
import { AreaSpark, Contador } from "@/components/inicio/anim";
import { Atencion } from "@/components/inicio/Atencion";
import { Actividad, Clasificacion, Informe, RetirosVivos, SalaViva, Saludo } from "@/components/inicio/Paneles";
import { FINANZAS_MESES, GEN, GENETICAS_DISPONIBLES, PROYECCION, totalGastos } from "@/lib/data";
import { HOY, fmt, money, sumarDias } from "@/lib/format";
import { salaEnAlerta, useStore } from "@/lib/store";
import s from "./inicio.module.css";

/* Una celda del tablero: rótulo, número grande en cursiva y su gráfico chico. */
function Celda({ href, label, valor, sub, extra, i }: { href: string; label: ReactNode; valor: ReactNode; sub: ReactNode; extra: ReactNode; i: number }) {
  return (
    <Link href={href} className={s.celda} style={{ animationDelay: `${120 + i * 70}ms` }}>
      <span className={s.celdaLab}>{label}<span className={s.celdaIr} aria-hidden="true">→</span></span>
      <span className={`numero ${s.celdaVal}`}>{valor}</span>
      <span className={s.celdaSub}>{sub}</span>
      <span className={s.celdaExtra}>{extra}</span>
    </Link>
  );
}

const ATAJOS: { href: string; icono: string; titulo: string; detalle: string; externa?: boolean }[] = [
  { href: "/dispensa", icono: "dispensa", titulo: "Registrar un retiro", detalle: "Retiro express con QR" },
  { href: "/cultivo", icono: "cultivo", titulo: "Ver las salas", detalle: "Sensores y equipos en vivo" },
  { href: "/asistente", icono: "asistente", titulo: "Preguntarle al asistente", detalle: "“¿Quiénes deben la cuota?”" },
  { href: "/socio", icono: "socio", titulo: "Abrir la app del socio", detalle: "Se abre en otra pestaña", externa: true },
];

const MESES = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];

export default function Inicio() {
  const { socios, retiros, salas, lotes, stock, historial, usuario } = useStore();
  const [periodo, setPeriodo] = useState<"mes" | "90">("mes");

  const validos = retiros.filter((r) => !r.anulado);
  const hoy = validos.filter((r) => r.fecha === HOY);
  const deudores = socios.filter((x) => x.cuota !== "Al día").length;
  const enAlerta = salas.filter(salaEnAlerta).length;
  const stockTot = Object.values(stock).reduce((a, b) => a + b, 0);
  const cuarentena = lotes.filter((l) => l.estado === "Cuarentena").length;

  // Tendencias para el tablero
  const sociosPorMes = MESES.map((m) => socios.filter((x) => x.alta.slice(0, 7) <= m).length);
  const dias14 = Array.from({ length: 14 }, (_, k) => sumarDias(HOY, k - 13));
  const retirosPorDia = dias14.map((d) => validos.filter((r) => r.fecha === d).length);
  const promedio = retirosPorDia.slice(0, 13).reduce((a, b) => a + b, 0) / 13;
  const maxStock = Math.max(...GENETICAS_DISPONIBLES.map((g) => stock[g.id]), 1);

  // Clasificación: noviembre o últimos 90 días
  const desde = periodo === "mes" ? HOY.slice(0, 7) + "-01" : sumarDias(HOY, -90);
  const enPeriodo = validos.filter((r) => r.fecha >= desde);
  const porGen = GENETICAS_DISPONIBLES.map((g) => ({ id: g.id, label: g.nombre, color: g.color, value: enPeriodo.filter((r) => r.gen === g.id).reduce((a, r) => a + r.gramos, 0) }));

  // Informe semanal
  const mes = validos.filter((r) => r.fecha.startsWith(HOY.slice(0, 7)));
  const gMes = mes.reduce((a, r) => a + r.gramos, 0);
  const top = GENETICAS_DISPONIBLES.map((g) => ({ label: g.nombre, value: mes.filter((r) => r.gen === g.id).reduce((a, r) => a + r.gramos, 0) })).sort((a, b) => b.value - a.value)[0];
  const [oct, nov] = FINANZAS_MESES.slice(-2);
  const faltan = PROYECCION.filter((p) => p.cosecha < p.demanda * 3).map((p) => GEN[p.gen].nombre);
  const partes = [
    { t: "Qué pasó:", d: `se dispensaron ${fmt(gMes)} g en noviembre a ${new Set(mes.map((r) => r.socio)).size} socios. La flor más pedida fue ${top?.label}.` },
    { t: "Qué mejoró:", d: `el costo por gramo pasó de ${money(totalGastos(oct) / oct.gramos)} en octubre a ${money(totalGastos(nov) / nov.gramos)} en noviembre, y ningún retiro superó el cupo.` },
    { t: "Qué revisar:", d: `${enAlerta ? `${enAlerta} ${enAlerta === 1 ? "sala tiene" : "salas tienen"} alerta, ` : ""}${cuarentena ? `hay ${cuarentena} lote en cuarentena y ` : ""}hay que sembrar ${faltan.join(" y ")} esta semana.` },
  ];

  const nombre = usuario.split(" ")[0];

  return (
    <div className={s.inicio}>
      {/* ---------- La etiqueta: saludo + accesos ---------- */}
      <section className={s.etiqueta}>
        <div className={s.etqVerde}>
          <Saludo nombre={nombre} />
          <p className={s.etqLead}>
            Hoy van <b>{hoy.length} retiros</b>, {enAlerta ? <b className={s.alto}>{enAlerta} {enAlerta === 1 ? "sala con alerta" : "salas con alerta"}</b> : <b>todas las salas en rango</b>} y <b>{deudores} cuotas pendientes</b>. Lo urgente está primero.
          </p>
          <svg className={s.etqCurva} viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0H22C58 26 4 58 40 100H0Z" />
          </svg>
        </div>
        <nav className={s.etqClara} aria-label="Accesos rápidos">
          <span className={s.etqRotulo}>Para arrancar</span>
          {ATAJOS.map((a, i) => {
            const cuerpo = (
              <>
                <Icono nombre={a.icono} size={18} />
                <span className={s.atajoTexto}><b>{a.titulo}</b><small>{a.detalle}</small></span>
                <span className={s.atajoFlecha} aria-hidden="true">{a.externa ? "↗" : "→"}</span>
              </>
            );
            const estilo = { animationDelay: `${200 + i * 60}ms` } as CSSProperties;
            return a.externa ? (
              <a key={a.href} href={a.href} target="_blank" rel="noreferrer" className={s.atajo} style={estilo}>{cuerpo}</a>
            ) : (
              <Link key={a.href} href={a.href} className={s.atajo} style={estilo}>{cuerpo}</Link>
            );
          })}
        </nav>
      </section>

      {/* ---------- Tablero ---------- */}
      <section className={s.tablero} aria-label="Indicadores del día">
        <Celda i={0} href="/socios" label="Socios activos"
          valor={<Contador value={socios.length} />}
          sub={<>{deudores} con cuota pendiente</>}
          extra={<AreaSpark values={sociosPorMes} color="var(--etiqueta)" height={34} />} />
        <Celda i={1} href="/dispensa" label="Stock disponible"
          valor={<Contador value={stockTot} suf=" g" />}
          sub={<>{GENETICAS_DISPONIBLES.length} genéticas · {cuarentena} lote en cuarentena</>}
          extra={
            <span className={s.barras}>
              {GENETICAS_DISPONIBLES.map((g) => (
                <i key={g.id} title={`${g.nombre}: ${stock[g.id]} g`} style={{ height: `${Math.max(8, Math.round((stock[g.id] / maxStock) * 100))}%`, background: g.color }} />
              ))}
            </span>
          } />
        <Celda i={2} href="/dispensa" label="Retiros de hoy"
          valor={<Contador value={hoy.length} />}
          sub={<>{hoy.reduce((a, r) => a + r.gramos, 0)} g · promedio diario {fmt(promedio, 1)}</>}
          extra={<AreaSpark values={retirosPorDia} color="var(--etiqueta)" height={34} />} />
        <Celda i={3} href="/cultivo"
          label={<>Salas monitoreadas {enAlerta > 0 && <Bandera tipo="amarilla" size={15} className={s.celdaBandera} />}</>}
          valor={<Contador value={salas.length} />}
          sub={enAlerta ? <span className="warn-text">{enAlerta} con alerta activa</span> : "Todas en rango"}
          extra={
            <span className={s.salasMini}>
              {salas.map((x) => (
                <span key={x.id} className={salaEnAlerta(x) ? s.miniWarn : s.miniOk} title={`${x.nombre}: ${x.t.toFixed(1)} °C, ${x.h}%`}>
                  {x.nombre.split(" · ")[0].replace("Sala ", "S")}
                </span>
              ))}
            </span>
          } />
      </section>

      {/* ---------- Banderas + clasificación + retiros ---------- */}
      <div className={s.fila}>
        <Atencion />
        <div className={s.columna}>
          <section className={s.panel}>
            <div className={s.panelHead}>
              <h2>Clasificación {periodo === "mes" ? "de noviembre" : "de 90 días"}</h2>
              <div className={s.segmento} role="tablist" aria-label="Período">
                <button type="button" role="tab" aria-selected={periodo === "mes"} className={periodo === "mes" ? s.segOn : ""} onClick={() => setPeriodo("mes")}>Noviembre</button>
                <button type="button" role="tab" aria-selected={periodo === "90"} className={periodo === "90" ? s.segOn : ""} onClick={() => setPeriodo("90")}>90 días</button>
              </div>
            </div>
            <Clasificacion key={periodo} data={porGen} />
          </section>
          <RetirosVivos />
        </div>
      </div>

      {/* ---------- Salas ---------- */}
      <section aria-label="Salas en vivo">
        <div className={s.seccionHead}>
          <h2>Salas en vivo</h2>
          <Link href="/cultivo" className={s.verMas}>Ver cultivo →</Link>
        </div>
        <div className={s.salas}>
          {salas.map((x, i) => (
            <SalaViva key={x.id} sala={x} hist={historial[x.id]?.h ?? []} i={i} />
          ))}
        </div>
      </section>

      {/* ---------- Informe + actividad ---------- */}
      <div className={s.fila2}>
        <Informe partes={partes} />
        <Actividad />
      </div>
    </div>
  );
}
