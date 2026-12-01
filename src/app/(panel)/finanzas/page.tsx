"use client";

import { useState } from "react";
import { FINANZAS_MESES, totalGastos } from "@/lib/data";
import { MES_ACTUAL, MES_ANTERIOR, type Gasto } from "@/lib/data/operacion";
import { fmt, money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Donut, Kpi, PageHead, Tabs } from "@/components/ui";
import {
  AportesVoluntarios, BalanceContador, ColumnasMes, Conciliacion, CostoPorGramo, CuotasDebito, FondoReserva, GastosFoto,
  PresupuestoSala, SimuladorCuota, TableroComision, colorCategoria, deudaTotal, saldoFondo, serieEvolucion,
} from "@/components/operacion/FinanzasBloques";

type Serie = "ingresos" | "gastos" | "resultado" | "costo";

const SERIES: { id: Serie; label: string; color: string }[] = [
  { id: "ingresos", label: "Ingresos", color: "#5fd38d" },
  { id: "gastos", label: "Gastos", color: "#f2c25e" },
  { id: "resultado", label: "Resultado", color: "#5ec8e8" },
  { id: "costo", label: "Costo por gramo", color: "#a98bf0" },
];

const corto = (v: number) => (v >= 1e6 ? `$ ${fmt(v / 1e6, 2)} M` : money(v));

export default function Finanzas() {
  const { socios } = useStore();
  const [extras, setExtras] = useState<Gasto[]>([]);
  const [serie, setSerie] = useState<Serie>("resultado");
  const agregar = (g: Gasto) => setExtras((e) => [g, ...e]);

  const gastosExtra = extras.reduce((a, g) => a + g.monto, 0);
  const ingNov = MES_ACTUAL.cuotas + MES_ACTUAL.aportes;
  const ingOct = MES_ANTERIOR.cuotas + MES_ANTERIOR.aportes;
  const gasNov = totalGastos(MES_ACTUAL) + gastosExtra;
  const gasOct = totalGastos(MES_ANTERIOR);
  const cpgNov = totalGastos(MES_ACTUAL) / MES_ACTUAL.gramos;
  const cpgOct = gasOct / MES_ANTERIOR.gramos;
  const deudores = socios.filter((x) => x.cuota !== "Al día");

  const porCategoria: Record<string, number> = { ...MES_ACTUAL.gastos };
  for (const g of extras) porCategoria[g.categoria] = (porCategoria[g.categoria] ?? 0) + g.monto;
  const donut = Object.entries(porCategoria).map(([label, value]) => ({ label, value, color: colorCategoria(label) }));
  const ser = SERIES.find((x) => x.id === serie)!;
  const pctVar = (a: number, b: number) => `${a >= b ? "▲" : "▼"} ${fmt(Math.abs(((a - b) / b) * 100), 1)}% vs. octubre`;

  return (
    <>
      <PageHead fase="Gestión · Finanzas" titulo="Finanzas del club" lead="Cuánto entra, cuánto sale y cuánto cuesta producir cada gramo, con los números de noviembre al día. Montos de ejemplo." />

      <div className="grid g4">
        <Kpi lab="Ingresos de noviembre" val={corto(ingNov)} sub={pctVar(ingNov, ingOct)} />
        <Kpi lab="Gastos de noviembre" val={corto(gasNov)} sub={gastosExtra ? `incluye ${money(gastosExtra)} cargados hoy` : pctVar(gasNov, gasOct)} />
        <Kpi lab="Resultado" val={corto(ingNov - gasNov)} sub={pctVar(ingNov - gasNov, ingOct - gasOct)} tone={ingNov - gasNov >= 0 ? "ok" : "crit"} />
        <Kpi lab="Cuotas pendientes" val={deudores.length} sub={`${money(deudaTotal(socios))} a cobrar`} tone={deudores.length ? "warn" : "ok"} />
      </div>

      <div className="mt">
        <CostoPorGramo />
      </div>

      <div className="grid g2 mt">
        <div className="card">
          <div className="card-head">
            <h2>Evolución de 6 meses</h2>
            <span className="small muted">junio a noviembre</span>
          </div>
          <Tabs tabs={SERIES.map((x) => ({ id: x.id, label: x.label }))} value={serie} onChange={setSerie} />
          <ColumnasMes data={serieEvolucion(serie)} color={ser.color} height={200} format={(v) => (serie === "costo" ? money(v) : `$ ${fmt(v / 1e6, 2)} M`)} />
          <p className="tiny muted" style={{ margin: "6px 0 0" }}>
            {serie === "costo"
              ? `El costo por gramo bajó de ${money(cpgOct)} en octubre a ${money(cpgNov)} en noviembre: se produjo más con casi los mismos gastos fijos.`
              : serie === "resultado"
                ? "El resultado sube mes a mes porque las cuotas y los aportes crecen más rápido que los gastos."
                : serie === "ingresos"
                  ? "Ingresos = cuotas sociales + aportes de los socios por los retiros. Millones de pesos."
                  : "Gastos totales del mes, en millones de pesos."}
          </p>
          <div className="tablewrap" style={{ marginTop: 10 }}>
            <table>
              <thead><tr><th>Mes</th><th>Ingresos</th><th>Gastos</th><th>Resultado</th><th>$/g</th></tr></thead>
              <tbody>
                {FINANZAS_MESES.map((m) => {
                  const ing = m.cuotas + m.aportes;
                  const gas = totalGastos(m);
                  return (
                    <tr key={m.mes}>
                      <td className="small">{m.mes}</td>
                      <td className="mono small">{fmt(ing / 1e6, 2)} M</td>
                      <td className="mono small">{fmt(gas / 1e6, 2)} M</td>
                      <td className="mono small ok-text">{fmt((ing - gas) / 1e6, 2)} M</td>
                      <td className="mono small">{money(gas / m.gramos)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <div className="card-head">
            <h2>Gastos por categoría</h2>
            <span className="small muted">noviembre</span>
          </div>
          <Donut data={donut} size={170} center={corto(gasNov)} sub="en noviembre" />
          <div className="tablewrap" style={{ marginTop: 12 }}>
            <table>
              <tbody>
                {[...donut].sort((a, b) => b.value - a.value).map((d) => (
                  <tr key={d.label}>
                    <td className="small"><span className="swatch" style={{ background: d.color }} />{d.label}</td>
                    <td className="mono small" style={{ textAlign: "right" }}>{money(d.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid g2 mt">
        <CuotasDebito />
        <GastosFoto extras={extras} onAgregar={agregar} />
      </div>

      <div className="grid g3 mt">
        <div className="span2" style={{ minWidth: 0 }}>
          <Conciliacion onAgregar={agregar} />
        </div>
        <PresupuestoSala />
      </div>

      <div className="grid g3 mt">
        <SimuladorCuota saldoFondo={saldoFondo()} />
        <FondoReserva />
        <AportesVoluntarios />
      </div>

      <div className="grid g2 mt">
        <TableroComision gastosExtra={gastosExtra} />
        <BalanceContador extras={extras} />
      </div>
    </>
  );
}
