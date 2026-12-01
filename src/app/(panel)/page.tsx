"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Icono } from "@/components/Icono";
import { AreaSpark, Contador } from "@/components/inicio/anim";
import { Atencion } from "@/components/inicio/Atencion";
import { Actividad, Dona, Informe, RetirosVivos, SalaViva, Saludo } from "@/components/inicio/Paneles";
import { FINANZAS_MESES, GEN, GENETICAS_DISPONIBLES, PROYECCION, totalGastos } from "@/lib/data";
import { HOY, fmt, money, sumarDias } from "@/lib/format";
import { salaEnAlerta, useStore } from "@/lib/store";
import s from "./inicio.module.css";

function Kpi({ href, icono, color, label, valor, sub, extra, i }: { href: string; icono: string; color: string; label: string; valor: ReactNode; sub: ReactNode; extra: ReactNode; i: number }) {
  return (
    <Link href={href} className={s.kpi} style={{ "--c": color, animationDelay: `${i * 70}ms` } as CSSProperties}>
      <span className={s.kpiTop}>
        <span className={s.kpiIco}><Icono nombre={icono} size={16} /></span>
        <span className={s.kpiLab}>{label}</span>
        <span className={s.kpiIr} aria-hidden="true">→</span>
      </span>
      <span className={s.kpiVal}>{valor}</span>
      <span className={s.kpiSub}>{sub}</span>
      <span className={s.kpiExtra}>{extra}</span>
    </Link>
  );
}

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

  // Tendencias para los indicadores
  const sociosPorMes = MESES.map((m) => socios.filter((x) => x.alta.slice(0, 7) <= m).length);
  const dias14 = Array.from({ length: 14 }, (_, k) => sumarDias(HOY, k - 13));
  const retirosPorDia = dias14.map((d) => validos.filter((r) => r.fecha === d).length);
  const promedio = retirosPorDia.slice(0, 13).reduce((a, b) => a + b, 0) / 13;
  const maxStock = Math.max(...GENETICAS_DISPONIBLES.map((g) => stock[g.id]), 1);

  // Dona: noviembre o últimos 90 días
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
      {/* ---------- Encabezado vivo ---------- */}
      <section className={s.hero}>
        <div className={s.orbes} aria-hidden="true"><i /><i /><i /></div>
        <div className={s.heroTexto}>
          <span className="demo-flag">Datos de ejemplo</span>
          <Saludo nombre={nombre} />
          <p className={s.heroLead}>
            Hoy van <b>{hoy.length} retiros</b>, {enAlerta ? <b className="warn-text">{enAlerta} {enAlerta === 1 ? "sala con alerta" : "salas con alerta"}</b> : <b className="ok-text">todas las salas en rango</b>} y <b>{deudores} cuotas pendientes</b>. Lo urgente está primero.
          </p>
          <div className={s.estado}>
            <span className={s.estadoChip}><span className={s.vivo} /> Sistema en vivo</span>
            <span className={s.estadoChip}>Sábado 28 de noviembre</span>
            <span className={s.estadoChip}>{socios.length} socios · {salas.length} salas</span>
          </div>
        </div>
        <div className={s.atajos}>
          <Link href="/dispensa" className={s.atajo} style={{ "--c": "#96e4c0" } as CSSProperties}>
            <Icono nombre="dispensa" size={18} /><span><b>Registrar retiro</b><small>Retiro express con QR</small></span>
          </Link>
          <Link href="/cultivo" className={s.atajo} style={{ "--c": "#a98bf0" } as CSSProperties}>
            <Icono nombre="cultivo" size={18} /><span><b>Salas en vivo</b><small>Sensores y equipos</small></span>
          </Link>
          <Link href="/asistente" className={s.atajo} style={{ "--c": "#5ec8e8" } as CSSProperties}>
            <Icono nombre="asistente" size={18} /><span><b>Preguntarle a la IA</b><small>&ldquo;¿Quiénes deben la cuota?&rdquo;</small></span>
          </Link>
          <a href="/socio" target="_blank" rel="noreferrer" className={s.atajo} style={{ "--c": "#f28ab8" } as CSSProperties}>
            <Icono nombre="socio" size={18} /><span><b>App del socio</b><small>Se abre en otra pestaña</small></span>
          </a>
        </div>
      </section>

      {/* ---------- Indicadores ---------- */}
      <div className={s.kpis}>
        <Kpi i={0} href="/socios" icono="socios" color="#96e4c0" label="Socios activos"
          valor={<Contador value={socios.length} />}
          sub={<>{deudores} con cuota pendiente</>}
          extra={<AreaSpark values={sociosPorMes} color="#96e4c0" id="k-socios" height={34} />} />
        <Kpi i={1} href="/dispensa" icono="dispensa" color="#5ec8e8" label="Stock disponible"
          valor={<Contador value={stockTot} suf=" g" />}
          sub={<>{GENETICAS_DISPONIBLES.length} genéticas · {cuarentena} lote en cuarentena</>}
          extra={
            <span className={s.barras}>
              {GENETICAS_DISPONIBLES.map((g) => (
                <i key={g.id} title={`${g.nombre}: ${stock[g.id]} g`} style={{ height: `${Math.max(8, Math.round((stock[g.id] / maxStock) * 100))}%`, background: g.color }} />
              ))}
            </span>
          } />
        <Kpi i={2} href="/dispensa" icono="trazabilidad" color="#a98bf0" label="Retiros hoy"
          valor={<Contador value={hoy.length} />}
          sub={<>{hoy.reduce((a, r) => a + r.gramos, 0)} g · promedio diario {fmt(promedio, 1)}</>}
          extra={<AreaSpark values={retirosPorDia} color="#a98bf0" id="k-retiros" height={34} />} />
        <Kpi i={3} href="/cultivo" icono="cultivo" color={enAlerta ? "#f2c25e" : "#96e4c0"} label="Salas monitoreadas"
          valor={<Contador value={salas.length} />}
          sub={enAlerta ? <><span className="warn-text">{enAlerta} con alerta</span> · {salas.length} Controladores H conectados</> : `Todas en rango · ${salas.length} Controladores H conectados`}
          extra={
            <span className={s.salasMini}>
              {salas.map((x) => (
                <span key={x.id} className={salaEnAlerta(x) ? s.miniWarn : s.miniOk} title={`${x.nombre}: ${x.t.toFixed(1)} °C, ${x.h}%`}>
                  {x.nombre.split(" · ")[0].replace("Sala ", "S")}
                </span>
              ))}
            </span>
          } />
      </div>

      {/* ---------- Atención + elegidos + retiros ---------- */}
      <div className={s.fila}>
        <Atencion />
        <div className={s.columna}>
          <div className={`card ${s.panel}`}>
            <div className={s.panelHead}>
              <h2>Lo más elegido</h2>
              <div className={s.filtros} style={{ margin: 0 }}>
                <button type="button" className={`${s.filtro} ${periodo === "mes" ? s.filtroOn : ""}`} onClick={() => setPeriodo("mes")}>Noviembre</button>
                <button type="button" className={`${s.filtro} ${periodo === "90" ? s.filtroOn : ""}`} onClick={() => setPeriodo("90")}>90 días</button>
              </div>
            </div>
            <Dona key={periodo} data={porGen} />
          </div>
          <RetirosVivos />
        </div>
      </div>

      {/* ---------- Salas ---------- */}
      <div className={s.salas}>
        {salas.map((x, i) => (
          <SalaViva key={x.id} sala={x} hist={historial[x.id]?.h ?? []} i={i} />
        ))}
      </div>

      {/* ---------- Informe + actividad ---------- */}
      <div className={s.fila2}>
        <Informe partes={partes} />
        <Actividad />
      </div>
    </div>
  );
}
