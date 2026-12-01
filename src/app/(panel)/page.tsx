"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Bandera, marchaDeSala, type Marcha } from "@/components/carrera";
import { Atencion } from "@/components/inicio/Atencion";
import { Actividad, Informe, Podio, RetirosVivos, SalaViva, Saludo } from "@/components/inicio/Paneles";
import { Liquido, Odometro, Reloj } from "@/components/marca2/Instrumentos";
import { Ola } from "@/components/marca2/Ola";
import { PanelFoto, type LineaFoto } from "@/components/marca2/PanelFoto";
import { Semaforo } from "@/components/ui";
import { FINANZAS_MESES, GEN, GENETICAS_DISPONIBLES, PROYECCION, totalGastos, vpd } from "@/lib/data";
import { FOTOS } from "@/lib/fotos";
import { HOY, fmt, money, sumarDias } from "@/lib/format";
import { salaEnAlerta, useStore } from "@/lib/store";
import s from "./inicio.module.css";

// Cuatro colores de línea = cuatro partes del plan (punto muerto: el verde de la etiqueta).
const LINEA_DE_MARCHA: Record<Marcha, LineaFoto> = { 0: "etiqueta", 1: "verde", 2: "celeste", 3: "violeta", 4: "rosa" };

/* Un instrumento del tablero: rótulo, número de odómetro, su indicador y el detalle. */
function Instrumento({ href, rotulo, valor, indicador, detalle, i }: { href: string; rotulo: ReactNode; valor: ReactNode; indicador: ReactNode; detalle: ReactNode; i: number }) {
  return (
    <Link href={href} className={s.instr} style={{ animationDelay: `${150 + i * 70}ms` }}>
      <span className={`rotulo ${s.instrRot}`}>{rotulo}<span className={s.instrIr} aria-hidden="true">→</span></span>
      <span className={s.instrCuerpo}>
        <span className={`numero ${s.instrVal}`}>{valor}</span>
        <span className={s.instrInd}>{indicador}</span>
      </span>
      <span className={s.instrDet}>{detalle}</span>
    </Link>
  );
}

