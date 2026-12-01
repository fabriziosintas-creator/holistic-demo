"use client";

// Bloques de Finanzas, "un libro de caja con sellos" (no un tablero):
// el marcador del mes (resultado en odómetro sobre la mitad oscura de la
// etiqueta, cortada por la ola), el libro de caja de seis meses con columnas
// mono y barras inclinadas a 15° (la H del isotipo), gastos por categoría,
// costo real por gramo, cuotas con débito automático, gastos con una foto,
// conciliación (lo que cruza se sella), presupuesto por sala, simulador de
// cuota, tablero de la comisión, balance para el contador, fondo de reserva
// (se llena como el bidón) y aportes voluntarios.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Bandera } from "@/components/carrera";
import { SelloMini } from "@/components/gestion/cumplimiento/Sello";
import { BarraLiquida, Odometro } from "@/components/marca2/Instrumentos";
import { Ola } from "@/components/marca2/Ola";
import { IdeaTag, Tabs } from "@/components/ui";
import { CUOTA_MENSUAL, FINANZAS_MESES, GEN, totalGastos, type Socio } from "@/lib/data";
import {
  COLOR_CATEGORIA, FONDO_RESERVA, GASTOS_RECIENTES, MES_ACTUAL, MES_ANTERIOR, MOVIMIENTOS, PRESUPUESTO_SALAS,
  PROYECTOS_APORTE, SOCIOS_QUE_PAGAN, TICKETS_DEMO, costoPorGramo, type Gasto,
} from "@/lib/data/operacion";
import { HOY, fechaDiaMes, fmt, horaAhora, money } from "@/lib/format";
import { useStore } from "@/lib/store";
import f from "./finanzas.module.css";

export const CATEGORIAS_LOCALES = [...Object.keys(COLOR_CATEGORIA), "Gastos bancarios"];
export const colorCategoria = (c: string) => COLOR_CATEGORIA[c] ?? "#5e6661";

const deudaDe = (x: Socio) => (x.cuota === "Debe 2 meses" ? 2 : x.cuota === "Debe 1 mes" ? 1 : 0) * CUOTA_MENSUAL;
export const deudaTotal = (socios: Socio[]) => socios.reduce((a, x) => a + deudaDe(x), 0);

/** Porcentaje redondeado a un decimal (los decimales largos en style rompen la hidratación). */
const ancho = (v: number, max: number) => `${Math.round(Math.max(0, Math.min(1, v / (max || 1))) * 1000) / 10}%`;

function Delta({ actual, anterior, invertir }: { actual: number; anterior: number; invertir?: boolean }) {
  const d = anterior ? ((actual - anterior) / Math.abs(anterior)) * 100 : 0;
  const bueno = invertir ? d <= 0 : d >= 0;
  return <span className={f.delta} style={{ color: Math.abs(d) < 0.05 ? "var(--muted)" : bueno ? "var(--ok)" : "var(--crit)" }}>{d >= 0 ? "▲" : "▼"} {fmt(Math.abs(d), 1)}%</span>;
}

/** Signo de pesos chico, arriba, al lado de un número de odómetro. */
function Pesos({ valor, className }: { valor: number; className?: string }) {
  return (
    <span className={`numero ${f.pesos} ${className ?? ""}`}>
      <span className={f.signo} aria-hidden="true">$</span>
      <Odometro valor={valor} />
    </span>
  );
}

/** Barra inclinada a 15° (la H): pista y nivel en paralelogramo. Opcional: el tope (presupuesto) y una marca (proyección). */
function BarraInclinada({ valor, max, color, tope, marca, marcaColor = "var(--fg)", titulo }: { valor: number; max: number; color: string; tope?: number; marca?: number; marcaColor?: string; titulo: string }) {
  return (
    <span className={f.bInc} role="img" aria-label={titulo}>
      <span className={f.bIncPista} />
      <span className={f.bIncNivel} style={{ width: ancho(valor, max), background: color }} />
      {tope != null && <span className={f.bIncTope} style={{ left: ancho(tope, max) }} />}
      {marca != null && <span className={f.bIncMarca} style={{ left: ancho(marca, max), background: marcaColor }} />}
    </span>
  );
}

