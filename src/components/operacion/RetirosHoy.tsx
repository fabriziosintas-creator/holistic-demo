"use client";

// Retiros de hoy con anulación con motivo. Nunca se borra: queda tachado y en el registro.

import { useState } from "react";
import { GEN } from "@/lib/data";
import { MOTIVOS_ANULACION } from "@/lib/data/operacion";
import { HOY } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Modal } from "@/components/ui";
import type { ItemCola } from "./RetiroExpress";

export function RetirosHoy({ cola }: { cola: ItemCola[] }) {
  const { retiros, socio, anularRetiro } = useStore();
  const [anular, setAnular] = useState<string | null>(null);
  const [motivo, setMotivo] = useState("");
  const hoy = retiros.filter((r) => r.fecha === HOY);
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
    <div className="card">
      <div className="card-head">
        <h2>Retiros de hoy</h2>
        <span className="small muted">{hoy.filter((r) => !r.anulado).length} retiros · {hoy.filter((r) => !r.anulado).reduce((a, r) => a + r.gramos, 0)} g · las anulaciones quedan registradas</span>
      </div>
      <div className="tablewrap">
        <table>
          <thead>
            <tr><th>Hora</th><th>Socio</th><th>Genética</th><th>Gramos</th><th>Lote</th><th>Operador</th><th /></tr>
          </thead>
          <tbody>
            {cola.map((c) => (
              <tr key={c.id}>
                <td className="mono">{c.hora}</td>
                <td>{socio(c.socio)?.nombre} <span className="muted">#{c.socio}</span></td>
                <td><span className="swatch" style={{ background: GEN[c.gen].color }} />{GEN[c.gen].nombre}</td>
                <td>{c.gramos} g</td>
                <td className="muted">se asigna al sincronizar</td>
                <td className="muted">tablet</td>
                <td><span className="pill warn">En cola, sin internet</span></td>
              </tr>
            ))}
            {hoy.map((r) => (
              <tr key={r.id} style={r.anulado ? { opacity: 0.6 } : undefined}>
                <td className="mono">{r.hora}</td>
                <td style={r.anulado ? { textDecoration: "line-through" } : undefined}>{socio(r.socio)?.nombre} <span className="muted">#{r.socio}</span></td>
                <td><span className="swatch" style={{ background: GEN[r.gen].color }} />{GEN[r.gen].nombre}</td>
                <td style={r.anulado ? { textDecoration: "line-through" } : undefined}>{r.gramos} g</td>
                <td className="mono small">{r.lote}</td>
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
          </tbody>
        </table>
      </div>

      <Modal open={!!r0} onClose={cerrar} title="Anular retiro">
        {r0 && (
          <div className="stack">
            <p className="small" style={{ margin: 0 }}>
              {r0.gramos} g de {GEN[r0.gen].nombre} a {socio(r0.socio)?.nombre} (#{r0.socio}), {r0.hora} h, lote {r0.lote}.
            </p>
            <p className="note" style={{ margin: 0 }}>El retiro no se borra: queda tachado, con el motivo, la hora y quién lo anuló. Los gramos vuelven al lote y al cupo del socio.</p>
            <div>
              <label htmlFor="motivo">Motivo (obligatorio)</label>
              <div className="chips" style={{ marginBottom: 8 }}>
                {MOTIVOS_ANULACION.map((m) => (
                  <button key={m} type="button" className={`chip ${motivo === m ? "on" : ""}`} onClick={() => setMotivo(m)}>{m}</button>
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
    </div>
  );
}
