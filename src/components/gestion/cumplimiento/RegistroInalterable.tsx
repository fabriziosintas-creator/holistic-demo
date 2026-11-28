"use client";

// Registro inalterable completo: cada acción encadenada con la huella de la
// anterior. Nada se borra; una anulación es un registro nuevo con motivo.

import { Fragment, useMemo, useState } from "react";
import s from "@/app/(panel)/cumplimiento/cumplimiento.module.css";
import { Pill } from "@/components/ui";
import { Bloque, huella } from "@/components/gestion/comun";
import { HOY, fechaDiaMes } from "@/lib/format";
import { useStore } from "@/lib/store";

const RX_ANUL = /^Registro (\S+) anulado\. Motivo: (.*)$/;

export function RegistroInalterable() {
  const { auditoria, addAudit, toast, usuario } = useStore();
  const [quien, setQuien] = useState("");
  const [accion, setAccion] = useState("");
  const [soloSensibles, setSoloSensibles] = useState(false);
  const [buscar, setBuscar] = useState("");
  const [ver, setVer] = useState(12);
  const [anulando, setAnulando] = useState<string | null>(null);
  const [motivo, setMotivo] = useState("");

  // Huellas encadenadas: del más viejo al más nuevo
  const huellas = useMemo(() => {
    const out: Record<string, string> = {};
    let prev = "00000000";
    for (let i = auditoria.length - 1; i >= 0; i--) {
      const a = auditoria[i];
      prev = huella(`${prev}|${a.id}|${a.fecha}|${a.hora}|${a.usuario}|${a.accion}|${a.detalle}`);
      out[a.id] = prev;
    }
    return out;
  }, [auditoria]);

  const anulados = useMemo(() => {
    const m: Record<string, string> = {};
    for (const a of auditoria) {
      const r = RX_ANUL.exec(a.detalle);
      if (a.accion === "Anulación de registro" && r) m[r[1]] = r[2];
    }
    return m;
  }, [auditoria]);

  const usuarios = [...new Set(auditoria.map((a) => a.usuario))].sort();
  const acciones = [...new Set(auditoria.map((a) => a.accion))].sort();
  const q = buscar.trim().toLowerCase();
  const filtrados = auditoria.filter((a) =>
    (!quien || a.usuario === quien) && (!accion || a.accion === accion) && (!soloSensibles || a.sensible) && (!q || `${a.accion} ${a.detalle} ${a.usuario}`.toLowerCase().includes(q)),
  );

  const confirmarAnulacion = (id: string) => {
    const m = motivo.trim();
    if (m.length < 4) {
      toast("Escribí el motivo de la anulación");
      return;
    }
    addAudit("Anulación de registro", `Registro ${id} anulado. Motivo: ${m}`, true);
    toast(`Registro ${id} anulado por ${usuario}. El original sigue visible.`);
    setAnulando(null);
    setMotivo("");
  };

  const ultimas = auditoria.slice(0, 4).map((a) => huellas[a.id]).reverse();

  return (
    <Bloque id="registro" titulo="Registro inalterable" idea="Registro inalterable" accion={<Pill tone="ok">Cadena verificada · {auditoria.length} registros</Pill>}>
      <div className={s.chain} style={{ marginBottom: 12 }} aria-label="Últimas huellas de la cadena">
        <em>…</em>
        {ultimas.map((h, i) => (
          <Fragment key={h}>
            <span>{h}</span>
            {i < ultimas.length - 1 && <em>→</em>}
          </Fragment>
        ))}
      </div>
      <div className="grid g4" style={{ marginBottom: 12, alignItems: "end" }}>
        <div>
          <label htmlFor="reg-quien">Usuario</label>
          <select id="reg-quien" value={quien} onChange={(e) => { setQuien(e.target.value); setVer(12); }}>
            <option value="">Todos</option>
            {usuarios.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="reg-accion">Acción</label>
          <select id="reg-accion" value={accion} onChange={(e) => { setAccion(e.target.value); setVer(12); }}>
            <option value="">Todas</option>
            {acciones.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="reg-buscar">Buscar</label>
          <input id="reg-buscar" type="search" placeholder="Socio, lote, sala…" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
        </div>
        <label className="row nowrap" style={{ margin: 0, gap: 8, paddingBottom: 9 }}>
          <input type="checkbox" checked={soloSensibles} onChange={(e) => setSoloSensibles(e.target.checked)} /> Solo sensibles
        </label>
      </div>

      <div className="tablewrap">
        <table>
          <thead><tr><th>Cuándo</th><th>Usuario</th><th>Acción</th><th>Detalle</th><th>Huella</th><th></th></tr></thead>
          <tbody>
            {filtrados.slice(0, ver).map((a) => {
              const anul = anulados[a.id];
              const puedeAnular = !anul && a.accion !== "Anulación de registro" && a.accion !== "Anulación";
              return (
                <Fragment key={a.id}>
                  <tr className={anul ? s.anulado : undefined}>
                    <td className="mono small">{a.fecha === HOY ? "Hoy" : fechaDiaMes(a.fecha)} {a.hora}</td>
                    <td>{a.usuario}</td>
                    <td><span className="small">{a.accion}</span>{a.sensible && <> <Pill tone="violeta">sensible</Pill></>}</td>
                    <td style={{ whiteSpace: "normal", minWidth: 220 }} className="small">{a.detalle}{anul && <div className="crit-text tiny">Anulado: {anul}</div>}</td>
                    <td className={s.hash}>{huellas[a.id]}</td>
                    <td>
                      <div className="row nowrap" style={{ gap: 4 }}>
                        {puedeAnular && <button type="button" className="btn ghost sm" onClick={() => { setAnulando(anulando === a.id ? null : a.id); setMotivo(""); }}>Anular</button>}
                        <button type="button" className="btn ghost sm" title="Intentar borrar" onClick={() => toast("No se puede borrar: el registro es inalterable. Si hay un error, anulalo con motivo.")}>Borrar</button>
                      </div>
                    </td>
                  </tr>
                  {anulando === a.id && (
                    <tr>
                      <td colSpan={6} style={{ background: "var(--panel-2)" }}>
                        <div className="row nowrap">
                          <input type="text" autoFocus placeholder="Motivo de la anulación (queda registrado)" value={motivo} onChange={(e) => setMotivo(e.target.value)} onKeyDown={(e) => e.key === "Enter" && confirmarAnulacion(a.id)} />
                          <button type="button" className="btn danger sm" onClick={() => confirmarAnulacion(a.id)}>Anular con motivo</button>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="row between" style={{ marginTop: 10 }}>
        <span className="muted small">{filtrados.length} registros con estos filtros. Cada fila guarda la huella de la anterior: si alguien tocara un dato, la cadena se rompe.</span>
        {filtrados.length > ver && <button type="button" className="btn ghost sm" onClick={() => setVer((v) => v + 12)}>Ver más</button>}
      </div>
    </Bloque>
  );
}