/* ---------- Marcador del mes ---------- */
export function MarcadorMes({ gastosExtra }: { gastosExtra: number }) {
  const { socios } = useStore();
  const ingNov = MES_ACTUAL.cuotas + MES_ACTUAL.aportes;
  const ingOct = MES_ANTERIOR.cuotas + MES_ANTERIOR.aportes;
  const gasNov = totalGastos(MES_ACTUAL) + gastosExtra;
  const gasOct = totalGastos(MES_ANTERIOR);
  const res = ingNov - gasNov;
  const resOct = ingOct - gasOct;
  const deudores = socios.filter((x) => x.cuota !== "Al día");
  const ultimo = FINANZAS_MESES.length - 1;
  // Cada mes es una vuelta: el resultado de junio a noviembre, el último en la luz de la línea.
  const vueltas = FINANZAS_MESES.map((m, i) => ({ mes: m.mes, v: m.cuotas + m.aportes - totalGastos(m) - (i === ultimo ? gastosExtra : 0) }));
  const maxV = Math.max(...vueltas.map((x) => Math.abs(x.v)), 1);
  const dRes = resOct ? ((res - resOct) / Math.abs(resOct)) * 100 : 0;

  return (
    <section className={f.marcador} aria-label="Marcador de noviembre">
      <div className={f.marcadorNegro}>
        <span className={`rotulo ${f.marcadorRot}`}>Resultado de noviembre · marcador al {fechaDiaMes(HOY)}</span>
        <Pesos valor={res} className={`${f.marcadorNum} ${res < 0 ? f.negativo : ""}`} />
        <span className={f.marcadorDelta}>{dRes >= 0 ? "▲" : "▼"} {fmt(Math.abs(dRes), 1)}% vs. octubre</span>
        <span className={f.vueltas} role="img" aria-label={`Resultado de cada mes: ${vueltas.map((x) => `${x.mes} ${money(x.v)}`).join(", ")}`}>
          {vueltas.map((x, i) => (
            <span key={x.mes} className={f.vuelta} aria-hidden="true">
              <i
                className={`${i === ultimo ? f.vueltaActual : ""} ${x.v < 0 ? f.vueltaNegativa : ""}`}
                style={{ height: Math.max(4, Math.round((Math.abs(x.v) / maxV) * 30)), animationDelay: `${250 + i * 60}ms` }}
              />
              <small>{x.mes.slice(0, 3)}</small>
            </span>
          ))}
        </span>
        <Ola className={f.ola} color="var(--panel)" />
        <Ola className={f.olaH} sentido="horizontal" color="var(--panel)" />
      </div>

      <div className={f.marcadorCuenta}>
        <div className={f.cuentaCab} aria-hidden="true"><span>Noviembre</span><span>$</span><span>vs. oct.</span></div>
        <dl className={f.cuenta}>
          <div className={f.cuentaFila}><dt>Cuotas sociales</dt><dd>{fmt(MES_ACTUAL.cuotas)}</dd><dd><Delta actual={MES_ACTUAL.cuotas} anterior={MES_ANTERIOR.cuotas} /></dd></div>
          <div className={f.cuentaFila}><dt>Aportes de los socios por retiros</dt><dd>{fmt(MES_ACTUAL.aportes)}</dd><dd><Delta actual={MES_ACTUAL.aportes} anterior={MES_ANTERIOR.aportes} /></dd></div>
          <div className={`${f.cuentaFila} ${f.subtotal}`}><dt>Ingresos</dt><dd>{fmt(ingNov)}</dd><dd><Delta actual={ingNov} anterior={ingOct} /></dd></div>
          <div className={f.cuentaFila}>
            <dt>Gastos{gastosExtra > 0 && <small>incluye {money(gastosExtra)} cargados hoy</small>}</dt>
            <dd>−{fmt(gasNov)}</dd>
            <dd><Delta actual={gasNov} anterior={gasOct} invertir /></dd>
          </div>
          <div className={`${f.cuentaFila} ${f.total}`}><dt>Resultado</dt><dd>{fmt(res)}</dd><dd><Delta actual={res} anterior={resOct} /></dd></div>
        </dl>
        <div className={f.pendientes}>
          <Bandera tipo={deudores.length ? "amarilla" : "verde"} size={16} />
          <span><b>{deudores.length === 1 ? "1 cuota pendiente" : `${deudores.length} cuotas pendientes`}</b> · {money(deudaTotal(socios))} a cobrar</span>
          <a href="#cuotas" className={f.irA}>Ver cuotas →</a>
        </div>
      </div>
    </section>
  );
}

/* ---------- Libro de caja de seis meses ---------- */
type Serie = "entrasale" | "resultado" | "costo";
const SERIES: { id: Serie; label: string }[] = [
  { id: "entrasale", label: "Entra y sale" },
  { id: "resultado", label: "Resultado" },
  { id: "costo", label: "Costo por gramo" },
];
// Tinta con significado: lo que entra en los verdes de la etiqueta, lo que sale en gris tinta.
const C_CUOTAS = "var(--etiqueta)";
const C_APORTES = "var(--verde)";
const C_GASTOS = "var(--muted)";

function Leyenda({ items }: { items: { label: string; color: string }[] }) {
  return (
    <span className={f.leyenda}>
      {items.map((x) => <span key={x.label}><i style={{ background: x.color }} />{x.label}</span>)}
    </span>
  );
}

