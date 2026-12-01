"use client";

// Tablero de la TV de la oficina, armado como el muro de boxes de una carrera:
// arriba la hora y los tiempos del club (instrumentos que ruedan y se llenan
// como el bidón); al medio las salas con su bandera (verde en rango, amarilla
// fuera de rango) y la marcha en la que van, los retiros del día como vueltas
// (con el tiempo desde la anterior y la última resaltada) y las alertas como
// banderas grandes; abajo el zócalo de transmisión con las novedades que corren.
// Todo sale del store en vivo: los sensores se mueven solos y un retiro hecho
// en la dispensa aparece acá.

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Bandera, CajaCambios, marchaDeSala, type TipoBandera } from "@/components/carrera";
import { BarraLiquida, Liquido, Odometro } from "@/components/marca2/Instrumentos";
import { Ola } from "@/components/marca2/Ola";
import { Ticker, type Noticia } from "@/components/pantallas/Ticker";
import { IdeaTag, Spark } from "@/components/ui";
import { CUOTA_MENSUAL, GEN, GENETICAS_DISPONIBLES, enRango, type GeneticaId } from "@/lib/data";
import { MES_ACTUAL, MES_ANTERIOR, UMBRAL_STOCK, costoPorGramo } from "@/lib/data/operacion";
import { HOY, HOY_LARGO, dias, fmt, money } from "@/lib/format";
import { salaEnAlerta, useStore } from "@/lib/store";
import t from "./tv.module.css";

gsap.registerPlugin(useGSAP);

const COSTO = costoPorGramo(MES_ACTUAL);
const COSTO_OCT = costoPorGramo(MES_ANTERIOR).promedio;
const BAJA = ((COSTO_OCT - COSTO.promedio) / COSTO_OCT) * 100;

// Los mismos códigos que llevan los lotes (L-2610-GG, L-2609-NL…).
const CODIGO: Record<GeneticaId, string> = { gorilla: "GG", amnesia: "AH", northern: "NL", bluedream: "BD", critical: "CR", purple: "PP" };
const BANDERA_TONO: Record<"warn" | "crit" | "info", TipoBandera> = { warn: "amarilla", crit: "roja", info: "azul" };
const VUELTAS_A_LA_VISTA = 5;

const minutos = (h: string) => {
  const [a, b] = h.split(":").map(Number);
  return a * 60 + b;
};
const intervalo = (m: number) => (m < 60 ? `+${m} min` : `+${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`);

function RelojVivo() {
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
    <div className={t.reloj} aria-live="off">
      <b>{hora ?? "--:--:--"}</b>
      <small>{HOY_LARGO}</small>
    </div>
  );
}

