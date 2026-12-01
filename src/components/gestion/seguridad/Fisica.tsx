"use client";

// Bóveda de stock (conteo obligatorio al abrir y cerrar) y botón de pánico.

import { useEffect, useState } from "react";
import s from "@/app/(panel)/seguridad/seguridad.module.css";
import { Modal, Pill } from "@/components/ui";
import { AsiFunciona, Bloque } from "@/components/gestion/comun";
import { GEN } from "@/lib/data";
import { HOY, fmt, horaAhora } from "@/lib/format";
import { useStore } from "@/lib/store";

export interface Conteo {
  momento: "Apertura" | "Cierre";
  hora: string;
  quien: string;
  diferencias: { lote: string; sistema: number; contado: number }[];
}

export function Boveda({ conteos, setConteos }: { conteos: Conteo[]; setConteos: (f: (c: Conteo[]) => Conteo[]) => void }) {
  const { lotes, retiros, usuario, addAudit, toast } = useStore();
  const enBoveda = lotes.filter((l) => (l.estado === "Disponible" || l.estado === "Cuarentena") && l.stock > 0);
  const [contando, setContando] = useState(false);
  const [valores, setValores] = useState<Record<string, string>>({});
  const gHoy = retiros.filter((r) => r.fecha === HOY && !r.anulado).reduce((a, r) => a + r.gramos, 0);
  const total = enBoveda.reduce((a, l) => a + l.stock, 0);

  const empezar = () => {
    setValores(Object.fromEntries(enBoveda.map((l) => [l.id, String(l.stock)])));
    setContando(true);
  };

  const cerrar = () => {
    const diferencias = enBoveda.map((l) => ({ lote: l.id, sistema: l.stock, contado: +(valores[l.id] ?? l.stock) })).filter((d) => d.contado !== d.sistema);
    const c: Conteo = { momento: "Cierre", hora: horaAhora(), quien: usuario, diferencias };
    setConteos((l) => [c, ...l]);
    setContando(false);
    if (diferencias.length) {
      const g = diferencias.reduce((a, d) => a + d.contado - d.sistema, 0);
      addAudit("Diferencia en bóveda", `Conteo de cierre con ${diferencias.length === 1 ? "1 diferencia" : `${diferencias.length} diferencias`} (${g > 0 ? "+" : ""}${g} g): ${diferencias.map((d) => `${d.lote} ${d.contado - d.sistema > 0 ? "+" : ""}${d.contado - d.sistema} g`).join(", ")}`, true);
      toast(`Diferencia de ${g} g en la bóveda: aviso inmediato a la directiva`);
    } else {
      addAudit("Conteo de bóveda", `Conteo de cierre sin diferencias: ${fmt(total)} g en ${enBoveda.length} lotes`);
      toast("Bóveda cerrada: el conteo coincide con el sistema");
    }
  };

  const ultimo = conteos[0];

  return (
    <Bloque titulo="Bóveda de stock" idea="Bóveda de stock" accion={ultimo?.diferencias.length ? <Pill tone="crit">Diferencia sin resolver</Pill> : <Pill tone="ok">Conteos al día</Pill>}>
      <div className="stack tight">
        {conteos.map((c, i) => (
          <div key={i} className="row between small" style={{ borderBottom: "1px dashed var(--line)", paddingBottom: 6 }}>
            <span><b>{c.momento}</b> · {c.hora} · {c.quien}</span>
            {c.diferencias.length ? <Pill tone="crit">{c.diferencias.length === 1 ? "1 diferencia" : `${c.diferencias.length} diferencias`}</Pill> : <Pill tone="ok">Coincide</Pill>}
          </div>
        ))}
      </div>
      {!contando ? (
        <div className="stack" style={{ marginTop: 12 }}>
          <div className="small muted">Hoy salieron {gHoy} g en retiros. El sistema espera {fmt(total)} g en {enBoveda.length} lotes (incluye cuarentena, separada).</div>
          <button type="button" className="btn green" onClick={empezar}>Cerrar la bóveda con conteo</button>
        </div>
      ) : (
        <div className="stack" style={{ marginTop: 12 }}>
          <div className="tablewrap">
            <table>
              <thead><tr><th>Lote</th><th>Sistema</th><th>Contado (g)</th><th></th></tr></thead>
              <tbody>
                {enBoveda.map((l) => {
                  const v = +(valores[l.id] ?? l.stock);
                  const dif = v - l.stock;
                  return (
                    <tr key={l.id}>
                      <td className="small"><span className="swatch" style={{ background: GEN[l.gen].color }} />{l.id}{l.estado === "Cuarentena" && <div className="tiny warn-text">cuarentena</div>}</td>
                      <td className="mono small">{fmt(l.stock)} g</td>
                      <td><input type="number" aria-label={`Contado de ${l.id}`} value={valores[l.id] ?? ""} onChange={(e) => setValores((m) => ({ ...m, [l.id]: e.target.value }))} style={{ width: 90, padding: "4px 6px" }} /></td>
                      <td>{dif !== 0 && <span className={dif < 0 ? "crit-text small" : "warn-text small"}>{dif > 0 ? "+" : ""}{dif} g</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="row">
            <button type="button" className="btn ghost sm" onClick={() => setValores((m) => ({ ...m, [enBoveda[0].id]: String(enBoveda[0].stock - 5) }))}>Simular un faltante de 5 g</button>
            <button type="button" className="btn green sm" onClick={cerrar}>Confirmar conteo y cerrar</button>
          </div>
        </div>
      )}
      <AsiFunciona>la bóveda solo abre con credencial de Dispensa o Presidencia y no se puede cerrar sin cargar el conteo; cualquier diferencia avisa a la directiva.</AsiFunciona>
    </Bloque>
  );
}

export function BotonPanico() {
  const { usuario, addAudit, toast } = useStore();
  const [confirmar, setConfirmar] = useState(false);
  const [activa, setActiva] = useState<{ hora: string; desde: number } | null>(null);
  const [seg, setSeg] = useState(0);
  const [motivo, setMotivo] = useState("");

  useEffect(() => {
    if (!activa) return;
    const id = setInterval(() => setSeg(Math.floor((Date.now() - activa.desde) / 1000)), 1000);
    return () => clearInterval(id);
  }, [activa]);

  const disparar = () => {
    setConfirmar(false);
    setSeg(0);
    setActiva({ hora: horaAhora(), desde: Date.now() });
    addAudit("Botón de pánico", `${usuario} activó el botón de pánico desde la sede`, true);
    toast("Alarma enviada: directiva y servicio de seguridad avisados con la ubicación");
  };

  const cancelar = () => {
    addAudit("Botón de pánico", `Alarma cancelada por ${usuario}. Motivo: ${motivo.trim() || "falsa alarma"}`, true);
    toast("Alarma cancelada. Queda registrada con el motivo.");
    setActiva(null);
    setMotivo("");
  };

  return (
    <Bloque titulo="Botón de pánico" idea="Botón de pánico" accion={activa ? <Pill tone="crit">Alarma activa</Pill> : <Pill>Simulación</Pill>}>
      {!activa ? (
        <div style={{ textAlign: "center" }}>
          <button type="button" className={s.panico} onClick={() => setConfirmar(true)}>Pánico</button>
          <p className="small muted" style={{ margin: 0 }}>Está en la app de todo el equipo. Pide confirmación para evitar toques sin querer.</p>
        </div>
      ) : (
        <div className="stack">
          <div style={{ textAlign: "center" }}>
            <button type="button" className={`${s.panico} ${s.activo}`} aria-label="Alarma activa">{String(Math.floor(seg / 60)).padStart(2, "0")}:{String(seg % 60).padStart(2, "0")}</button>
          </div>
          <div className="stack tight small">
            <div className="row between"><span>Gonzalo P. (presidente)</span><Pill tone="ok">Avisado · WhatsApp y llamada</Pill></div>
            <div className="row between"><span>Carla D. (tesorera)</span><Pill tone="ok">Avisada</Pill></div>
            <div className="row between"><span>Servicio de seguridad</span><Pill tone="ok">En camino</Pill></div>
            <div className="muted tiny">Ubicación enviada: sede del club (coordenadas de ejemplo) · activada a las {activa.hora} por {usuario}</div>
          </div>
          <div className="row nowrap">
            <input type="text" placeholder="Motivo de la cancelación" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
            <button type="button" className="btn ghost sm" onClick={cancelar}>Cancelar alarma</button>
          </div>
        </div>
      )}
      <Modal open={confirmar} onClose={() => setConfirmar(false)} title="¿Activar el botón de pánico?">
        <div className="stack">
          <p className="small" style={{ margin: 0 }}>Se avisa ya mismo a la directiva y al servicio de seguridad con la ubicación de la sede. Es una simulación: no se manda ningún aviso real.</p>
          <div className="row" style={{ justifyContent: "flex-end" }}>
            <button type="button" className="btn ghost" onClick={() => setConfirmar(false)}>No, volver</button>
            <button type="button" className="btn danger" onClick={disparar}>Sí, activar</button>
          </div>
        </div>
      </Modal>
    </Bloque>
  );
}
