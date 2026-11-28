"use client";

// Vencimientos de la ONG y contratos con vencimiento, con alertas antes de vencer.

import { useState } from "react";
import s from "@/app/(panel)/cumplimiento/cumplimiento.module.css";
import { Bar, Pill } from "@/components/ui";
import { Bloque, AsiFunciona } from "@/components/gestion/comun";
import { CONTRATOS, type Contrato, type DocOng } from "@/lib/data/gestion";
import { HOY, dias, fechaCorta, fechaDiaMes, money, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";

const tono = (d: number | null) => (d === null ? "ok" : d < 0 ? "crit" : d <= 15 ? "crit" : d <= 45 ? "warn" : "ok");
const textoDias = (d: number | null) => (d === null ? "Sin vencimiento" : d < 0 ? `Vencido hace ${-d} días` : d === 0 ? "Vence hoy" : `Vence en ${d} días`);

export function VencimientosOng({ docs, setDocs }: { docs: DocOng[]; setDocs: (f: (d: DocOng[]) => DocOng[]) => void }) {
  const { addAudit, toast } = useStore();
  const ventana = 120;
  const conVence = docs.filter((d) => d.vence).sort((a, b) => a.vence!.localeCompare(b.vence!));
  const sinVence = docs.filter((d) => !d.vence);
  const proximos = conVence.filter((d) => dias(d.vence!) <= 45);

  const renovar = (d: DocOng) => {
    setDocs((ds) => ds.map((x) => (x.id === d.id && x.vence ? { ...x, emitido: HOY, vence: sumarDias(x.vence, 365) } : x)));
    addAudit("Renovación de documentación", `${d.nombre} renovado hasta ${fechaCorta(sumarDias(d.vence!, 365))}`);
    toast(`${d.nombre}: renovación registrada`);
  };

  return (
    <Bloque titulo="Vencimientos de la ONG" idea="Vencimientos de la ONG" accion={proximos.length ? <Pill tone="warn">{proximos.length} en 45 días</Pill> : <Pill tone="ok">Todo al día</Pill>}>
      <div className={s.timeline} aria-label="Próximos 120 días">
        {[0, 30, 60, 90, 120].map((t) => (
          <span key={t}>
            <span className={s.tickLine} style={{ left: `${(t / ventana) * 100}%` }} />
            <span className={s.tick} style={{ left: `${(t / ventana) * 100}%`, transform: t === 0 ? "none" : t === ventana ? "translateX(-100%)" : undefined }}>{t === 0 ? "Hoy" : fechaDiaMes(sumarDias(HOY, t))}</span>
          </span>
        ))}
        <span className={s.hoy} style={{ left: 0 }} />
        {conVence.filter((d) => dias(d.vence!) <= ventana).map((d, i) => {
          const dd = dias(d.vence!);
          const t = tono(dd);
          return <span key={d.id} className={s.dot} title={`${d.nombre}: ${textoDias(dd)}`} style={{ left: `${Math.max(1, (dd / ventana) * 100)}%`, bottom: 10 + (i % 3) * 14, background: `var(--${t})` }} />;
        })}
      </div>
      <div className="stack tight" style={{ marginTop: 22 }}>
        {conVence.map((d) => {
          const dd = dias(d.vence!);
          return (
            <div key={d.id} className="row between small" style={{ borderBottom: "1px dashed var(--line)", paddingBottom: 6 }}>
              <div style={{ minWidth: 0, flex: "1 1 200px" }}>
                <b>{d.nombre}</b> <span className="muted">· {d.tipo} · {d.responsable}</span>
                <div className="muted tiny">{d.detalle}</div>
              </div>
              <div className="row" style={{ gap: 6 }}>
                <Pill tone={tono(dd)}>{textoDias(dd)}</Pill>
                {dd <= 45 && (d.id === "asamblea"
                  ? <button type="button" className="btn ghost sm" onClick={() => document.getElementById("asambleas")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Convocar</button>
                  : <button type="button" className="btn ghost sm" onClick={() => renovar(d)}>Renovar</button>)}
              </div>
            </div>
          );
        })}
        <div className="muted tiny">Sin vencimiento: {sinVence.map((d) => d.nombre).join(", ")}.</div>
      </div>
      <AsiFunciona>avisa por WhatsApp a quien es responsable 45, 15 y 3 días antes de cada vencimiento.</AsiFunciona>
    </Bloque>
  );
}

export function Contratos() {
  const { addAudit, toast } = useStore();
  const [lista, setLista] = useState<Contrato[]>(CONTRATOS);
  const ordenados = [...lista].sort((a, b) => a.vence.localeCompare(b.vence));

  const renovar = (c: Contrato) => {
    setLista((l) => l.map((x) => (x.id === c.id ? { ...x, inicio: x.vence, vence: sumarDias(x.vence, 365) } : x)));
    addAudit("Renovación de contrato", `${c.nombre} con ${c.contraparte} renovado por 12 meses`);
    toast(`Contrato renovado: ${c.nombre}`);
  };

  return (
    <Bloque titulo="Contratos con vencimiento" idea="Contratos con vencimiento">
      <div className="tablewrap">
        <table>
          <thead><tr><th>Contrato</th><th>Plazo</th><th>Vence</th></tr></thead>
          <tbody>
            {ordenados.map((c) => {
              const total = dias(c.vence) - dias(c.inicio);
              const pasado = -dias(c.inicio);
              const dd = dias(c.vence);
              const alerta = dd <= c.avisoDias;
              return (
                <tr key={c.id}>
                  <td style={{ whiteSpace: "normal", minWidth: 150 }}>
                    <b className="small">{c.nombre}</b>
                    <div className="muted tiny">{c.contraparte} · {c.monto ? `${money(c.monto)}/mes` : "por pedido"}</div>
                  </td>
                  <td style={{ minWidth: 96 }}>
                    <Bar value={pasado} max={total} color={alerta ? "var(--warn)" : "var(--verde)"} />
                    <div className="muted tiny">hasta {fechaCorta(c.vence)}</div>
                  </td>
                  <td>
                    <div className="stack tight" style={{ alignItems: "flex-start" }}>
                      <Pill tone={alerta ? (dd <= 15 ? "crit" : "warn") : "ok"}>{dd} días</Pill>
                      {alerta && <button type="button" className="btn ghost sm" onClick={() => renovar(c)}>Renovar</button>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <AsiFunciona>cada contrato tiene su fecha de aviso; el sistema manda el recordatorio y guarda el PDF firmado. Montos de ejemplo.</AsiFunciona>
    </Bloque>
  );
}