export default function Inicio() {
  const { socios, retiros, salas, lotes, stock, historial, usuario } = useStore();
  const [periodo, setPeriodo] = useState<"mes" | "90">("mes");

  const validos = retiros.filter((r) => !r.anulado);
  const hoy = validos.filter((r) => r.fecha === HOY);
  const deudores = socios.filter((x) => x.cuota !== "Al día").length;
  const alDia = socios.length - deudores;
  const enAlerta = salas.filter(salaEnAlerta).length;
  const stockTot = Object.values(stock).reduce((a, b) => a + b, 0);
  const cuarentena = lotes.filter((l) => l.estado === "Cuarentena").length;

  // Retiros: hoy contra el promedio de los últimos 13 días
  const dias14 = Array.from({ length: 14 }, (_, k) => sumarDias(HOY, k - 13));
  const retirosPorDia = dias14.map((d) => validos.filter((r) => r.fecha === d).length);
  const promedio = retirosPorDia.slice(0, 13).reduce((a, b) => a + b, 0) / 13;
  const maxStock = Math.max(...GENETICAS_DISPONIBLES.map((g) => stock[g.id]), 1);

  // Podio: noviembre o últimos 90 días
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
  const s1 = salas[0];

  return (
    <div className={s.inicio}>
      {/* ---------- La etiqueta grande: foto de sala en duotono | saludo, separados por la ola ---------- */}
      <section className={s.cabecera}>
        {/* La foto toma el color de la parte del plan en la que va la sala (Parte 3 = violeta) */}
        <PanelFoto foto={FOTOS.salaLed} linea={LINEA_DE_MARCHA[marchaDeSala(s1)]} sizes="(max-width: 1060px) 100vw, 600px" priority enfoque="50% 40%" className={s.foto}>
          <span className={`rotulo ${s.fotoRot}`}><span className={s.vivo} />En vivo · {s1.nombre}</span>
          <span className={s.telemetria} aria-label={`${s1.nombre}: ${fmt(s1.t, 1)} grados, ${s1.h}% de humedad, CO2 ${s1.co2} ppm`}>
            <span><small>Temp</small>{fmt(s1.t, 1)} °C</span>
            <span className={salaEnAlerta(s1) ? s.alto : ""}><small>HR</small>{s1.h} %</span>
            <span><small>VPD</small>{fmt(vpd(s1.t, s1.h), 2)}</span>
            <span><small>CO₂</small>{s1.co2}</span>
          </span>
          <Ola className={s.ola} color="var(--panel)" />
          <Ola className={s.olaH} sentido="horizontal" color="var(--panel)" />
        </PanelFoto>
        <div className={s.saludoLado}>
          <Saludo nombre={nombre} />
          <Semaforo className={s.semaforo} />
          <p className={s.lead}>
            Hoy van <b>{hoy.length} retiros</b>, {enAlerta ? <b className="warn-text">{enAlerta} {enAlerta === 1 ? "sala con alerta" : "salas con alerta"}</b> : <b>todas las salas en rango</b>} y <b>{deudores} cuotas pendientes</b>. Lo urgente está primero.
          </p>
          <div className={s.accesos}>
            <Link href="/dispensa" className="btn green">Registrar un retiro</Link>
            <Link href="/cultivo" className="btn ghost">Ver las salas</Link>
            <Link href="/asistente" className="btn ghost">Preguntarle al asistente</Link>
            <a href="/socio" target="_blank" rel="noreferrer" className="btn ghost">App del socio ↗</a>
          </div>
        </div>
      </section>

      {/* ---------- Tablero de instrumentos ---------- */}
      <section className={`etq ${s.tablero}`} aria-label="Indicadores del día">
        <Instrumento i={0} href="/socios" rotulo="Socios activos"
          valor={<Odometro valor={socios.length} />}
          indicador={<Reloj valor={alDia / socios.length} zona={[0.85, 1]} etiqueta="Cuotas al día" />}
          detalle={<><b>{Math.round((alDia / socios.length) * 100)} %</b> al día · {deudores} con cuota pendiente</>} />
        <Instrumento i={1} href="/dispensa" rotulo="Stock disponible"
          valor={<Odometro valor={stockTot} suf="g" />}
          indicador={<Liquido alto={48} items={GENETICAS_DISPONIBLES.map((g) => ({ id: g.id, valor: stock[g.id] / maxStock, color: g.color, titulo: `${g.nombre}: ${stock[g.id]} g` }))} />}
          detalle={<>{GENETICAS_DISPONIBLES.length} genéticas · {cuarentena} lote en cuarentena</>} />
        <Instrumento i={2} href="/dispensa" rotulo="Retiros de hoy"
          valor={<Odometro valor={hoy.length} />}
          indicador={<Reloj valor={hoy.length / (promedio * 2)} zona={[0.4, 0.6]} etiqueta="Retiros de hoy contra el promedio" />}
          detalle={<>{hoy.reduce((a, r) => a + r.gramos, 0)} g · promedio diario <b>{fmt(promedio, 1)}</b></>} />
        <Instrumento i={3} href="/cultivo" rotulo="Salas monitoreadas"
          valor={<Odometro valor={salas.length} />}
          indicador={
            <span className={s.salasMini}>
              {salas.map((x) => (
                <span key={x.id} className={salaEnAlerta(x) ? s.miniWarn : s.miniOk} title={`${x.nombre}: ${x.t.toFixed(1)} °C, ${x.h}%`}>
                  <Bandera tipo={salaEnAlerta(x) ? "amarilla" : "verde"} size={13} />
                  {x.nombre.split(" · ")[0].replace("Sala ", "S")}
                </span>
              ))}
            </span>
          }
          detalle={enAlerta ? <span className="warn-text">{enAlerta} con alerta activa</span> : "Todas en rango"} />
      </section>

      {/* ---------- Banderas + podio + retiros ---------- */}
      <div className={s.fila}>
        <Atencion />
        <div className={s.columna}>
          <section className={`etq ${s.panel}`}>
            <div className={s.panelHead}>
              <h2>Podio {periodo === "mes" ? "de noviembre" : "de 90 días"}</h2>
              <div className={s.segmento} role="tablist" aria-label="Período">
                <button type="button" role="tab" aria-selected={periodo === "mes"} className={periodo === "mes" ? s.segOn : ""} onClick={() => setPeriodo("mes")}>Noviembre</button>
                <button type="button" role="tab" aria-selected={periodo === "90"} className={periodo === "90" ? s.segOn : ""} onClick={() => setPeriodo("90")}>90 días</button>
              </div>
            </div>
            <Podio key={periodo} data={porGen} />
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
