"use client";

import { useState } from "react";
import { BarsH, Kpi } from "@/components/ui";
import { COSTO_ZONA, PEDIDOS_HOY, RECLAMOS, totalPedido, type EstadoPedido } from "@/lib/data/logistica";
import { fmt, money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Bloque } from "./Bloque";

const TONO: Record<EstadoPedido, string> = {
  Pendiente: "",
  Preparando: "info",
  Despachado: "violeta",
  "En camino": "violeta",
  Entregado: "ok",
  Demorado: "crit",
};

type Filtro = "todos" | "pendientes" | "demorados";

/** Panel logístico: pedidos pendientes, demoras, costo de envío por zona y reclamos. */
export function PanelLogistico() {
  const { toast, addAudit } = useStore();
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [resueltos, setResueltos] = useState<string[]>([]);

  const pendientes = PEDIDOS_HOY.filter((p) => p.estado === "Pendiente" || p.estado === "Preparando");
  const demorados = PEDIDOS_HOY.filter((p) => p.estado === "Demorado");
  const facturado = PEDIDOS_HOY.reduce((a, p) => a + totalPedido(p), 0);
  const envios = PEDIDOS_HOY.filter((p) => p.costoEnvio > 0);
  const costoProm = envios.reduce((a, p) => a + p.costoEnvio, 0) / (envios.length || 1);
  const reclamos = RECLAMOS.map((r) => (resueltos.includes(r.id) ? { ...r, estado: "Resuelto" as const } : r));
  const abiertos = reclamos.filter((r) => r.estado === "Abierto");

  const lista = filtro === "pendientes" ? pendientes : filtro === "demorados" ? demorados : PEDIDOS_HOY;

  const resolver = (id: string, pedido: string) => {
    setResueltos((x) => [...x, id]);
    addAudit("Reclamo resuelto", `Reclamo ${id} del pedido ${pedido} marcado como resuelto`);
    toast(`Reclamo ${id} resuelto. El cliente recibe el aviso por WhatsApp.`);
  };

  return (
    <Bloque idea="Panel logístico" titulo="Panel logístico de hoy" sub="Pedidos pendientes, demoras, costo de envío por zona y reclamos en una sola pantalla.">
      <div className="grid g4">
        <Kpi lab="Pedidos de hoy" val={PEDIDOS_HOY.length} sub={`${money(facturado)} en ventas (precios de ejemplo)`} />
        <Kpi lab="Por despachar" val={pendientes.length} sub="Pendientes o en preparación" tone={pendientes.length > 5 ? "warn" : undefined} />
        <Kpi lab="Demorados" val={demorados.length} sub={demorados.map((d) => `${d.id} a ${d.destino}`).join(", ") || "Ninguno"} tone={demorados.length ? "crit" : "ok"} />
        <Kpi lab="Reclamos abiertos" val={abiertos.length} sub={`Envío promedio ${money(costoProm)}`} tone={abiertos.length ? "warn" : "ok"} />
      </div>

      <div className="grid g2 mt">
        <div className="card flat">
          <div className="card-head">
            <h2>Pedidos de hoy</h2>
            <div className="chips">
              {([["todos", `Todos (${PEDIDOS_HOY.length})`], ["pendientes", `Por despachar (${pendientes.length})`], ["demorados", `Demorados (${demorados.length})`]] as [Filtro, string][]).map(([id, t]) => (
                <button key={id} type="button" className={`chip ${filtro === id ? "on" : ""}`} onClick={() => setFiltro(id)}>{t}</button>
              ))}
            </div>
          </div>
          <div className="tablewrap">
            <table>
              <thead><tr><th>Pedido</th><th>Destino</th><th>Envío</th><th>Estado</th></tr></thead>
              <tbody>
                {lista.map((p) => (
                  <tr key={p.id}>
                    <td className="mono">{p.id}<div className="tiny muted">{p.hora} · {p.canal}</div></td>
                    <td>{p.destino}<div className="tiny muted">{p.cliente}</div></td>
                    <td className="small" style={{ whiteSpace: "normal", minWidth: 90 }}>{p.correo}</td>
                    <td><span className={`pill ${TONO[p.estado]}`}>{p.estado}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="stack">
          <div className="card flat">
            <h2>Costo de envío por zona ($)</h2>
            <BarsH
              rows={COSTO_ZONA.map((z) => ({ label: z.zona, value: z.costo, color: z.costo > 8000 ? "var(--warn)" : "var(--celeste)", note: z.antes ? `antes ${money(z.antes)}` : undefined }))}
              unit=""
            />
            <p className="tiny muted" style={{ margin: "8px 0 0" }}>Promedio por envío en pesos, montos de ejemplo. Córdoba, Rosario y Mendoza bajaron con los mini depósitos.</p>
          </div>
          <div className="card flat">
            <h2>Reclamos</h2>
            <div className="stack tight">
              {reclamos.map((r) => (
                <div key={r.id} className={`alert ${r.estado === "Resuelto" ? "ok" : ""}`}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b>{r.motivo} · {r.pedido}</b>
                    <span>{r.detalle}</span>
                  </div>
                  {r.estado === "Abierto" ? (
                    <button type="button" className="btn ghost sm" onClick={() => resolver(r.id, r.pedido)}>Resolver</button>
                  ) : (
                    <span className="pill ok">Resuelto</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className="tiny muted" style={{ margin: "10px 0 0" }}>Hoy: {fmt(PEDIDOS_HOY.filter((p) => p.estado === "Entregado").length)} entregado, {PEDIDOS_HOY.filter((p) => p.estado === "En camino" || p.estado === "Despachado").length} en viaje. Se actualiza solo con cada cambio de estado del correo.</p>
    </Bloque>
  );
}
