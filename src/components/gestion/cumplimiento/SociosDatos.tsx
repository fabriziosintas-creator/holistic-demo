"use client";

// Límites legales configurados, consentimientos firmados, registro de accesos a
// datos sensibles y alertas de cambios normativos.

import { useState } from "react";
import { Bar, Pill } from "@/components/ui";
import { AsiFunciona, Bloque, personaPorNombre } from "@/components/gestion/comun";
import { DOCUMENTOS_ALTA, NORMATIVA, type Limites } from "@/lib/data/gestion";
import { HOY, fechaCorta, fechaDiaMes, fmt } from "@/lib/format";
import { useStore } from "@/lib/store";

export function LimitesLegales({ limites, setLimites }: { limites: Limites; setLimites: (l: Limites) => void }) {
  const { socios, retiros, salas, stock, lotes, actualizarSocio, addAudit, toast } = useStore();
  const destacados = socios.filter((x) => x.destacado);
  const [socioN, setSocioN] = useState(destacados[0]?.n ?? 0);
  const [nuevoCupo, setNuevoCupo] = useState(50);
  const [borrador, setBorrador] = useState<Partial<Record<keyof Limites, string>>>({});

  const maxCupo = Math.max(...socios.map((x) => x.cupo));
  const mes = retiros.filter((r) => r.fecha.startsWith(HOY.slice(0, 7)) && !r.anulado);
  const maxRetiro = Math.max(0, ...mes.map((r) => r.gramos));
  const maxPlantas = Math.max(...salas.map((x) => x.plantas.length));
  const stockSede = Object.values(stock).reduce((a, b) => a + b, 0) + lotes.filter((l) => l.estado === "Cuarentena").reduce((a, l) => a + l.stock, 0);

  const filas: { k: keyof Limites; label: string; actual: number; unidad: string; nota: string }[] = [
    { k: "cupoMaxMensual", label: "Cupo máximo por socio por mes", actual: maxCupo, unidad: "g", nota: "cupo más alto asignado" },
    { k: "maxPorRetiro", label: "Máximo por retiro", actual: maxRetiro, unidad: "g", nota: "retiro más grande de noviembre" },
    { k: "plantasPorSala", label: "Plantas por sala autorizada", actual: maxPlantas, unidad: "", nota: "sala con más plantas" },
    { k: "stockMaxSede", label: "Stock máximo en la sede", actual: stockSede, unidad: "g", nota: "stock actual, con cuarentena" },
  ];

  const cambiarLimite = (k: keyof Limites, v: number, actual: number, label: string) => {
    setBorrador((b) => ({ ...b, [k]: undefined }));
    if (!Number.isFinite(v) || v <= 0 || v === limites[k]) return;
    if (v < actual) {
      toast(`No se puede bajar "${label}" a ${fmt(v)}: hoy ya hay ${fmt(actual)}. Primero ajustá los datos.`);
      addAudit("Intento bloqueado", `Bajar "${label}" a ${v} con valores actuales de ${actual}`, true);
      return;
    }
    setLimites({ ...limites, [k]: v });
    addAudit("Límite legal", `"${label}" pasa de ${limites[k]} a ${v}`, true);
    toast(`Límite actualizado: ${label} ${fmt(v)}`);
  };

  const probar = () => {
    const socio = socios.find((x) => x.n === socioN);
    if (!socio) return;
    if (nuevoCupo > limites.cupoMaxMensual) {
      toast(`Bloqueado: ${nuevoCupo} g supera el máximo legal de ${limites.cupoMaxMensual} g`);
      addAudit("Intento bloqueado", `Asignar ${nuevoCupo} g de cupo a ${socio.nombre} (#${socio.n}), máximo legal ${limites.cupoMaxMensual} g`, true);
      return;
    }
    if (nuevoCupo < socio.usado) {
      toast(`No: ${socio.nombre} ya retiró ${socio.usado} g este mes`);
      return;
    }
    actualizarSocio(socio.n, { cupo: nuevoCupo });
    addAudit("Cambio de cupo", `${socio.nombre} (#${socio.n}) pasa de ${socio.cupo} g a ${nuevoCupo} g por mes, según su REPROCANN`, true);
    toast(`Cupo de ${socio.nombre} actualizado a ${nuevoCupo} g`);
  };

  return (
    <Bloque titulo="Límites legales configurados" idea="Límites legales configurados">
      <div className="stack">
        {filas.map((f) => (
          <div key={f.k}>
            <div className="row between small" style={{ marginBottom: 4 }}>
              <span>{f.label}</span>
              <span className="row nowrap" style={{ gap: 6 }}>
                <span className="muted tiny">{f.nota}: {fmt(f.actual)} {f.unidad} de</span>
                <input type="number" aria-label={f.label} value={borrador[f.k] ?? String(limites[f.k])} onChange={(e) => setBorrador((b) => ({ ...b, [f.k]: e.target.value }))} onBlur={(e) => cambiarLimite(f.k, +e.target.value, f.actual, f.label)} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} style={{ width: 82, padding: "4px 6px" }} />
                <span className="muted tiny">{f.unidad}</span>
              </span>
            </div>
            <Bar value={f.actual} max={limites[f.k]} color={f.actual / limites[f.k] > 0.9 ? "var(--warn)" : "var(--verde)"} />
          </div>
        ))}
      </div>
      <div className="divider" />
      <b className="small">Probá la regla</b>
      <div className="grid g3" style={{ marginTop: 8, alignItems: "end" }}>
        <div>
          <label htmlFor="lim-socio">Socio</label>
          <select id="lim-socio" value={socioN} onChange={(e) => setSocioN(+e.target.value)}>
            {destacados.map((x) => <option key={x.n} value={x.n}>{x.nombre} · cupo {x.cupo} g</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="lim-cupo">Nuevo cupo mensual (g)</label>
          <input id="lim-cupo" type="number" value={nuevoCupo} onChange={(e) => setNuevoCupo(+e.target.value)} />
        </div>
        <button type="button" className="btn" onClick={probar}>Guardar cupo</button>
      </div>
      <AsiFunciona>los máximos quedan como reglas: ni la dispensa ni la carga de socios dejan pasarlos, y cada intento queda registrado.</AsiFunciona>
    </Bloque>
  );
}

export function Consentimientos() {
  const { socios, actualizarSocio, addAudit, toast } = useStore();
  const [enviando, setEnviando] = useState<number[]>([]);
  const firmados = socios.filter((x) => x.consentimientoDatos).length;
  const docOk = socios.filter((x) => x.documentacionCompleta).length;
  const pendientes = socios.filter((x) => !x.consentimientoDatos);
  const pct = [docOk, docOk, firmados].map((n) => Math.round((n / socios.length) * 100));

  const enviar = (n: number, nombre: string) => {
    setEnviando((e) => [...e, n]);
    toast(`Link de firma enviado por WhatsApp a ${nombre}`);
    setTimeout(() => {
      actualizarSocio(n, { consentimientoDatos: true });
      addAudit("Consentimiento firmado", `${nombre} (#${n}) firmó la política de datos personales con firma digital`, true);
      toast(`${nombre} firmó el consentimiento`);
      setEnviando((e) => e.filter((x) => x !== n));
    }, 1600);
  };

  return (
    <Bloque titulo="Consentimientos firmados" idea="Consentimientos firmados" accion={<Pill tone={pendientes.length ? "warn" : "ok"}>{pendientes.length ? `${pendientes.length} sin firmar` : "Todos firmados"}</Pill>}>
      <div className="stack tight">
        {DOCUMENTOS_ALTA.map((d, i) => (
          <div key={d}>
            <div className="row between small"><span>{d}</span><span className="mono">{pct[i]}%</span></div>
            <Bar value={pct[i]} color={pct[i] === 100 ? "var(--verde)" : "var(--warn)"} />
          </div>
        ))}
      </div>
      <div className="divider" />
      {pendientes.length === 0 ? (
        <div className="empty">Todos los socios firmaron los tres documentos.</div>
      ) : (
        <div className="stack tight">
          {pendientes.slice(0, 6).map((x) => (
            <div key={x.n} className="row between small">
              <span>{x.nombre} <span className="muted">#{x.n} · política de datos</span></span>
              <button type="button" className="btn ghost sm" disabled={enviando.includes(x.n)} onClick={() => enviar(x.n, x.nombre)}>{enviando.includes(x.n) ? "Esperando firma…" : "Enviar para firmar"}</button>
            </div>
          ))}
          {pendientes.length > 6 && <span className="muted tiny">y {pendientes.length - 6} más</span>}
        </div>
      )}
      <AsiFunciona>al darse de alta, el socio firma desde el celular el reglamento, el consentimiento informado y la política de datos; la firma queda con fecha, hora y huella.</AsiFunciona>
    </Bloque>
  );
}

const ROLES_SALUD = ["presidencia", "dispensa"];

export function AccesosSensibles() {
  const { auditoria, socios, usuario, rol, addAudit, toast } = useStore();
  const sensibles = auditoria.filter((a) => a.sensible);
  const fichas = sensibles.filter((a) => a.accion.toLowerCase().includes("ficha"));

  const consultar = () => {
    const socio = socios.filter((x) => x.destacado)[sensibles.length % 16];
    addAudit("Consulta de ficha de salud", `Ficha de ${socio.nombre} (#${socio.n})`, true);
    toast(ROLES_SALUD.includes(rol) ? `Consulta registrada: ${usuario} miró la ficha de ${socio.nombre}` : `Registrado y marcado para revisar: ${usuario} no debería ver fichas de salud`);
  };

  return (
    <Bloque titulo="Registro de accesos a datos sensibles" idea="Registro de accesos a datos sensibles" accion={<button type="button" className="btn ghost sm" onClick={consultar}>Simular consulta de ficha</button>}>
      <div className="row small muted" style={{ marginBottom: 8 }}>
        <span>{fichas.length === 1 ? "1 consulta" : `${fichas.length} consultas`} de fichas de salud</span>·<span>{sensibles.length} movimientos sensibles en total</span>·<span>Ven fichas: Presidencia y Dispensa</span>
      </div>
      <div className="tablewrap">
        <table>
          <thead><tr><th>Cuándo</th><th>Quién</th><th>Qué</th><th></th></tr></thead>
          <tbody>
            {sensibles.slice(0, 8).map((a) => {
              const p = personaPorNombre(a.usuario);
              const fuera = a.accion.toLowerCase().includes("ficha") && p && !ROLES_SALUD.includes(p.rol);
              return (
                <tr key={a.id}>
                  <td className="mono small">{a.fecha === HOY ? "Hoy" : fechaDiaMes(a.fecha)} {a.hora}</td>
                  <td>{a.usuario}</td>
                  <td style={{ whiteSpace: "normal" }}><b className="small">{a.accion}</b><div className="muted tiny">{a.detalle}</div></td>
                  <td>{fuera ? <Pill tone="warn">Revisar: rol sin permiso</Pill> : <Pill tone="ok">Autorizado</Pill>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <AsiFunciona>cada vez que alguien abre una ficha de salud queda quién, cuándo y desde qué rol. Si el rol no corresponde, avisa a la presidencia.</AsiFunciona>
    </Bloque>
  );
}

export function AlertasNormativas() {
  const { toast, addAudit } = useStore();
  const [leidas, setLeidas] = useState<string[]>([]);
  return (
    <Bloque titulo="Alertas de cambios normativos" idea="Alertas de cambios normativos" accion={<button type="button" className="btn ghost sm" onClick={() => { toast("Resumen de noviembre enviado a la comisión por WhatsApp"); addAudit("Resumen normativo", "Se envió el resumen mensual de novedades a la comisión"); }}>Enviar a la comisión</button>}>
      <p className="small muted" style={{ marginTop: -4 }}>Resumen de noviembre explicado en simple. Contenido de ejemplo, no es normativa real.</p>
      <div className="stack">
        {NORMATIVA.map((n) => {
          const leida = leidas.includes(n.id);
          return (
            <div key={n.id} className="card flat" style={{ padding: 12, opacity: leida ? 0.6 : 1 }}>
              <div className="row between">
                <b className="small">{n.titulo}</b>
                <div className="row" style={{ gap: 6 }}>
                  <Pill tone={n.impacto === "Alto" ? "crit" : n.impacto === "Medio" ? "warn" : "info"}>Impacto {n.impacto.toLowerCase()}</Pill>
                  <span className="muted tiny">{fechaCorta(n.fecha)}</span>
                </div>
              </div>
              <p className="small" style={{ margin: "4px 0" }}>{n.enSimple}</p>
              <div className="row between">
                <span className="tiny muted"><b style={{ color: "var(--fg)" }}>Qué hacemos:</b> {n.queHacer}</span>
                {!leida && <button type="button" className="btn ghost sm" onClick={() => setLeidas((l) => [...l, n.id])}>Marcar leída</button>}
              </div>
            </div>
          );
        })}
      </div>
    </Bloque>
  );
}