export function LibroCaja() {
  const [serie, setSerie] = useState<Serie>("entrasale");
  const filas = FINANZAS_MESES.map((m) => {
    const ing = m.cuotas + m.aportes;
    const gas = totalGastos(m);
    return { mes: m.mes, cuotas: m.cuotas, aportes: m.aportes, ing, gas, res: ing - gas, cpg: gas / m.gramos };
  });
  const tot = FINANZAS_MESES.reduce((a, m) => ({ ing: a.ing + m.cuotas + m.aportes, gas: a.gas + totalGastos(m), gramos: a.gramos + m.gramos }), { ing: 0, gas: 0, gramos: 0 });
  const maxIng = Math.max(...filas.map((x) => Math.max(x.ing, x.gas)));
  const maxRes = Math.max(...filas.map((x) => x.res));
  const maxCpg = Math.max(...filas.map((x) => x.cpg));
  const ultimo = filas.length - 1;
  const cpgOct = filas[ultimo - 1].cpg;
  const cpgNov = filas[ultimo].cpg;

  const leyenda = serie === "entrasale"
    ? [{ label: "Cuotas", color: C_CUOTAS }, { label: "Aportes", color: C_APORTES }, { label: "Gastos", color: C_GASTOS }]
    : serie === "resultado" ? [{ label: "Resultado", color: "var(--verde)" }] : [{ label: "Costo por gramo", color: "var(--fg)" }];

  const barras = (x: (typeof filas)[number], i: number): ReactNode => {
    const d = { "--d": `${i * 60}ms` } as CSSProperties;
    if (serie === "entrasale") {
      return (
        <>
          <span className={f.barra} style={{ ...d, width: ancho(x.ing, maxIng) }} title={`Ingresos: ${money(x.ing)} (cuotas ${money(x.cuotas)}, aportes ${money(x.aportes)})`}>
            <i style={{ flex: `${x.cuotas} 0 0`, background: C_CUOTAS }} />
            <i style={{ flex: `${x.aportes} 0 0`, background: C_APORTES }} />
          </span>
          <span className={f.barra} style={{ ...d, width: ancho(x.gas, maxIng) }} title={`Gastos: ${money(x.gas)}`}>
            <i style={{ flex: "1 0 0", background: C_GASTOS }} />
          </span>
        </>
      );
    }
    const v = serie === "resultado" ? x.res : x.cpg;
    const max = serie === "resultado" ? maxRes : maxCpg;
    return (
      <span className={`${f.barra} ${f.barraSola}`} style={{ ...d, width: ancho(v, max) }} title={serie === "resultado" ? `Resultado: ${money(v)}` : `Costo por gramo: ${money(v)}`}>
        <i style={{ flex: "1 0 0", background: serie === "resultado" ? "var(--verde)" : "var(--fg)" }} />
      </span>
    );
  };

  return (
    <section className={`etq ${f.bloque}`}>
      <div className="card-head">
        <h2>Libro de caja</h2>
        <span className="small muted">junio a noviembre · en pesos</span>
      </div>
      <Tabs tabs={SERIES} value={serie} onChange={setSerie} />
      <div className={f.libro} role="table" aria-label="Libro de caja de junio a noviembre, en pesos">
        <div role="rowgroup">
          <div role="row" className={`${f.lFila} ${f.lCab}`}>
            <span role="columnheader" className={f.lMes}>Mes</span>
            <span className={f.lBarras} aria-hidden="true"><Leyenda items={leyenda} /></span>
            <span role="columnheader" className={`${f.lNum} ${f.lIng}`}>Ingresos</span>
            <span role="columnheader" className={`${f.lNum} ${f.lGas}`}>Gastos</span>
            <span role="columnheader" className={`${f.lNum} ${f.lRes}`}>Resultado</span>
            <span role="columnheader" className={`${f.lNum} ${f.lCpg}`}>$/g</span>
          </div>
        </div>
        <div role="rowgroup" key={serie}>
          {filas.map((x, i) => (
            <div key={x.mes} role="row" className={`${f.lFila} ${i === ultimo ? f.lActual : ""}`}>
              <span role="rowheader" className={f.lMes}>{x.mes}</span>
              <span className={f.lBarras} aria-hidden="true">{barras(x, i)}</span>
              <span role="cell" className={`${f.lNum} ${f.lIng}`}>{fmt(x.ing)}</span>
              <span role="cell" className={`${f.lNum} ${f.lGas}`}>{fmt(x.gas)}</span>
              <span role="cell" className={`${f.lNum} ${f.lRes} ok-text`}>{fmt(x.res)}</span>
              <span role="cell" className={`${f.lNum} ${f.lCpg}`}>{fmt(x.cpg)}</span>
            </div>
          ))}
        </div>
        <div role="rowgroup">
          <div role="row" className={`${f.lFila} ${f.lTotal}`}>
            <span role="rowheader" className={f.lMes}>Semestre</span>
            <span className={f.lBarras} aria-hidden="true" />
            <span role="cell" className={`${f.lNum} ${f.lIng}`}>{fmt(tot.ing)}</span>
            <span role="cell" className={`${f.lNum} ${f.lGas}`}>{fmt(tot.gas)}</span>
            <span role="cell" className={`${f.lNum} ${f.lRes} ok-text`}>{fmt(tot.ing - tot.gas)}</span>
            <span role="cell" className={`${f.lNum} ${f.lCpg}`}>{fmt(tot.gas / tot.gramos)}</span>
          </div>
        </div>
      </div>
      <p className="tiny muted" style={{ margin: "10px 0 0" }}>
        {serie === "costo"
          ? `El costo por gramo bajó de ${money(cpgOct)} en octubre a ${money(cpgNov)} en noviembre: se produjo más con casi los mismos gastos fijos.`
          : serie === "resultado"
            ? "El resultado sube mes a mes porque las cuotas y los aportes crecen más rápido que los gastos."
            : "Ingresos = cuotas sociales + aportes de los socios por los retiros. Abajo de cada mes, los gastos totales."}
      </p>
    </section>
  );
}

