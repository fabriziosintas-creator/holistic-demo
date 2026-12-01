"use client";

// Finanzas = el libro de caja del club, con sellos. Arriba el marcador del mes
// (resultado en odómetro, cortado por la ola) y la cuenta de noviembre; después
// el libro de seis meses con barras inclinadas, los gastos por categoría, el
// costo real por gramo y el resto de las herramientas de tesorería.

import { useState } from "react";
import type { Gasto } from "@/lib/data/operacion";
import { PageHead } from "@/components/ui";
import {
  AportesVoluntarios, BalanceContador, Conciliacion, CostoPorGramo, CuotasDebito, FondoReserva, GastosCategoria, GastosFoto,
  LibroCaja, MarcadorMes, PresupuestoSala, SimuladorCuota, TableroComision, saldoFondo,
} from "@/components/operacion/FinanzasBloques";
import f from "@/components/operacion/finanzas.module.css";

export default function Finanzas() {
  const [extras, setExtras] = useState<Gasto[]>([]);
  const agregar = (g: Gasto) => setExtras((e) => [g, ...e]);
  const gastosExtra = extras.reduce((a, g) => a + g.monto, 0);

  return (
    <>
      <PageHead fase="Gestión · Finanzas" titulo="Finanzas del club" lead="Cuánto entra, cuánto sale y cuánto cuesta producir cada gramo, con los números de noviembre al día. Montos de ejemplo." />

      <MarcadorMes gastosExtra={gastosExtra} />

      <div className={`${f.dos} mt`}>
        <LibroCaja />
        <GastosCategoria extras={extras} />
      </div>

      <div className="mt">
        <CostoPorGramo />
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
