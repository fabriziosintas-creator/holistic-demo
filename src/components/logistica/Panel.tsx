"use client";

// Panel logístico: el tablero del día (instrumentos), el mapa de la Argentina
// con cada envío como una ruta y su bandera, la lista de pedidos que maneja el
// mapa, el costo de envío por zona y los reclamos. Datos de ejemplo.

import { useState, type CSSProperties, type ReactNode } from "react";
import { Bandera, type TipoBandera } from "@/components/carrera";
import { BarraLiquida, Odometro } from "@/components/marca2/Instrumentos";
import { BarsH } from "@/components/ui";
import { COSTO_ZONA, PEDIDOS_HOY, RECLAMOS, totalPedido } from "@/lib/data/logistica";
import { fmt, money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Bloque } from "./Bloque";
import { EN_VIAJE, ENVIOS_HOY, EstadoEnvio, LeyendaMapa, MapaEnvios, banderaDe } from "./MapaEnvios";
import s from "./logistica.module.css";

type Filtro = "todos" | "pendientes" | "demorados";

const COLOR_TICK: Partial<Record<TipoBandera, string>> = { azul: "var(--azul)", roja: "var(--roja)", amarilla: "var(--amarilla)" };

/* Un instrumento del tablero: rótulo, número de odómetro, su indicador y el detalle. */
function Instrumento({ rotulo, valor, de, indicador, detalle, i }: { rotulo: string; valor: number; de?: string; indicador: ReactNode; detalle: ReactNode; i: number }) {
  return (
    <div className={s.instr} style={{ animationDelay: `${120 + i * 70}ms` }}>
      <span className="rotulo">{rotulo}</span>
      <span className={s.instrCuerpo}>
        <span className={`numero ${s.instrVal}`}>
          <Odometro valor={valor} />
          {de && <span className={s.instrDe}>{de}</span>}
        </span>
        <span className={s.instrInd}>{indicador}</span>
      </span>
      <span className={s.instrDet}>{detalle}</span>
    </div>
  );
}