/* ---------- Gastos por categoría ---------- */
export function GastosCategoria({ extras }: { extras: Gasto[] }) {
  const porCategoria = extras.reduce<Record<string, number>>((acc, g) => ({ ...acc, [g.categoria]: (acc[g.categoria] ?? 0) + g.monto }), { ...MES_ACTUAL.gastos });
  const filas = Object.entries(porCategoria).map(([label, value]) => ({ label, value, color: colorCategoria(label) })).sort((a, b) => b.value - a.value);
  const total = filas.reduce((a, d) => a + d.value, 0);

  return (
    <section className={`card ${f.bloque}`}>
      <div className="card-head">
        <h2>Gastos por categoría</h2>
        <span className="small muted">noviembre</span>
      </div>
      <span className="rotulo">Gastos de noviembre</span>
      <Pesos valor={total} className={f.cifraNum} />
      {/* Una sola tira cortada a 15°: cada tramo, una categoría */}
      <div className={f.tira} role="img" aria-label={`Gastos de noviembre por categoría: ${filas.map((d) => `${d.label} ${Math.round((d.value / total) * 100)}%`).join(", ")}`}>
        {filas.map((d, i) => (
          <i key={d.label} title={`${d.label}: ${money(d.value)}`} style={{ flex: `${d.value} 0 0`, background: d.color, animationDelay: `${i * 50}ms` }} />
        ))}
      </div>
      <div className="tablewrap">
        <table className={f.libroTabla}>
          <thead><tr><th>Categoría</th><th className={f.n}>$</th><th className={f.n}>%</th></tr></thead>
          <tbody>
            {filas.map((d) => (
              <tr key={d.label}>
                <td className={f.ajusta}><span className={f.muestra} style={{ background: d.color }} />{d.label}</td>
                <td className={f.n}>{fmt(d.value)}</td>
                <td className={f.n}>{Math.round((d.value / total) * 100)}%</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td>Total</td><td className={f.n}>{fmt(total)}</td><td className={f.n}>100%</td></tr></tfoot>
        </table>
      </div>
    </section>
  );
}

/* ---------- Costo real por gramo ---------- */
const PARTES = [
  { k: "energia", label: "Energía", color: COLOR_CATEGORIA["Energía eléctrica"] },
  { k: "insumos", label: "Sustratos y fertilizantes", color: COLOR_CATEGORIA["Sustratos y fertilizantes Holistic"] },
  { k: "sueldos", label: "Sueldos", color: COLOR_CATEGORIA["Sueldos y honorarios"] },
  { k: "alquiler", label: "Alquiler", color: COLOR_CATEGORIA.Alquiler },
  { k: "otros", label: "Laboratorio y mantenimiento", color: COLOR_CATEGORIA.Mantenimiento },
] as const;

export function CostoPorGramo() {
  const [mesIdx, setMesIdx] = useState(FINANZAS_MESES.length - 1);
  const mes = FINANZAS_MESES[mesIdx];
  const c = costoPorGramo(mes);
  const max = Math.max(...c.filas.map((x) => x.porGramo));
  const orden = [...c.filas].sort((a, b) => b.porGramo - a.porGramo);

  return (
    <section className={`etq ${f.bloque}`}>
      <div className="card-head">
        <h2>Costo real por gramo</h2>
        <IdeaTag>Costo real por gramo</IdeaTag>
      </div>
      <div className={f.cpgCab}>
        <div style={{ minWidth: 0 }}>
          <span className="rotulo">Promedio de {mes.mes.toLowerCase()}</span>
          <div className={f.cpgLinea}>
            <Pesos valor={Math.round(c.promedio)} className={f.cpgNum} />
            <span className={f.cpgDet}>por gramo · {money(c.total)} de gastos y {fmt(mes.gramos)} g</span>
          </div>
        </div>
        <div className={f.meses} role="group" aria-label="Mes">
          {FINANZAS_MESES.map((m, i) => (
            <button key={m.mes} type="button" className={f.mesBtn} aria-pressed={i === mesIdx} onClick={() => setMesIdx(i)}>{m.mes.slice(0, 3)}</button>
          ))}
        </div>
      </div>

      <div className="grid g2">
        <div className="stack" style={{ minWidth: 0 }}>
          {orden.map((x, i) => (
            <div key={x.gen}>
              <div className="row between nowrap small" style={{ marginBottom: 5, alignItems: "flex-start" }}>
                <span style={{ minWidth: 0 }}><span className={f.muestra} style={{ background: GEN[x.gen].color }} />{GEN[x.gen].nombre} <span className="muted tiny">· {x.plantas} plantas · {GEN[x.gen].semanasFlora} sem. de flora</span></span>
                <b className="mono">{money(x.porGramo)}</b>
              </div>
              <div key={mesIdx} className={f.partes} style={{ width: ancho(x.porGramo, max), animationDelay: `${i * 70}ms` }}>
                {PARTES.map((p) => (
                  <i key={p.k} title={`${p.label}: ${money(x[p.k] / x.gramos)} por gramo`} style={{ flex: `${x[p.k]} 0 0`, background: p.color }} />
                ))}
              </div>
            </div>
          ))}
          <Leyenda items={PARTES.map((p) => ({ label: p.label, color: p.color }))} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="tablewrap">
            <table className={f.libroTabla}>
              <thead><tr><th>Genética</th><th className={f.n}>Gramos</th><th className={f.n}>Costo</th><th className={f.n}>Por gramo</th></tr></thead>
              <tbody>
                {orden.map((x) => (
                  <tr key={x.gen}>
                    <td><span className={f.muestra} style={{ background: GEN[x.gen].color }} />{GEN[x.gen].nombre}</td>
                    <td className={f.n}>{fmt(x.gramos)} g</td>
                    <td className={f.n}>{money(x.total)}</td>
                    <td className={f.n}><b>{money(x.porGramo)}</b></td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td>Promedio</td><td className={f.n}>{fmt(mes.gramos)} g</td><td className={f.n}>{money(c.total)}</td><td className={f.n}>{money(c.promedio)}</td></tr></tfoot>
            </table>
          </div>
          <p className="note" style={{ marginTop: 12 }}>
            <b style={{ color: "var(--fg)" }}>Cómo se reparte.</b> Luz, sueldos y alquiler, según plantas × semanas de floración de cada genética (es lo que ocupa sala, luz y horas de trabajo). Sustratos y fertilizantes, según plantas × semanas de ciclo completo. Laboratorio y mantenimiento, en partes iguales. Los gramos del mes se reparten según plantas × rendimiento promedio. Por eso Amnesia, con 11 semanas de flora y menos rinde por planta, sale más cara.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ---------- Cuotas con débito automático ---------- */
const MOTIVOS_FALLO = ["Tarjeta rechazada por fondos", "Tarjeta vencida", "Sin tarjeta adherida, se envió el link", "Débito rechazado por el banco"];

export function CuotasDebito() {
  const { socios, pagarCuota } = useStore();
  const [cobrando, setCobrando] = useState<number | null>(null);
  const [cobrados, setCobrados] = useState<{ n: number; nombre: string; monto: number; hora: string }[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const deudores = socios.filter((x) => x.cuota !== "Al día");
  const adheridos = 71;

  const reintentar = (x: Socio) => {
    if (cobrando) return;
    setCobrando(x.n);
    timer.current = setTimeout(() => {
      pagarCuota(x.n);
      setCobrados((c) => [{ n: x.n, nombre: x.nombre, monto: deudaDe(x), hora: horaAhora() }, ...c]);
      setCobrando(null);
    }, 900);
  };

  return (
    <div id="cuotas" className={`card ${f.ancla}`}>
      <div className="card-head">
        <h2>Cuotas con débito automático</h2>
        <IdeaTag>Cuotas con débito automático</IdeaTag>
      </div>
      <div className={f.datos3}>
        <div><span className="rotulo">Adheridos al débito</span><b>{adheridos} de {socios.length}</b></div>
        <div><span className="rotulo">Pendientes</span><b style={{ color: deudores.length ? "var(--warn)" : "var(--ok)" }}>{deudores.length} · {money(deudaTotal(socios))}</b></div>
        <div><span className="rotulo">Próximo reintento</span><b>1/12</b></div>
      </div>
      {deudores.length === 0 ? (
        <div className="empty small">Todos los socios están al día.</div>
      ) : (
        <div className={f.deudores}>
          {deudores.map((x, i) => (
            <div key={x.n} className={f.deudor}>
              <Bandera tipo={x.cuota === "Debe 2 meses" ? "roja" : "amarilla"} size={16} />
              <div style={{ minWidth: 0 }} className="small">
                <b>{x.nombre}</b> <span className="muted mono">#{x.n}</span>
                <div className="tiny muted">{MOTIVOS_FALLO[(x.n + i) % MOTIVOS_FALLO.length]} · {money(deudaDe(x))}</div>
              </div>
              <div className={f.deudorAcc}>
                <span className={`pill ${x.cuota === "Debe 2 meses" ? "crit" : "warn"}`}>{x.cuota}</span>
                <button type="button" className="btn ghost sm" disabled={cobrando != null} onClick={() => reintentar(x)}>
                  {cobrando === x.n ? "Cobrando…" : "Reintentar cobro"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {cobrados.length > 0 && (
        <div className={f.cobrados}>
          {cobrados.map((c) => (
            <div key={`${c.n}-${c.hora}`} className={f.cobrado}>
              <SelloMini texto="Cobrado" tono="ok" semilla={`${c.n}-${c.hora}`} />
              <span className="tiny"><span className="mono">{c.hora}</span> · {c.nombre}: {money(c.monto)} cobrados por MercadoPago</span>
            </div>
          ))}
        </div>
      )}
      <div className="note" style={{ marginTop: 12 }}>
        Aviso amable si falla: “Hola {deudores[0]?.nombre.split(" ")[0] ?? "Sofía"}, no pudimos cobrar la cuota de noviembre. Podés pagarla con este link de MercadoPago. Si necesitás un plan, escribinos.”
      </div>
    </div>
  );
}

/* ---------- Gastos con una foto ---------- */
export function GastosFoto({ extras, onAgregar }: { extras: Gasto[]; onAgregar: (g: Gasto) => void }) {
  const { addAudit, toast } = useStore();
  const [img, setImg] = useState<string | null>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [idx, setIdx] = useState(0);
  const [leido, setLeido] = useState<Omit<Gasto, "id" | "fecha" | "origen"> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const urlRef = useRef<string | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  const leer = (file?: File) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = file ? URL.createObjectURL(file) : null;
    setImg(urlRef.current);
    setLeido(null);
    setLeyendo(true);
    timer.current = setTimeout(() => {
      setLeido({ ...TICKETS_DEMO[idx % TICKETS_DEMO.length] });
      setIdx((i) => i + 1);
      setLeyendo(false);
    }, 1400);
  };

  const cargar = () => {
    if (!leido) return;
    const g: Gasto = { ...leido, id: `GX${extras.length + 1}-${idx}`, fecha: HOY, origen: "Foto" };
    onAgregar(g);
    addAudit("Gasto", `${leido.concepto}: ${money(leido.monto)} (${leido.categoria}), cargado con foto`);
    toast(`Gasto cargado: ${money(leido.monto)} en ${leido.categoria}`);
    setLeido(null);
    setImg(null);
  };

  const lista = [...extras, ...GASTOS_RECIENTES].slice(0, 7);
  const ticket = leido ?? TICKETS_DEMO[idx % TICKETS_DEMO.length];

  return (
    <div className="card">
      <div className="card-head">
        <h2>Gastos con una foto</h2>
        <IdeaTag>Gastos con una foto</IdeaTag>
      </div>
      <div className={f.ticketDrop}>
        <div className={leyendo ? f.leyendo : ""} style={{ flex: "none" }}>
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt="Foto del ticket" className={f.ticketImg} />
          ) : (
            <div className={f.ticketFake} aria-hidden="true">
              <b>{ticket.proveedor.toUpperCase()}</b>
              <br />{fechaDiaMes(HOY)} 2026
              <br />—————————
              <br />{ticket.concepto}
              <br />—————————
              <br /><b>TOTAL {money(ticket.monto)}</b>
            </div>
          )}
        </div>
        <div className="stack" style={{ flex: "1 1 200px", minWidth: 0 }}>
          {leyendo ? (
            <p className="small" style={{ margin: 0 }}>Leyendo el ticket: monto, proveedor y categoría…</p>
          ) : leido ? (
            <div className="stack tight small">
              <div className="row between"><span className="muted">Proveedor</span><b>{leido.proveedor}</b></div>
              <div className="row between"><span className="muted">Concepto</span><span>{leido.concepto}</span></div>
              <div className="row between nowrap" style={{ gap: 8 }}>
                <span className="muted">Categoría</span>
                <select value={leido.categoria} onChange={(e) => setLeido({ ...leido, categoria: e.target.value })} style={{ width: "auto", maxWidth: 210, padding: "4px 6px" }} aria-label="Categoría">
                  {CATEGORIAS_LOCALES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="row between"><span className="muted">Monto</span><b className="mono">{money(leido.monto)}</b></div>
              <div className="row" style={{ marginTop: 4 }}>
                <button type="button" className="btn green sm" onClick={cargar}>Cargar gasto</button>
                <button type="button" className="btn ghost sm" onClick={() => { setLeido(null); setImg(null); }}>Descartar</button>
              </div>
            </div>
          ) : (
            <>
              <p className="small muted" style={{ margin: 0 }}>Sacale una foto al ticket o la factura: el sistema lee el monto, el proveedor y la categoría y lo carga solo.</p>
              <div className="row">
                <label className="btn sm" style={{ margin: 0, color: "var(--bg)", cursor: "pointer" }}>
                  Sacar o subir foto
                  <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={(e) => { leer(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                <button type="button" className="btn ghost sm" onClick={() => leer()}>Probar con un ticket de ejemplo</button>
              </div>
            </>
          )}
        </div>
      </div>
      <div className="tablewrap" style={{ marginTop: 12 }}>
        <table className={f.libroTabla}>
          <thead><tr><th>Fecha</th><th>Gasto</th><th className={f.n}>$</th></tr></thead>
          <tbody>
            {lista.map((g) => (
              <tr key={g.id}>
                <td className={f.fecha}>{fechaDiaMes(g.fecha)}</td>
                <td className={`small ${f.ajusta}`}>
                  {g.concepto}
                  <div className="tiny muted"><span className={f.muestra} style={{ background: colorCategoria(g.categoria) }} />{g.categoria} · {g.proveedor}</div>
                </td>
                <td className={f.n}>
                  <div>{fmt(g.monto)}</div>
                  <SelloMini texto={g.origen === "Foto" ? "con foto" : g.origen.toLowerCase()} tono={g.origen === "Foto" ? "ok" : "tinta"} semilla={g.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- Conciliación bancaria ---------- */
export function Conciliacion({ onAgregar }: { onAgregar: (g: Gasto) => void }) {
  const { socios, pagarCuota, addAudit, toast } = useStore();
  const [resueltos, setResueltos] = useState<Record<string, string>>({});
  const [asignar, setAsignar] = useState<number | "">("");
  const deudores = socios.filter((x) => x.cuota === "Debe 1 mes");
  const ok = MOVIMIENTOS.filter((m) => !m.problema || resueltos[m.id]).length;

  const resolver = (id: string, texto: string) => setResueltos({ ...resueltos, [id]: texto });

  return (
    <div className="card">
      <div className="card-head">
        <h2>Conciliación bancaria</h2>
        <IdeaTag>Conciliación bancaria automática</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>
        Cruza el banco y MercadoPago con lo registrado en el club. <b style={{ color: ok === MOVIMIENTOS.length ? "var(--ok)" : "var(--warn)" }}>{ok} de {MOVIMIENTOS.length}</b> movimientos coinciden.
      </p>
      <div className="tablewrap">
        <table className={`wrap ${f.libroTabla}`}>
          <thead><tr><th>Fecha</th><th>Origen</th><th>Movimiento</th><th className={f.n}>Entra $</th><th className={f.n}>Sale $</th><th>Estado</th></tr></thead>
          <tbody>
            {MOVIMIENTOS.map((m) => (
              <tr key={m.id}>
                <td className={f.fecha}>{fechaDiaMes(m.fecha)}</td>
                <td className="small" style={{ minWidth: 0 }}>{m.origen}</td>
                <td className="small">{m.concepto}</td>
                <td className={`${f.n} ok-text`}>{m.monto >= 0 ? fmt(m.monto) : ""}</td>
                <td className={f.n}>{m.monto < 0 ? fmt(-m.monto) : ""}</td>
                <td className="small">
                  {!m.problema ? (
                    <div className={f.estado}><SelloMini texto="Conciliado" tono="ok" semilla={m.id} /><span className="tiny muted">{m.registrado}</span></div>
                  ) : resueltos[m.id] ? (
                    <div className={f.estado}><SelloMini texto="Resuelto" tono="ok" semilla={m.id} /><span className="tiny muted">{resueltos[m.id]}</span></div>
                  ) : m.problema === "sin-registrar" ? (
                    <div className="stack tight">
                      <span className="warn-text">No está registrado</span>
                      <button type="button" className="btn ghost sm" onClick={() => {
                        onAgregar({ id: `GB-${m.id}`, fecha: m.fecha, proveedor: "MercadoPago", concepto: "Comisión por cobros", categoria: "Gastos bancarios", monto: Math.abs(m.monto), origen: "Manual" });
                        addAudit("Conciliación", `Comisión de MercadoPago ${money(Math.abs(m.monto))} cargada como gasto bancario`);
                        resolver(m.id, "Cargado como gasto bancario");
                        toast("Comisión cargada como gasto bancario");
                      }}>Cargar como gasto</button>
                    </div>
                  ) : m.problema === "sin-identificar" ? (
                    <div className="stack tight">
                      <span className="warn-text">Parece una cuota: ¿de quién?</span>
                      <div className="row nowrap" style={{ gap: 6 }}>
                        <select value={asignar} onChange={(e) => setAsignar(e.target.value ? +e.target.value : "")} style={{ padding: "4px 6px", minWidth: 120 }} aria-label="Socio">
                          <option value="">Socio…</option>
                          {deudores.map((x) => <option key={x.n} value={x.n}>{x.nombre} #{x.n}</option>)}
                        </select>
                        <button type="button" className="btn ghost sm" disabled={asignar === ""} onClick={() => {
                          if (asignar === "") return;
                          const so = socios.find((x) => x.n === asignar);
                          pagarCuota(asignar);
                          resolver(m.id, `Cuota de ${so?.nombre ?? asignar}`);
                          setAsignar("");
                        }}>Asignar</button>
                      </div>
                    </div>
                  ) : (
                    <div className="stack tight">
                      <span className="warn-text">Registrado, pero no salió del banco</span>
                      <button type="button" className="btn ghost sm" onClick={() => {
                        addAudit("Conciliación", "Pago al laboratorio registrado sin débito bancario: queda en revisión");
                        resolver(m.id, "En revisión con el laboratorio");
                        toast("Marcado para revisar con el laboratorio");
                      }}>Marcar para revisar</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- Presupuesto por sala ---------- */
export function PresupuestoSala() {
  const { toast, addAudit } = useStore();
  const dia = +HOY.slice(8, 10);
  return (
    <div className="card">
      <div className="card-head">
        <h2>Presupuesto por sala</h2>
        <IdeaTag>Presupuesto por sala</IdeaTag>
      </div>
      <div className="stack">
        {PRESUPUESTO_SALAS.map((p) => {
          const proy = Math.round((p.gastado / dia) * 30);
          const pasa = proy > p.presupuesto;
          const pct = p.gastado / p.presupuesto;
          return (
            <div key={p.sala}>
              <div className="row between small" style={{ marginBottom: 6 }}>
                <span>{p.nombre}</span>
                <span className="mono">{money(p.gastado)} <span className="muted">de {money(p.presupuesto)}</span></span>
              </div>
              <BarraInclinada
                valor={p.gastado}
                max={Math.max(p.presupuesto, proy)}
                tope={p.presupuesto}
                marca={proy}
                marcaColor={pasa ? "var(--crit)" : "var(--fg)"}
                color={pasa ? "var(--crit)" : pct > 0.8 ? "var(--warn)" : "var(--verde)"}
                titulo={`${p.nombre}: gastado ${money(p.gastado)} de ${money(p.presupuesto)}; proyección a fin de mes ${money(proy)}`}
              />
              <div className="row between tiny" style={{ marginTop: 5 }}>
                <span className={pasa ? `crit-text ${f.conBandera}` : "muted"}>
                  {pasa && <Bandera tipo="roja" size={13} />}
                  {pasa ? `Al ritmo actual cierra en ${money(proy)}: se pasa ${money(proy - p.presupuesto)}` : `Proyección a fin de mes: ${money(proy)}`}
                </span>
                {pasa && (
                  <button type="button" className="btn ghost sm" onClick={() => { addAudit("Presupuesto", `${p.nombre} va a superar su presupuesto`); toast(`Aviso enviado al responsable de ${p.nombre.split(" · ")[0]}`); }}>Avisar</button>
                )}
              </div>
              {pasa && p.nota && <div className="tiny muted">{p.nota}.</div>}
            </div>
          );
        })}
      </div>
      <div className={f.leyendaBarra} aria-hidden="true">
        <span><i className={f.leyTope} />Presupuesto</span>
        <span><i className={f.leyMarca} />Proyección a fin de mes</span>
      </div>
    </div>
  );
}

/* ---------- Simulador de cuota ---------- */
export function SimuladorCuota({ saldoFondo }: { saldoFondo: number }) {
  const [luz, setLuz] = useState(25);
  const [alq, setAlq] = useState(10);
  const g = MES_ACTUAL.gastos;
  const delta = g["Energía eléctrica"] * (luz / 100) + g.Alquiler * (alq / 100);
  const cuota = Math.ceil((CUOTA_MENSUAL + delta / SOCIOS_QUE_PAGAN) / 500) * 500;
  const subida = ((cuota - CUOTA_MENSUAL) / CUOTA_MENSUAL) * 100;
  const mesesFondo = delta > 0 ? saldoFondo / delta : Infinity;

  return (
    <div className="card">
      <div className="card-head">
        <h2>Simulador de cuota</h2>
        <IdeaTag>Simulador de cuota</IdeaTag>
      </div>
      <label htmlFor="sim-luz">Aumento de la luz: <b style={{ color: "var(--fg)" }}>{luz}%</b></label>
      <input id="sim-luz" type="range" min={0} max={100} step={5} value={luz} onChange={(e) => setLuz(+e.target.value)} />
      <label htmlFor="sim-alq" style={{ marginTop: 8 }}>Aumento del alquiler: <b style={{ color: "var(--fg)" }}>{alq}%</b></label>
      <input id="sim-alq" type="range" min={0} max={100} step={5} value={alq} onChange={(e) => setAlq(+e.target.value)} />
      <div className="divider" />
      <span className="rotulo">Cuota necesaria para mantener el resultado</span>
      <div className={f.cifraLinea}>
        <Pesos valor={cuota} className={f.cifraNum} />
        <span className="small" style={{ color: subida > 0 ? "var(--warn)" : "var(--muted)" }}>{subida > 0 ? `+${fmt(subida, 1)}%` : "sin cambios"}</span>
      </div>
      <p className="small muted" style={{ margin: "6px 0 0" }}>
        Hoy {money(CUOTA_MENSUAL)}. Los costos suben {money(delta)} por mes, repartidos entre los {SOCIOS_QUE_PAGAN} socios que pagan.
        {delta > 0 && ` Si no se ajusta, el fondo de reserva lo cubre ${mesesFondo >= 24 ? "más de dos años" : `${fmt(mesesFondo, 0)} meses`}.`}
      </p>
    </div>
  );
}

/* ---------- Fondo de reserva ---------- */
export function saldoFondo(): number {
  return FONDO_RESERVA.saldoPrevio + FINANZAS_MESES.reduce((a, m) => a + m.cuotas * (FONDO_RESERVA.porcentaje / 100), 0);
}

export function FondoReserva() {
  const [pct, setPct] = useState(FONDO_RESERVA.porcentaje);
  const saldo = saldoFondo();
  const objetivo = FONDO_RESERVA.objetivoMeses * (MES_ACTUAL.gastos["Sueldos y honorarios"] + MES_ACTUAL.gastos.Alquiler);
  const porMes = MES_ACTUAL.cuotas * (pct / 100);
  const meses = porMes > 0 ? Math.ceil(Math.max(0, objetivo - saldo) / porMes) : Infinity;
  const va = Math.round((saldo / objetivo) * 100);

  return (
    <div className="card">
      <div className="card-head">
        <h2>Fondo de reserva</h2>
        <IdeaTag>Fondo de reserva</IdeaTag>
      </div>
      <span className="rotulo">Saldo separado</span>
      <Pesos valor={Math.round(saldo)} className={f.cifraNum} />
      {/* El fondo se llena como el bidón */}
      <div style={{ marginTop: 8 }}>
        <BarraLiquida valor={saldo / objetivo} color="var(--celeste)" titulo={`Fondo de reserva: va el ${va}% del objetivo`} alto={14} />
      </div>
      <p className="tiny muted" style={{ margin: "6px 0 10px" }}>Objetivo: {FONDO_RESERVA.objetivoMeses} meses de sueldos y alquiler ({money(objetivo)}). Va el {va}%.</p>
      <label htmlFor="fondo-pct">Se separa de cada cuota: <b style={{ color: "var(--fg)" }}>{pct}%</b></label>
      <input id="fondo-pct" type="range" min={0} max={20} step={1} value={pct} onChange={(e) => setPct(+e.target.value)} />
      <p className="small muted" style={{ margin: "6px 0 0" }}>
        {porMes > 0 ? `${money(porMes)} por mes, automático. Llega al objetivo en ${meses} ${meses === 1 ? "mes" : "meses"}.` : "Sin aporte al fondo no se llega al objetivo."} Para emergencias o para invertir en equipos.
      </p>
    </div>
  );
}

/* ---------- Aportes voluntarios ---------- */
export function AportesVoluntarios() {
  const { toast, addAudit } = useStore();
  const [proy, setProy] = useState(PROYECTOS_APORTE);
  const aportar = (id: string, monto: number) => {
    const p = proy.find((x) => x.id === id);
    if (!p) return;
    setProy(proy.map((x) => (x.id === id ? { ...x, recaudado: x.recaudado + monto, socios: x.socios + 1 } : x)));
    addAudit("Aporte voluntario", `${money(monto)} para "${p.nombre}" por MercadoPago`);
    toast(`Gracias: aporte de ${money(monto)} para ${p.nombre.toLowerCase()}`);
  };
  return (
    <div className="card">
      <div className="card-head">
        <h2>Aportes voluntarios</h2>
        <IdeaTag>Aportes voluntarios y donaciones</IdeaTag>
      </div>
      <div className="stack">
        {proy.map((p) => {
          const pct = Math.min(100, (p.recaudado / p.meta) * 100);
          return (
            <div key={p.id}>
              <div className="small"><b>{p.nombre}</b></div>
              <div className="row between tiny muted" style={{ margin: "2px 0 5px" }}>
                <span>{money(p.recaudado)} de {money(p.meta)} · {p.socios} socios</span>
                <span className="mono">{Math.round(pct)}%</span>
              </div>
              <BarraLiquida valor={p.recaudado / p.meta} color={p.color} titulo={`${p.nombre}: ${Math.round(pct)}% de la meta`} alto={12} />
              <div className="row" style={{ marginTop: 8, gap: 6 }}>
                <button type="button" className="btn ghost sm" onClick={() => aportar(p.id, 5000)}>Aportar $ 5.000</button>
                <button type="button" className="btn ghost sm" onClick={() => aportar(p.id, 20000)}>$ 20.000</button>
              </div>
            </div>
          );
        })}
      </div>
      <p className="tiny muted" style={{ margin: "10px 0 0" }}>El botón aparece en la app del socio; el pago va por MercadoPago y el avance se ve en vivo.</p>
    </div>
  );
}

/* ---------- Tablero para la comisión directiva ---------- */
const DEUDA_OCTUBRE = 396000;

export function TableroComision({ gastosExtra }: { gastosExtra: number }) {
  const { socios, toast, addAudit } = useStore();
  const ingresos = (m: typeof MES_ACTUAL) => m.cuotas + m.aportes;
  const gNov = totalGastos(MES_ACTUAL) + gastosExtra;
  const gOct = totalGastos(MES_ANTERIOR);
  const filas: { label: string; oct: number; nov: number; money?: boolean; invertir?: boolean; unidad?: string }[] = [
    { label: "Ingresos (cuotas y aportes)", oct: ingresos(MES_ANTERIOR), nov: ingresos(MES_ACTUAL), money: true },
    { label: "Gastos", oct: gOct, nov: gNov, money: true, invertir: true },
    { label: "Resultado", oct: ingresos(MES_ANTERIOR) - gOct, nov: ingresos(MES_ACTUAL) - gNov, money: true },
    { label: "Deuda de socios", oct: DEUDA_OCTUBRE, nov: deudaTotal(socios), money: true, invertir: true },
    { label: "Gramos dispensados", oct: MES_ANTERIOR.gramos, nov: MES_ACTUAL.gramos, unidad: " g" },
    { label: "Costo por gramo", oct: totalGastos(MES_ANTERIOR) / MES_ANTERIOR.gramos, nov: totalGastos(MES_ACTUAL) / MES_ACTUAL.gramos, money: true, invertir: true },
  ];
  return (
    <div className="card">
      <div className="card-head">
        <h2>Tablero para la comisión directiva</h2>
        <IdeaTag>Tablero para la comisión directiva</IdeaTag>
      </div>
      <div className="tablewrap">
        <table className={f.libroTabla}>
          <thead><tr><th /><th className={f.n}>Octubre</th><th className={f.n}>Noviembre</th><th className={f.n}>Cambio</th></tr></thead>
          <tbody>
            {filas.map((x) => (
              <tr key={x.label}>
                <td className="small">{x.label}</td>
                <td className={`${f.n} muted`}>{x.money ? money(x.oct) : fmt(x.oct) + (x.unidad ?? "")}</td>
                <td className={f.n}><b>{x.money ? money(x.nov) : fmt(x.nov) + (x.unidad ?? "")}</b></td>
                <td className={f.n}><Delta actual={x.nov} anterior={x.oct} invertir={x.invertir} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row between" style={{ marginTop: 10 }}>
        <span className="tiny muted">Se actualiza solo. La deuda de socios es en vivo.</span>
        <button type="button" className="btn ghost sm" onClick={() => { addAudit("Tablero", "Resumen de noviembre enviado a la comisión directiva"); toast("Resumen enviado por WhatsApp a la comisión directiva"); }}>Enviar a la comisión</button>
      </div>
    </div>
  );
}

/* ---------- Balance listo para el contador ---------- */
export function BalanceContador({ extras }: { extras: Gasto[] }) {
  const { addAudit, toast } = useStore();
  const ingresos = [
    { fecha: "2026-11-30", concepto: "Cuotas sociales de noviembre", categoria: "Cuotas", monto: MES_ACTUAL.cuotas, origen: "MercadoPago" },
    { fecha: "2026-11-30", concepto: "Aportes de socios por retiros", categoria: "Aportes", monto: MES_ACTUAL.aportes, origen: "MercadoPago" },
  ];
  const egresos = [...GASTOS_RECIENTES, ...extras].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const totalIng = ingresos.reduce((a, x) => a + x.monto, 0);
  const totalEgr = egresos.reduce((a, x) => a + x.monto, 0);
  const lineas = [
    "Fecha;Tipo;Concepto;Categoría;Ingreso;Egreso;Origen",
    ...ingresos.map((x) => `${x.fecha};Ingreso;${x.concepto};${x.categoria};${x.monto};;${x.origen}`),
    ...egresos.map((x) => `${x.fecha};Egreso;${x.concepto} (${x.proveedor});${x.categoria};;${x.monto};${x.origen}`),
    `;;Totales;;${totalIng};${totalEgr};`,
    `;;Resultado;;${totalIng - totalEgr};;`,
  ];

  const descargar = () => {
    const blob = new Blob(["﻿" + lineas.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "balance-noviembre-2026-club-holistic.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    addAudit("Exportación", "Balance de noviembre descargado para el estudio contable");
    toast("Balance descargado (CSV para Excel)");
  };

  return (
    <div className="card">
      <div className="card-head">
        <h2>Balance para el contador</h2>
        <IdeaTag>Balance listo para el contador</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>Todos los movimientos de noviembre en el formato que pide el estudio contable. {lineas.length - 3} movimientos, resultado {money(totalIng - totalEgr)}.</p>
      {/* La tira impresa del libro: así le llega al estudio */}
      <div className={f.csv}>{lineas.slice(0, 6).join("\n")}{"\n"}…</div>
      <button type="button" className="btn green mt" onClick={descargar}>Descargar balance de noviembre (CSV)</button>
    </div>
  );
}

/* ---------- Evolución (datos para el gráfico) ---------- */
export function serieEvolucion(serie: "ingresos" | "gastos" | "resultado" | "costo") {
  return FINANZAS_MESES.map((m) => {
    const ing = m.cuotas + m.aportes;
    const gas = totalGastos(m);
    const value = serie === "ingresos" ? ing : serie === "gastos" ? gas : serie === "resultado" ? ing - gas : gas / m.gramos;
    return { label: m.mes.slice(0, 3), value };
  });
}
