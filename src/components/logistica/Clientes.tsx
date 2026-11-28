"use client";

import { useState } from "react";
import { Bar } from "@/components/ui";
import { CAJAS_PROGRAMADAS, ENVASES, ENVASES_MES } from "@/lib/data/logistica";
import { HOY, fechaDiaMes, fmt, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Bloque } from "./Bloque";
import s from "./logistica.module.css";

const DIAS_SEMANA = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const diaSemana = (f: string) => DIAS_SEMANA[new Date(f + "T12:00:00").getDay()];

/* =========================================================================
   Envíos programados de la suscripción
   ========================================================================= */

export function EnviosProgramados() {
  const { toast, addAudit } = useStore();
  const [despachadas, setDespachadas] = useState(false);
  const proximos = Array.from({ length: 14 }, (_, i) => sumarDias(HOY, i));
  const deHoy = CAJAS_PROGRAMADAS.filter((c) => c.fecha === HOY);

  const despachar = () => {
    setDespachadas(true);
    addAudit("Suscripción", `Despachadas ${deHoy.length} cajas de suscripción del día`);
    toast(`${deHoy.length} ${deHoy.length === 1 ? "caja salió" : "cajas salieron"} con su etiqueta. Cada cliente recibe el seguimiento por WhatsApp.`);
  };

  return (
    <Bloque idea="Envíos programados de la suscripción" titulo="Cajas de la suscripción" sub="Las cajas de cada etapa salen solas en la fecha justa del ciclo de cada cliente.">
      <div className={s.cal} aria-label="Próximos 14 días">
        {proximos.map((f) => {
          const n = CAJAS_PROGRAMADAS.filter((c) => c.fecha === f).length;
          return (
            <div key={f}>
              <i className={`${n ? s.hay : ""} ${f === HOY ? s.hoy : ""}`}>{n || ""}</i>
              {diaSemana(f)}
            </div>
          );
        })}
      </div>
      <div className="tablewrap mt">
        <table>
          <thead><tr><th>Socio</th><th>Caja</th><th>Sale</th></tr></thead>
          <tbody>
            {CAJAS_PROGRAMADAS.map((c) => (
              <tr key={c.socio}>
                <td>{c.nombre}<div className="tiny muted">{c.linea} · semana {c.semana}</div></td>
                <td>{c.etapa}</td>
                <td>{c.fecha === HOY ? <span className={`pill ${despachadas ? "ok" : "warn"}`}>{despachadas ? "Despachada" : "Hoy"}</span> : <span className="small">{fechaDiaMes(c.fecha)}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="btn green sm mt" disabled={despachadas || !deHoy.length} onClick={despachar}>
        {despachadas ? "Cajas de hoy despachadas" : `Despachar las de hoy (${deHoy.length})`}
      </button>
    </Bloque>
  );
}

/* =========================================================================
   Logística inversa de envases
   ========================================================================= */

export function EnvasesRetorno() {
  const { socios, sumarPuntos, addAudit } = useStore();
  const candidatos = socios.filter((x) => x.destacado && x.cultivaEnCasa).concat(socios.filter((x) => x.destacado && !x.cultivaEnCasa)).slice(0, 8);
  const [socioN, setSocioN] = useState(candidatos[0]?.n ?? 0);
  const [cant, setCant] = useState<Record<string, number>>({ l1: 2, ml500: 1 });
  const [destino, setDestino] = useState<"recargar" | "reciclar">("recargar");
  const [mes, setMes] = useState(ENVASES_MES);
  const socio = socios.find((x) => x.n === socioN);

  const total = ENVASES.reduce((a, e) => a + (cant[e.id] ?? 0), 0);
  const puntos = ENVASES.reduce((a, e) => a + (cant[e.id] ?? 0) * e.puntos, 0);

  const mover = (id: string, d: number) => setCant((x) => ({ ...x, [id]: Math.max(0, (x[id] ?? 0) + d) }));

  const registrar = () => {
    if (!socio || !total) return;
    sumarPuntos(socio.n, puntos, `${socio.nombre} devolvió ${total} envases para ${destino}`);
    addAudit("Logística inversa", `${socio.nombre} (#${socio.n}) devolvió ${total} envases para ${destino}: +${puntos} Holistic Points`);
    setMes((m) => ({ recuperados: m.recuperados + total, recargados: m.recargados + (destino === "recargar" ? total : 0), reciclados: m.reciclados + (destino === "reciclar" ? total : 0) }));
    setCant({});
  };

  return (
    <Bloque idea="Logística inversa de envases" titulo="Vuelta de envases vacíos" sub="Se retiran los envases vacíos con la próxima entrega, para recargar o reciclar, y el cliente suma Holistic Points.">
      <div className="row" style={{ marginBottom: 8 }}>
        <label htmlFor="env-socio" style={{ margin: 0 }}>Cliente</label>
        <select id="env-socio" value={socioN} onChange={(e) => setSocioN(+e.target.value)} style={{ flex: 1, width: "auto" }}>
          {candidatos.map((x) => <option key={x.n} value={x.n}>{x.nombre} · {fmt(x.puntos)} puntos</option>)}
        </select>
      </div>
      <div>
        {ENVASES.map((e) => (
          <div key={e.id} className={s.envase}>
            <span>{e.nombre} <span className="tiny muted">· {e.puntos} pts</span></span>
            <span className={s.qty}>
              <button type="button" onClick={() => mover(e.id, -1)} disabled={!cant[e.id]} aria-label={`Restar ${e.nombre}`}>−</button>
              <b>{cant[e.id] ?? 0}</b>
              <button type="button" onClick={() => mover(e.id, 1)} aria-label={`Sumar ${e.nombre}`}>+</button>
            </span>
          </div>
        ))}
      </div>
      <div className="chips mt" role="group" aria-label="Destino de los envases">
        <button type="button" className={`chip ${destino === "recargar" ? "on" : ""}`} onClick={() => setDestino("recargar")}>Recargar</button>
        <button type="button" className={`chip ${destino === "reciclar" ? "on" : ""}`} onClick={() => setDestino("reciclar")}>Reciclar</button>
      </div>
      <button type="button" className="btn green sm mt" disabled={!total || !socio} onClick={registrar} style={{ width: "100%" }}>
        {total ? `Registrar ${total} envases · +${puntos} Holistic Points` : "Sumá envases para registrar"}
      </button>
      <div className="divider" />
      <div className="row between small">
        <span>Este mes: <b>{fmt(mes.recuperados)}</b> envases recuperados</span>
        <span className="muted">{fmt((mes.recargados / mes.recuperados) * 100)}% recargados</span>
      </div>
      <Bar value={mes.recargados} max={mes.recuperados} color="var(--verde)" />
      <p className="tiny muted" style={{ margin: "6px 0 0" }}>Puntos de ejemplo. El retiro no tiene costo: lo hace el mismo repartidor.</p>
    </Bloque>
  );
}
