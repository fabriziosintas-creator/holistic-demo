"use client";

// Retiros de hoy como planilla de telemetría (hora, lote y gramos en mono, el color
// de la genética al costado de la hora). Anulación con motivo: nunca se borra,
// queda tachado y en el registro.

import { useState, type CSSProperties } from "react";
import { Bandera } from "@/components/carrera";
import { Modal } from "@/components/ui";
import { GEN } from "@/lib/data";
import { MOTIVOS_ANULACION } from "@/lib/data/operacion";
import { HOY } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { ItemCola } from "./RetiroExpress";
import s from "./operacion.module.css";

export function RetirosHoy({ cola }: { cola: ItemCola[] }) {
  const { retiros, socio, anularRetiro } = useStore();
  const [anular, setAnular] = useState<string | null>(null);
  const [motivo, setMotivo] = useState("");
  const hoy = retiros.filter((r) => r.fecha === HOY);
  const validos = hoy.filter((r) => !r.anulado);
  const r0 = anular ? retiros.find((r) => r.id === anular) : undefined;

  const cerrar = () => {
    setAnular(null);
    setMotivo("");
  };

  const confirmar = () => {
    if (!anular || motivo.trim().length < 4) return;
    anularRetiro(anular, motivo.trim());
    cerrar();
  };

  return (
    <section className={`card etq ${s.planillaCaja}`}>
      <div className="card-head">
        <h2>Retiros de hoy</h2>
        <span className={s.planillaResumen}>
          <b>{validos.length}</b> retiros · <b>{validos.reduce((a, r) => a + r.gramos, 0)} g</b> · las anulaciones quedan registradas
        </span>
      </div>
      <div className="tablewrap">
        <table className={s.planilla}>
          <thead>
            <tr><th>Hora</th><th>Socio</th><th>Genética</th><th className={s.der}>Gramos</th><th>Lote</th><th>Operador</th><th /></tr>
          </thead>
          <tbody>
            {cola.map((c) => (
              <tr key={c.id} className={s.filaCola} style={{ "--c": "var(--amarilla)" } as CSSProperties}>
                <td className={s.hora}>{c.hora}</td>
                <td>{socio(c.socio)?.nombre} <span className={s.socioN}>#{c.socio}</span></td>
                <td><span className="swatch" style={{ background: GEN[c.gen].color }} />{GEN[c.gen].nombre}</td>
                <td className={s.gramos}>{c.gramos} g</td>
                <td className="muted small">se asigna al sincronizar</td>
                <td className="muted small">tablet</td>
                {/* Amarilla: quedó guardado, falta sincronizar */}
                <td><span className={s.enColaTag}><Bandera tipo="amarilla" size={14} />En cola, sin internet</span></td>
              </tr>
            ))}
            {hoy.map((r, i) => (
              <tr key={r.id} className={r.anulado ? s.anulada : ""} style={{ "--c": r.anulado ? "var(--line-2)" : GEN[r.gen].color, animationDelay: `${Math.min(i, 8) * 40}ms` } as CSSProperties}>
                <td className={s.hora}>{r.hora}</td>
                <td><span className={r.anulado ? s.tachado : ""}>{socio(r.socio)?.nombre}</span> <span className={s.socioN}>#{r.socio}</span></td>
                <td><span className="swatch" style={{ background: GEN[r.gen].color }} />{GEN[r.gen].nombre}</td>
                <td className={`${s.gramos} ${r.anulado ? s.tachado : ""}`}>{r.gramos} g</td>
                <td className={s.lote}>{r.lote}</td>
                <td className="small">{r.operador}</td>
                <td>
                  {r.anulado ? (
                    <span className="pill crit" title={r.anulado}>Anulado: {r.anulado.length > 28 ? r.anulado.slice(0, 28) + "…" : r.anulado}</span>
                  ) : (
                    <button type="button" className="btn danger sm" onClick={() => setAnular(r.id)}>Anular</button>
                  )}
                </td>
              </tr>
            ))}
            {hoy.length === 0 && cola.length === 0 && (
              <tr><td colSpan={7} className="muted small">Todavía no hubo retiros hoy.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={!!r0} onClose={cerrar} title="Anular retiro">
        {r0 && (
          <div className="stack">
            <p className="small" style={{ margin: 0 }}>
              {r0.gramos} g de {GEN[r0.gen].nombre} a {socio(r0.socio)?.nombre} (#{r0.socio}), <span className="mono">{r0.hora}</span> h, lote <span className="mono">{r0.lote}</span>.
            </p>
            <p className="note" style={{ margin: 0 }}>El retiro no se borra: queda tachado, con el motivo, la hora y quién lo anuló. Los gramos vuelven al lote y al cupo del socio.</p>
            <div>
              <label htmlFor="motivo">Motivo (obligatorio)</label>
              <div className="chips" style={{ marginBottom: 8 }}>
                {MOTIVOS_ANULACION.map((m) => (
                  <button key={m} type="button" className={`chip ${motivo === m ? "on" : ""}`} aria-pressed={motivo === m} onClick={() => setMotivo(m)}>{m}</button>
                ))}
              </div>
              <input id="motivo" type="text" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Contá qué pasó" />
            </div>
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="btn ghost" onClick={cerrar}>Cancelar</button>
              <button type="button" className="btn danger" disabled={motivo.trim().length < 4} onClick={confirmar}>Anular con este motivo</button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