/** Panel logístico: pedidos pendientes, demoras, costo de envío por zona y reclamos. */
export function PanelLogistico() {
  const { toast, addAudit } = useStore();
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [resueltos, setResueltos] = useState<string[]>([]);
  const [sel, setSel] = useState<string | null>(null);

  const pendientes = PEDIDOS_HOY.filter((p) => p.estado === "Pendiente" || p.estado === "Preparando");
  const demorados = PEDIDOS_HOY.filter((p) => p.estado === "Demorado");
  const facturado = PEDIDOS_HOY.reduce((a, p) => a + totalPedido(p), 0);
  const envios = PEDIDOS_HOY.filter((p) => p.costoEnvio > 0);
  const costoProm = envios.reduce((a, p) => a + p.costoEnvio, 0) / (envios.length || 1);
  const reclamos = RECLAMOS.map((r) => (resueltos.includes(r.id) ? { ...r, estado: "Resuelto" as const } : r));
  const abiertos = reclamos.filter((r) => r.estado === "Abierto");
  /** Un demorado con reclamo abierto va con bandera roja; cuando se resuelve el reclamo, amarilla. */
  const reclamoAbierto = (pedido: string) => abiertos.some((r) => r.pedido === pedido);

  const lista = filtro === "pendientes" ? pendientes : filtro === "demorados" ? demorados : PEDIDOS_HOY;
  const salieron = PEDIDOS_HOY.length - pendientes.length;
  const enViaje = PEDIDOS_HOY.filter((p) => p.estado === "En camino" || p.estado === "Despachado").length;
  const elegir = (id: string) => setSel((x) => (x === id ? null : id));

  const resolver = (id: string, pedido: string) => {
    setResueltos((x) => [...x, id]);
    addAudit("Reclamo resuelto", `Reclamo ${id} del pedido ${pedido} marcado como resuelto`);
    toast(`Reclamo ${id} resuelto. El cliente recibe el aviso por WhatsApp.`);
  };

  const resumenMapa = `Mapa de envíos: ${PEDIDOS_HOY.length} pedidos de hoy y ${EN_VIAJE.length} de días anteriores en viaje. ${enViaje + EN_VIAJE.filter((e) => e.estado === "En camino").length} en camino, ${demorados.length} demorado a ${demorados.map((d) => d.destino).join(", ")}, ${pendientes.length} en boxes.`;

  return (
    <Bloque etq idea="Panel logístico" titulo="Panel logístico de hoy" sub="Pedidos pendientes, demoras, costo de envío por zona y reclamos en una sola pantalla.">
      {/* ---------- Tablero del día ---------- */}
      <div className={s.tablero} role="group" aria-label="Indicadores de logística de hoy">
        <Instrumento i={0} rotulo="Pedidos de hoy" valor={PEDIDOS_HOY.length}
          indicador={
            <span className={s.ticks} role="img" aria-label={`${PEDIDOS_HOY.length} pedidos: un palito por pedido, del color de su bandera`}>
              {PEDIDOS_HOY.map((p, k) => {
                const tipo = banderaDe(p.estado, reclamoAbierto(p.id));
                return (
                  <i key={p.id} title={`${p.id} · ${p.estado}`} className={tipo === "cuadros" ? s.tickCuadros : !tipo ? s.tickBoxes : undefined}
                    style={{ "--c": tipo ? COLOR_TICK[tipo] : undefined, animationDelay: `${300 + k * 40}ms` } as CSSProperties} />
                );
              })}
            </span>
          }
          detalle={<><span className="mono">{money(facturado)}</span> en ventas (precios de ejemplo)</>} />
        <Instrumento i={1} rotulo="Por despachar" valor={pendientes.length}
          indicador={<BarraLiquida valor={salieron / PEDIDOS_HOY.length} color="var(--azul)" alto={12} titulo={`${salieron} de ${PEDIDOS_HOY.length} pedidos ya salieron`} />}
          detalle="Pendientes o en preparación" />
        <Instrumento i={2} rotulo="Demorados" valor={demorados.length}
          indicador={<Bandera tipo={demorados.length ? (demorados.some((d) => reclamoAbierto(d.id)) ? "roja" : "amarilla") : "verde"} size={38} />}
          detalle={demorados.map((d) => `${d.id} a ${d.destino}`).join(", ") || "Ninguno"} />
        <Instrumento i={3} rotulo="Reclamos abiertos" valor={abiertos.length}
          indicador={<Bandera tipo={abiertos.length ? "amarilla" : "cuadros"} size={38} />}
          detalle={<>Envío promedio <span className="mono">{money(costoProm)}</span></>} />
      </div>

      {/* ---------- Mapa + pedidos ---------- */}
      <div className={s.mapaGrid}>
        <div className={s.mapaCaja}>
          <div className={s.mapaCab}>
            <h2>Envíos en el mapa</h2>
            <span className="rotulo">Hoy · {fmt(PEDIDOS_HOY.length + EN_VIAJE.length)} envíos</span>
          </div>
          <MapaEnvios envios={[...ENVIOS_HOY, ...EN_VIAJE]} sel={sel} reclamoAbierto={reclamoAbierto} resumen={resumenMapa} />
          <LeyendaMapa />
        </div>

        <div style={{ minWidth: 0 }}>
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
                  <tr key={p.id} className={sel === p.id ? s.filaSel : undefined}>
                    <td>
                      <button type="button" className={s.pedidoBtn} onClick={() => elegir(p.id)} aria-pressed={sel === p.id} aria-label={`Ver ${p.id} en el mapa`}>
                        {p.id}
                        <span>{p.hora} · {p.canal}</span>
                      </button>
                    </td>
                    <td>{p.destino}<div className="tiny muted">{p.cliente}</div></td>
                    <td className="small" style={{ whiteSpace: "normal", minWidth: 90 }}>{p.correo}</td>
                    <td><EstadoEnvio estado={p.estado} reclamoAbierto={reclamoAbierto(p.id)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={s.viaje}>
            <h3>Siguen en viaje de días anteriores · de ejemplo</h3>
            {EN_VIAJE.map((e) => (
              <div key={e.id} className={`${s.viajeFila} ${sel === e.id ? s.filaSelV : ""}`}>
                <span style={{ minWidth: 0 }}>
                  <button type="button" className={s.pedidoBtn} onClick={() => elegir(e.id)} aria-pressed={sel === e.id} aria-label={`Ver ${e.id} en el mapa`} style={{ display: "inline" }}>{e.id}</button>
                  {" "}· {e.destino} <span className="muted">· {e.correo} · {e.eta}</span>
                </span>
                <EstadoEnvio estado={e.estado} reclamoAbierto={false} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ---------- Costos y reclamos ---------- */}
      <div className="grid g2 mt">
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
                <Bandera tipo={r.estado === "Resuelto" ? "cuadros" : "amarilla"} size={18} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b>{r.motivo} · <span className="mono">{r.pedido}</span></b>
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
      <p className="tiny muted" style={{ margin: "10px 0 0" }}>Hoy: {fmt(PEDIDOS_HOY.filter((p) => p.estado === "Entregado").length)} entregado, {enViaje} en viaje. Se actualiza solo con cada cambio de estado del correo.</p>
    </Bloque>
  );
}