export default function TableroTV() {
  const { socios, retiros, stock, salas, lotes, historial, eventos } = useStore();
  const raiz = useRef<HTMLDivElement>(null);

  // Entrada del muro: la cabecera llega inclinada a 15° y se endereza, después los paneles.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.timeline({ defaults: { ease: "power3.out" } })
          .from(`.${t.cab} > *`, { x: -30, skewX: -12, opacity: 0, stagger: 0.08, duration: 0.55 })
          .from("[data-entra]", { y: 22, opacity: 0, stagger: 0.06, duration: 0.5 }, "-=0.3");
      });
      return () => mm.revert();
    },
    { scope: raiz },
  );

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
  const salasConBandera = salas.filter(salaEnAlerta).length;

  const alertas: { tono: "warn" | "crit" | "info"; titulo: string; detalle: string }[] = [
    ...salas.filter(salaEnAlerta).map((s) => ({ tono: "warn" as const, titulo: `${s.nombre.split(" · ")[0]} fuera de rango`, detalle: `${fmt(s.t, 1)} °C · ${s.h}% de humedad. Las reglas automáticas ya actúan.` })),
    ...cuarentena.map((l) => ({ tono: "crit" as const, titulo: `Lote ${l.id} en cuarentena`, detalle: `${l.stock} g de ${GEN[l.gen].nombre} retenidos hasta el análisis.` })),
    ...bajos.map((g) => ({ tono: "warn" as const, titulo: `${g.nombre} bajo el mínimo`, detalle: `Quedan ${stock[g.id]} g (mínimo ${UMBRAL_STOCK[g.id]} g).` })),
    ...(vencen7.length ? [{ tono: "info" as const, titulo: `${vencen7.length} REPROCANN vencen esta semana`, detalle: vencen7.map((s) => s.nombre).join(", ") }] : []),
  ];
  const ultEvento = eventos.find((e) => e.nivel === "warn" || e.nivel === "crit");

  // Retiros de hoy como vueltas: numeradas en orden de hora, con el tiempo desde la anterior.
  const vueltas = [...hoy]
    .sort((a, b) => a.hora.localeCompare(b.hora))
    .map((r, k, arr) => ({ r, n: k + 1, desde: k ? minutos(r.hora) - minutos(arr[k - 1].hora) : null }));
  const ultimas = [...vueltas].reverse().slice(0, VUELTAS_A_LA_VISTA);
  const ultimo = ultimas[0]?.r;

  // Zócalo: alertas con su bandera, stock por genética, cuotas, REPROCANN y lo último que pasó.
  const noticias: Noticia[] = [
    ...alertas.map((a) => ({ id: `a-${a.titulo}`, bandera: BANDERA_TONO[a.tono], texto: a.titulo })),
    ...(ultimo ? [{ id: "ultimo", bandera: "cuadros" as const, texto: `Último retiro ${ultimo.hora}: ${ultimo.gramos} g de ${GEN[ultimo.gen].nombre}` }] : []),
    ...GENETICAS_DISPONIBLES.map((g) => ({
      id: `s-${g.id}`, color: g.color,
      texto: `${g.nombre}: ${fmt(stock[g.id])} g en stock${stock[g.id] < UMBRAL_STOCK[g.id] ? " · bajo el mínimo" : ""}`,
    })),
    { id: "cuotas", texto: `${deudores.length} cuotas pendientes · ${money(deuda)} a cobrar · reintento automático el 1/12` },
    { id: "reprocann", texto: `${vencen30} REPROCANN vencen en los próximos 30 días` },
    ...(ultEvento ? [{ id: "evento", texto: `Último aviso automático ${ultEvento.hora}: ${ultEvento.mensaje}` }] : []),
    { id: "costo", texto: `Costo por gramo de noviembre: ${money(COSTO.promedio)} (octubre ${money(COSTO_OCT)})` },
    { id: "auto", texto: "Se actualiza solo: sensores cada pocos segundos, retiros y cuotas al instante." },
  ];

  return (
    <div ref={raiz} className={`${t.tv} oscuro oscuro-pagina`}>
      <div className={t.cuerpo}>
        <header className={t.cab}>
          <div className={t.marca}>
            <Image src="/marca/holistic-logo-blanco.png" alt="Holistic" width={2000} height={408} sizes="(max-width: 760px) 120px, 190px" className={t.logo} />
            <div className={t.marcaTxt}>
              <b>Tablero del club</b>
              <small>Oficina · datos de ejemplo</small>
            </div>
          </div>
          <span className={t.vivo}><i />En vivo</span>
          <RelojVivo />
        </header>

        {/* ---------- Tiempos del club ---------- */}
        <section className={t.tiempos} aria-label="Indicadores principales">
          <div className={t.tile} data-entra>
            <div className={t.lab}>Socios activos</div>
            <b className={`numero ${t.big}`}><Odometro valor={socios.length} /></b>
            <div className={t.sub}>{alDia} al día con la cuota</div>
            <div className={t.mini}>
              <div className={t.r}><span>Cupo del mes usado</span><b>{Math.round((cupoUsado / cupoTotal) * 100)}%</b></div>
              <BarraLiquida valor={cupoUsado / cupoTotal} color="var(--celeste)" titulo="Cupo del mes usado" alto={12} />
              <div className={t.r}><span>REPROCANN por vencer (30 días)</span><b>{vencen30}</b></div>
            </div>
          </div>

          <div className={t.tile} data-entra>
            <div className={t.lab}>Stock disponible</div>
            <b className={`numero ${t.big}`}><Odometro valor={stockTot} suf="g" /></b>
            <div className={t.stockLiq}>
              <Liquido
                alto={58}
                items={GENETICAS_DISPONIBLES.map((g) => ({ id: g.id, valor: stock[g.id] / maxStock, color: g.color, titulo: `${g.nombre}: ${fmt(stock[g.id])} g` }))}
              />
              {/* La línea punteada es el mínimo de cada genética, como la marca de nivel del bidón */}
              <div className={t.minimos} aria-hidden="true">
                {GENETICAS_DISPONIBLES.map((g) => (
                  <span key={g.id}><i style={{ bottom: `${Math.round(Math.min(1, UMBRAL_STOCK[g.id] / maxStock) * 100)}%` }} /></span>
                ))}
              </div>
            </div>
            <div className={t.stockRot}>
              {GENETICAS_DISPONIBLES.map((g) => (
                <span key={g.id} className={stock[g.id] < UMBRAL_STOCK[g.id] ? t.warnTxt : undefined} title={g.nombre}>
                  <b>{CODIGO[g.id]}</b>{fmt(stock[g.id])}
                </span>
              ))}
            </div>
          </div>

          <div className={t.tile} data-entra>
            <div className={t.lab}>Cuotas pendientes</div>
            <b className={`numero ${t.big}`} style={{ color: deudores.length ? "var(--warn)" : "var(--ok)" }}><Odometro valor={deudores.length} /></b>
            <div className={t.sub}>{money(deuda)} a cobrar · reintento automático el 1/12</div>
            <div className={t.mini}>
              <div className={t.r}><span>Al día</span><b>{Math.round((alDia / (socios.length || 1)) * 100)}%</b></div>
              <BarraLiquida valor={alDia / (socios.length || 1)} color="var(--verde)" titulo="Socios al día con la cuota" alto={12} />
              <div className={t.r}><span>Deben 2 meses</span><b>{deudores.filter((s) => s.cuota === "Debe 2 meses").length}</b></div>
            </div>
          </div>

          <div className={t.tile} data-entra>
            <div className={t.lab}>Costo por gramo · noviembre</div>
            <b className={`numero ${t.big}`}><span className={t.pesos}>$</span><Odometro valor={Math.round(COSTO.promedio)} /></b>
            <div className={t.sub}>
              promedio, con luz, insumos, sueldos y alquiler · octubre {money(COSTO_OCT)}{" "}
              <span style={{ color: BAJA >= 0 ? "var(--ok)" : "var(--warn)" }}>{BAJA >= 0 ? "▼" : "▲"} {fmt(Math.abs(BAJA), 1)}%</span>
            </div>
            <div className={t.costos} role="group" aria-label="Costo por gramo de cada genética">
              {[...COSTO.filas]
                .sort((a, b) => b.porGramo - a.porGramo)
                .map((f) => (
                  <span key={f.gen} title={GEN[f.gen].nombre} style={{ "--c": GEN[f.gen].color } as CSSProperties}>
                    <b>{CODIGO[f.gen]}</b>
                    {money(f.porGramo)}
                  </span>
                ))}
            </div>
          </div>
        </section>

        {/* ---------- El muro: salas, vueltas y banderas ---------- */}
        <div className={t.muro}>
          <section className={`${t.panel} ${t.salasP}`} data-entra aria-label="Salas, sensores en vivo">
            <div className={t.panelCab}>
              <h2>Salas · sensores en vivo</h2>
              <span>{salasConBandera ? `${salasConBandera} con bandera amarilla` : "Todas en rango"}</span>
            </div>
            <div className={t.salas}>
              {salas.map((s) => {
                const alerta = salaEnAlerta(s);
                const hOk = enRango(s.h, s.obj.h);
                const tOk = enRango(s.t, s.obj.t);
                return (
                  <article key={s.id} className={`${t.sala} ${alerta ? t.salaAlerta : ""}`}>
                    <div className={t.salaTop}>
                      <div className={t.bandera} data-tipo={alerta ? "amarilla" : "verde"}>
                        <span className={t.mastil}><Bandera tipo={alerta ? "amarilla" : "verde"} className={t.banderaIco} /></span>
                        <b>{alerta ? "Alerta" : "En rango"}</b>
                        {/* El paño termina en la ola: flamea solo si la sala está en alerta */}
                        <Ola className={t.pano} color="currentColor" respira={alerta} />
                      </div>
                      <span className={t.caja}><CajaCambios marcha={marchaDeSala(s)} size={50} /></span>
                    </div>
                    <div className={t.salaCuerpo}>
                      <h3 className={t.salaNom}>{s.nombre}</h3>
                      <div className={t.sensores}>
                        <span className={tOk ? undefined : t.warnTxt}>{fmt(s.t, 1)}<em>°C</em></span>
                        <span className={hOk ? undefined : t.warnTxt}>{s.h}<em>% HR</em></span>
                        <span>{s.co2}<em>ppm</em></span>
                      </div>
                      <Spark values={historial[s.id]?.h ?? []} color={hOk ? "#5ec8e8" : "#f2c25e"} band={s.obj.h} height={30} />
                      <div className={t.salaDet}>{s.detalleEtapa} · humedad objetivo {s.obj.h[0]} a {s.obj.h[1]}%</div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className={`${t.panel} ${t.vueltasP}`} data-entra aria-label="Retiros de hoy">
            <div className={t.panelCab}>
              <h2>Retiros de hoy · vueltas</h2>
              <span>{gHoy} g a {sociosHoy} {sociosHoy === 1 ? "socio" : "socios"}</span>
            </div>
            <div className={t.vueltasTop}>
              <b className={`numero ${t.big}`}><Odometro valor={hoy.length} /></b>
              <span className={t.sub}>{hoy.length === 1 ? "vuelta" : "vueltas"} en el día<br />{fmt(gHoy)} g dispensados</span>
            </div>
            <div className={t.vCols} aria-hidden="true"><span>Vuelta</span><span>Hora</span><span>Genética</span><span>Gramos</span></div>
            <ol className={t.vueltas}>
              <AnimatePresence initial={false}>
                {ultimas.map((x, k) => (
                  <motion.li
                    key={x.r.id}
                    layout
                    initial={{ opacity: 0, x: -24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
                    className={`${t.vuelta} ${k === 0 ? t.ultima : ""}`}
                    style={{ "--c": GEN[x.r.gen].color } as CSSProperties}
                  >
                    <span className={t.vN}>V{x.n}</span>
                    <span className={t.vHora}>{x.r.hora}</span>
                    <span className={t.vGen}><i /><span>{GEN[x.r.gen].nombre}</span></span>
                    <span className={t.vG}>{x.r.gramos} g</span>
                    <span className={t.vDesde}>{x.desde === null ? "Primera del día" : `${intervalo(x.desde)} desde la anterior`}</span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>
            {hoy.length === 0 && <p className={t.sub}>Todavía no hubo retiros hoy.</p>}
            {vueltas.length > ultimas.length && <p className={t.mas}>Y {vueltas.length - ultimas.length} vueltas más en el día.</p>}
          </section>

          <section className={`${t.panel} ${t.banderasP}`} data-entra aria-label="Alertas">
            <div className={t.panelCab}>
              <h2>Alertas</h2>
              <b className={`numero ${t.cuenta}`} style={{ color: alertas.length ? "var(--warn)" : "var(--ok)" }}>{alertas.length}</b>
            </div>
            {alertas.length === 0 ? (
              <div className={t.enOrden}>
                <Bandera tipo="verde" className={t.alertaBandera} />
                <b>Todo en orden.</b>
              </div>
            ) : (
              <ul className={t.alertas}>
                {alertas.slice(0, 5).map((a) => (
                  <li key={`${a.tono}-${a.titulo}`} className={t.alerta} data-tono={a.tono}>
                    <Bandera tipo={BANDERA_TONO[a.tono]} className={t.alertaBandera} />
                    <div>
                      <b>{a.titulo}</b>
                      <span title={a.detalle}>{a.detalle}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <Ticker
        segundos={Math.max(45, noticias.length * 8)}
        rotulo={<><Bandera tipo="cuadros" /><span>Novedades</span></>}
        noticias={noticias}
        extra={<>Club Holistic · prototipo con datos de ejemplo <IdeaTag>Tablero de indicadores en la TV</IdeaTag></>}
      />
    </div>
  );
}
