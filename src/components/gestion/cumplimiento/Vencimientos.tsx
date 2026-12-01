"use client";

// Vencimientos de la ONG y contratos con vencimiento, con alertas antes de vencer.
// Cada documento es un papel de la carpeta con su número de referencia en mono
// y el sello redondo de la asociación con su estado; al renovarlo, se vuelve a sellar.

import { useState } from "react";
import s from "@/app/(panel)/cumplimiento/cumplimiento.module.css";
import { Bar, Pill } from "@/components/ui";
import { Bloque, AsiFunciona, huella } from "@/components/gestion/comun";
import { CONTRATOS, type Contrato, type DocOng } from "@/lib/data/gestion";
import { HOY, dias, fechaCorta, fechaDiaMes, money, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Sello } from "./Sello";

const tono = (d: number | null) => (d === null ? "ok" : d < 0 ? "crit" : d <= 15 ? "crit" : d <= 45 ? "warn" : "ok");
const textoDias = (d: number | null) => (d === null ? "Sin vencimiento" : d < 0 ? `Vencido hace ${-d} días` : d === 0 ? "Vence hoy" : `Vence en ${d} días`);
const palabraSello = (d: number) => (d < 0 ? "Vencido" : d <= 45 ? "Por vencer" : "Vigente");

export function VencimientosOng({ docs, setDocs }: { docs: DocOng[]; setDocs: (f: (d: DocOng[]) => DocOng[]) => void }) {
  const { addAudit, toast } = useStore();
  const [renovados, setRenovados] = useState<string[]>([]);
  const ventana = 120;
  const conVence = docs.filter((d) => d.vence).sort((a, b) => a.vence!.localeCompare(b.vence!));
  const sinVence = docs.filter((d) => !d.vence);
  const proximos = conVence.filter((d) => dias(d.vence!) <= 45);
  const enVentana = conVence.filter((d) => dias(d.vence!) <= ventana);
  const nro = (d: DocOng) => String(docs.findIndex((x) => x.id === d.id) + 1).padStart(2, "0");

  const renovar = (d: DocOng) => {
    setDocs((ds) => ds.map((x) => (x.id === d.id && x.vence ? { ...x, emitido: HOY, vence: sumarDias(x.vence, 365) } : x)));
    setRenovados((r) => (r.includes(d.id) ? r : [...r, d.id]));
    addAudit("Renovación de documentación", `${d.nombre} renovado hasta ${fechaCorta(sumarDias(d.vence!, 365))}`);
    toast(`${d.nombre}: renovación registrada`);
  };

  return (
    <Bloque titulo="Vencimientos de la ONG" idea="Vencimientos de la ONG" accion={proximos.length ? <Pill tone="warn">{proximos.length} en 45 días</Pill> : <Pill tone="ok">Todo al día</Pill>}>
      {/* Regla de 120 días: cada vencimiento es una marca inclinada en el color de su bandera */}
      <div className={s.timeline} role="img" aria-label={`Próximos 120 días: ${enVentana.map((d) => `${d.nombre}, ${textoDias(dias(d.vence!)).toLowerCase()}`).join("; ") || "sin vencimientos"}`}>
        {[0, 30, 60, 90, 120].map((t) => (
          <span key={t} aria-hidden="true">
            <span className={s.tickLine} style={{ left: `${(t / ventana) * 100}%` }} />
            <span className={s.tick} style={{ left: `${(t / ventana) * 100}%`, transform: t === 0 ? "none" : t === ventana ? "translateX(-100%)" : undefined }}>{t === 0 ? "Hoy" : fechaDiaMes(sumarDias(HOY, t))}</span>
          </span>
        ))}
        <span className={s.hoy} style={{ left: 0 }} aria-hidden="true" />
        {enVentana.map((d, i) => {
          const dd = dias(d.vence!);
          const t = tono(dd);
          return <span key={d.id} className={s.dot} title={`${d.nombre}: ${textoDias(dd)}`} style={{ left: `${Math.max(1, (dd / ventana) * 100)}%`, bottom: 10 + (i % 3) * 14, background: `var(--${t})` }} />;
        })}
      </div>
      <ol className={s.docs}>
        {conVence.map((d) => {
          const dd = dias(d.vence!);
          const renovado = renovados.includes(d.id) && dd > 45;
          const palabra = renovado ? "Renovado" : palabraSello(dd);
          return (
            <li key={d.id} className={s.docPapel}>
              <div className={s.docTexto}>
                <span className={s.docRef}>Doc {nro(d)} · {d.tipo} · Ref {huella(d.id + d.emitido).slice(0, 6).toUpperCase()}</span>
                <b>{d.nombre}</b>
                <span className="muted tiny">{d.detalle}</span>
                <span className="muted tiny">{d.responsable} · emitido {fechaCorta(d.emitido)}</span>
                <div className="row" style={{ gap: 6, marginTop: 6 }}>
                  <Pill tone={tono(dd)}>{textoDias(dd)}</Pill>
                  {dd <= 45 && (d.id === "asamblea"
                    ? <button type="button" className="btn ghost sm" onClick={() => document.getElementById("asambleas")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Convocar</button>
                    : <button type="button" className="btn ghost sm" onClick={() => renovar(d)}>Renovar</button>)}
                </div>
              </div>
              <Sello
                key={`${d.id}-${palabra}-${d.vence}`}
                forma="redondo"
                texto={palabra}
                tono={renovado ? "ok" : tono(dd)}
                arriba={`Doc ${nro(d)}`}
                abajo={fechaCorta(d.vence!)}
                semilla={d.id}
                ancho={78}
                estampar={renovado}
                etiqueta={`Sello de ${d.nombre}: ${palabra.toLowerCase()}, vence el ${fechaCorta(d.vence!)}`}
                className={s.docSello}
              />
            </li>
          );
        })}
      </ol>
      <div className="muted tiny" style={{ marginTop: 10 }}>Sin vencimiento: {sinVence.map((d) => d.nombre).join(", ")}.</div>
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
