"use client";

// Tablero de indicadores para la TV de la oficina. Todo sale del store en vivo:
// los sensores se mueven solos y un retiro hecho en la dispensa aparece acá.

import { useEffect, useState } from "react";
import { CUOTA_MENSUAL, GEN, GENETICAS_DISPONIBLES, enRango } from "@/lib/data";
import { MES_ACTUAL, MES_ANTERIOR, UMBRAL_STOCK, costoPorGramo } from "@/lib/data/operacion";
import { HOY, HOY_LARGO, dias, fmt, money } from "@/lib/format";
import { salaEnAlerta, useStore } from "@/lib/store";
import { Bar, IdeaTag, Spark } from "@/components/ui";
import { LogoHolistic3D } from "@/components/LogoHolistic3D";
import t from "./tv.module.css";

const COSTO = costoPorGramo(MES_ACTUAL);
const COSTO_OCT = costoPorGramo(MES_ANTERIOR).promedio;

function Reloj() {
  const [hora, setHora] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setHora([d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":"));
    };
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  return (
    <div className={t.clock} aria-live="off">
      {hora ?? "--:--:--"}
      <small>{HOY_LARGO}</small>
    </div>
  );
}

export default function TableroTV() {
  const { socios, retiros, stock, salas, lotes, historial, eventos } = useStore();

  const hoy = retiros.filter((r) => r.fecha === HOY && !r.anulado);
  const gHoy = hoy.reduce((a, r) => a + r.gramos, 0);
  const sociosHoy = new Set(hoy.map((r) => r.socio)).size;
  const stockTot = Object.values(stock).reduce((a, b) => a + b, 0);
  const maxStock = Math.max(...GENETICAS_DISPONIBLES.map((g) => stock[g.id]), 1);
  const deudores = socios.filter((s) => s.cuota !== "Al día");
  const deuda = deudores.reduce((a, s) => a + (s.cuota === "Debe 2 meses" ? 2 : 1) * CUOTA_MENSUAL, 0);
  const alDia = socios.length - deudores.length;
  const cuarentena = lotes.filter((l) => l.estado === "Cuarentena");
  const bajos = GENETICAS_DISPONIBLES.filter((g) => stock[g.id] < UMBRAL_STOCK[g.id]);
  const vencen7 = socios.filter((s) => dias(s.vence) >= 0 && dias(s.vence) <= 7);
  const vencen30 = socios.filter((s) => dias(s.vence) >= 0 && dias(s.vence) <= 30).length;
  const cupoTotal = socios.reduce((a, s) => a + s.cupo, 0) || 1;
  const cupoUsado = socios.reduce((a, s) => a + s.usado, 0);

  const alertas: { tono: "warn" | "crit" | "info"; titulo: string; detalle: string }[] = [
    ...salas.filter(salaEnAlerta).map((s) => ({ tono: "warn" as const, titulo: `${s.nombre.split(" · ")[0]} fuera de rango`, detalle: `${s.t.toFixed(1)} °C · ${s.h}% de humedad. Las reglas automáticas ya actúan.` })),
    ...cuarentena.map((l) => ({ tono: "crit" as const, titulo: `Lote ${l.id} en cuarentena`, detalle: `${l.stock} g de ${GEN[l.gen].nombre} retenidos hasta el análisis.` })),
    ...bajos.map((g) => ({ tono: "warn" as const, titulo: `${g.nombre} bajo el mínimo`, detalle: `Quedan ${stock[g.id]} g (mínimo ${UMBRAL_STOCK[g.id]} g).` })),
    ...(vencen7.length ? [{ tono: "info" as const, titulo: `${vencen7.length} REPROCANN vencen esta semana`, detalle: vencen7.map((s) => s.nombre).join(", ") }] : []),
  ];
  const ultEvento = eventos.find((e) => e.nivel === "warn" || e.nivel === "crit");

  return (
    <div className={t.tv}>
      <header className={t.head}>
        <div className={t.brand}>
          Tablero del club
          <small>OFICINA · DATOS DE EJEMPLO</small>
          <span className={t.live}><i />EN VIVO</span>
        </div>
        {/* El logo 3D animado de la marca, grande y al centro */}
        <LogoHolistic3D variante="grafito" className={t.logo} />
        <Reloj />
      </header>

      <section className={t.grid4} aria-label="Indicadores principales">
        <div className={t.tile}>
          <div className={t.lab}>Socios activos</div>
          <div className={t.big}>{socios.length}</div>
          <div className={t.sub}>{alDia} al día con la cuota</div>
          <div className={t.mini}>
            <div className={t.r}><span>Cupo del mes usado</span><b>{Math.round((cupoUsado / cupoTotal) * 100)}%</b></div>
            <Bar value={cupoUsado} max={cupoTotal} color="var(--celeste)" />
            <div className={t.r}><span>REPROCANN por vencer (30 días)</span><b>{vencen30}</b></div>
          </div>
        </div>
        <div className={t.tile}>
          <div className={t.lab}>Retiros de hoy</div>
          <div className={t.big}>{hoy.length}</div>
          <div className={t.sub}>{gHoy} g a {sociosHoy} {sociosHoy === 1 ? "socio" : "socios"}</div>
          <div className={t.mini}>
            {hoy.slice(0, 4).map((r) => (
              <div key={r.id} className={t.r}><span>{r.hora}</span><span><span className="swatch" style={{ background: GEN[r.gen].color }} />{r.gramos} g {GEN[r.gen].nombre}</span></div>
            ))}
          </div>
        </div>
        <div className={t.tile}>
          <div className={t.lab}>Stock disponible</div>
          <div className={t.big}>{fmt(stockTot)}<span style={{ fontSize: "0.4em" }}> g</span></div>
          <div className={t.genBars}>
            {GENETICAS_DISPONIBLES.map((g) => (
              <div key={g.id} className={t.genRow}>
                <span style={{ whiteSpace: "nowrap" }}><span className="swatch" style={{ background: g.color }} />{g.nombre}</span>
                <span className={t.track}><i style={{ width: `${(stock[g.id] / maxStock) * 100}%`, background: g.color }} /></span>
                <b className={stock[g.id] < UMBRAL_STOCK[g.id] ? t.warnTxt : undefined}>{fmt(stock[g.id])} g</b>
              </div>
            ))}
          </div>
        </div>
        <div className={t.tile}>
          <div className={t.lab}>Cuotas pendientes</div>
          <div className={t.big} style={{ color: deudores.length ? "var(--warn)" : "var(--ok)" }}>{deudores.length}</div>
          <div className={t.sub}>{money(deuda)} a cobrar · reintento automático el 1/12</div>
          <div className={t.mini}>
            <div className={t.r}><span>Al día</span><b>{Math.round((alDia / socios.length) * 100)}%</b></div>
            <Bar value={alDia} max={socios.length} color="var(--verde)" />
            <div className={t.r}><span>Deben 2 meses</span><b>{deudores.filter((s) => s.cuota === "Debe 2 meses").length}</b></div>
          </div>
        </div>
      </section>

      <section className={t.grid3}>
        <div className={t.tile}>
          <div className={t.lab}>Salas · sensores en vivo</div>
          <div className={t.salas}>
            {salas.map((s) => {
              const alerta = salaEnAlerta(s);
              const hOk = enRango(s.h, s.obj.h);
              return (
                <div key={s.id} className={`${t.sala} ${alerta ? t.salaAlerta : ""}`}>
                  <div className={t.salaHead}>
                    <span className={t.salaNom}>{s.nombre}</span>
                    <span className={`pill ${alerta ? "warn" : "ok"}`}>{alerta ? "⚠ Alerta" : "✓ Normal"}</span>
                  </div>
                  <div className={t.sensores}>
                    <span>{s.t.toFixed(1)}<em>°C</em></span>
                    <span className={hOk ? undefined : t.warnTxt}>{s.h}<em>% HR</em></span>
                    <span>{s.co2}<em>ppm</em></span>
                  </div>
                  <Spark values={historial[s.id]?.h ?? []} color={hOk ? "#5ec8e8" : "#f2c25e"} band={s.obj.h} height={34} />
                  <div className="tiny muted">{s.detalleEtapa} · humedad objetivo {s.obj.h[0]} a {s.obj.h[1]}%</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={t.tile}>
          <div className={t.lab}>Alertas</div>
          <div className={t.mid} style={{ color: alertas.length ? "var(--warn)" : "var(--ok)", marginTop: 6 }}>{alertas.length}</div>
          <div className={t.alertas}>
            {alertas.length === 0 && <div className={t.sub}>Todo en orden.</div>}
            {alertas.slice(0, 5).map((a, i) => (
              <div key={i} className={`${t.alerta} ${a.tono === "crit" ? t.crit : a.tono === "info" ? t.info : ""}`}>
                <span className={t.ico} style={{ color: a.tono === "crit" ? "var(--crit)" : a.tono === "info" ? "var(--info)" : "var(--warn)" }}>{a.tono === "info" ? "i" : "!"}</span>
                <div style={{ minWidth: 0 }}>
                  <b>{a.titulo}</b>
                  <span>{a.detalle}</span>
                </div>
              </div>
            ))}
          </div>
          {ultEvento && <div className="tiny muted" style={{ marginTop: 10 }}>Último aviso automático {ultEvento.hora}: {ultEvento.mensaje}</div>}
        </div>

        <div className={t.tile}>
          <div className={t.lab}>Costo por gramo · noviembre</div>
          <div className={t.mid} style={{ marginTop: 6 }}>{money(COSTO.promedio)}</div>
          <div className={t.sub}>promedio, con luz, insumos, sueldos y alquiler · octubre {money(COSTO_OCT)} <span style={{ color: "var(--ok)" }}>▼ {fmt(((COSTO_OCT - COSTO.promedio) / COSTO_OCT) * 100, 1)}%</span></div>
          <div className={t.genBars} style={{ marginTop: 14 }}>
            {[...COSTO.filas].sort((a, b) => b.porGramo - a.porGramo).map((f) => (
              <div key={f.gen} className={t.genRow}>
                <span style={{ whiteSpace: "nowrap" }}><span className="swatch" style={{ background: GEN[f.gen].color }} />{GEN[f.gen].nombre}</span>
                <span className={t.track}><i style={{ width: `${(f.porGramo / 2200) * 100}%`, background: GEN[f.gen].color }} /></span>
                <b>{money(f.porGramo)}</b>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className={t.foot}>
        <span>Se actualiza solo: sensores cada pocos segundos, retiros y cuotas al instante.</span>
        <span className="row" style={{ gap: 10 }}>
          <span>Club Holistic · prototipo con datos de ejemplo</span>
          <IdeaTag>Tablero de indicadores en la TV</IdeaTag>
        </span>
      </footer>
    </div>
  );
}
