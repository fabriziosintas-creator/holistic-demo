"use client";

// Roles y permisos finos (matriz armada con el menú real), delegación temporal
// y registro de quién hizo qué.

import { Fragment, useState } from "react";
import s from "@/app/(panel)/equipo/equipo.module.css";
import { Icono } from "@/components/Icono";
import { BarsH, Pill } from "@/components/ui";
import { AsiFunciona, Avatar, Bloque, COLOR_PERSONA, nombrePersona, personaPorNombre } from "@/components/gestion/comun";
import { EQUIPO, ROLES, type Rol } from "@/lib/data";
import { COMISION, DELEGACIONES_INICIALES, type Delegacion } from "@/lib/data/gestion";
import { HOY, dias, fechaCorta, fechaDiaMes, sumarDias } from "@/lib/format";
import { NAV } from "@/lib/nav";
import { useStore } from "@/lib/store";

/** Módulos donde un cambio de permiso pide doble aprobación. */
const SENSIBLES = ["/socios", "/dispensa", "/salud", "/finanzas", "/cumplimiento", "/seguridad", "/trazabilidad"];

interface Pendiente {
  href: string;
  label: string;
  rol: Rol;
  nuevo: boolean;
  aprobo: string[];
}

export function RolesPermisos() {
  const { rol, usuario, addAudit, toast } = useStore();
  const [cambios, setCambios] = useState<Record<string, boolean>>({});
  const [pend, setPend] = useState<Pendiente[]>([]);
  const clave = (href: string, r: Rol) => `${href}|${r}`;
  const tiene = (href: string, roles: Rol[], r: Rol) => r === "presidencia" || (cambios[clave(href, r)] ?? roles.includes(r));

  const aplicar = (p: Pendiente) => {
    setCambios((c) => ({ ...c, [clave(p.href, p.rol)]: p.nuevo }));
    addAudit("Cambio de permiso", `${ROLES.find((r) => r.id === p.rol)?.nombre} ${p.nuevo ? "ahora ve" : "ya no ve"} ${p.label}. Aprobado por ${p.aprobo.join(" y ")}`, true);
  };

  const tocar = (href: string, label: string, roles: Rol[], r: Rol) => {
    if (r === "presidencia") {
      toast("Presidencia ve todo siempre");
      return;
    }
    if (pend.some((p) => p.href === href && p.rol === r)) return;
    const nuevo = !tiene(href, roles, r);
    const p: Pendiente = { href, label, rol: r, nuevo, aprobo: [usuario] };
    if (!SENSIBLES.includes(href)) {
      aplicar(p);
      toast(`${label}: permiso ${nuevo ? "dado" : "quitado"} a ${ROLES.find((x) => x.id === r)?.nombre}`);
      return;
    }
    setPend((l) => [...l, p]);
    toast(`Cambio sensible: falta una segunda aprobación de la comisión`);
  };

  const aprobar = (p: Pendiente, quien: string) => {
    const ok = { ...p, aprobo: [...p.aprobo, quien] };
    aplicar(ok);
    setPend((l) => l.filter((x) => x !== p));
    toast(`Aprobado por ${ok.aprobo.join(" y ")}: cambio aplicado`);
  };

  const otroDeComision = (p: Pendiente) => COMISION.find((n) => !p.aprobo.includes(n))!;

  return (
    <Bloque titulo="Roles y permisos finos" idea="Roles y permisos finos">
      <p className="small muted" style={{ marginTop: -4 }}>
        Este cuadro sale del mismo menú del panel. Probá el selector <b style={{ color: "var(--fg)" }}>&quot;Ver como&quot;</b> de arriba: el menú de la izquierda cambia según el rol. Tocá una celda para pedir un cambio; los módulos sensibles piden doble aprobación.
      </p>
      <div className="tablewrap">
        <table className={s.matriz}>
          <thead>
            <tr>
              <th>Módulo</th>
              {ROLES.map((r) => <th key={r.id} className={r.id === rol ? s.colOn : undefined}>{r.nombre}</th>)}
            </tr>
          </thead>
          <tbody>
            {NAV.map((g) => (
              <Fragment key={g.grupo}>
                <tr className={s.grupo}><td colSpan={5}>{g.grupo}</td></tr>
                {g.items.map((it) => (
                  <tr key={it.href}>
                    <td className="small">{it.label}{SENSIBLES.includes(it.href) && <span className={s.sensible} title="Cambio sensible: doble aprobación">2 FIRMAS</span>}</td>
                    {ROLES.map((r) => {
                      const on = tiene(it.href, it.roles, r.id);
                      const p = pend.some((x) => x.href === it.href && x.rol === r.id);
                      return (
                        <td key={r.id} className={r.id === rol ? s.colOn : undefined}>
                          <button type="button" aria-label={`${it.label} para ${r.nombre}: ${p ? "cambio pendiente de aprobación" : on ? "tiene acceso" : "sin acceso"}`} aria-pressed={on} className={`${s.celda} ${p ? s.pend : r.id === "presidencia" ? s.fija : on ? s.si : ""}`} onClick={() => tocar(it.href, it.label, it.roles, r.id)}>
                            {p ? <Icono nombre="reloj" size={13} /> : on ? <Icono nombre="check" size={13} /> : null}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {pend.length > 0 && (
        <div className="stack tight" style={{ marginTop: 12 }}>
          {pend.map((p) => {
            const otro = otroDeComision(p);
            const puedoAprobar = (COMISION as readonly string[]).includes(usuario) && !p.aprobo.includes(usuario);
            return (
              <div key={p.href + p.rol} className="alert" style={{ alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                  <b>{ROLES.find((r) => r.id === p.rol)?.nombre} {p.nuevo ? "pasa a ver" : "deja de ver"} {p.label}</b>
                  <span>Aprobó {p.aprobo.join(", ")}. Falta una aprobación más de la comisión{puedoAprobar ? "" : `: cambiá "Ver como" para aprobar como ${otro}`}.</span>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  {puedoAprobar
                    ? <button type="button" className="btn green sm" onClick={() => aprobar(p, usuario)}>Aprobar como {usuario}</button>
                    : <button type="button" className="btn ghost sm" onClick={() => aprobar(p, otro)}>Simular aprobación de {otro}</button>}
                  <button type="button" className="btn ghost sm" onClick={() => setPend((l) => l.filter((x) => x !== p))}>Descartar</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <p className="muted tiny" style={{ marginTop: 8 }}><span className={s.sensible}>2 FIRMAS</span> Módulo sensible: el cambio necesita la firma de dos integrantes de la comisión. En la demo el cambio queda en este cuadro.</p>
    </Bloque>
  );
}

export function DelegacionTemporal() {
  const { addAudit, toast } = useStore();
  const [lista, setLista] = useState<Delegacion[]>(DELEGACIONES_INICIALES);
  const [de, setDe] = useState("ivan");
  const [a, setA] = useState("laura");
  const [desde, setDesde] = useState(HOY);
  const [hasta, setHasta] = useState(sumarDias(HOY, 7));
  const [motivo, setMotivo] = useState("Licencia");

  const crear = () => {
    if (de === a) {
      toast("Elegí dos personas distintas");
      return;
    }
    if (hasta < desde) {
      toast("La fecha de fin tiene que ser posterior al inicio");
      return;
    }
    const rolDe = EQUIPO.find((p) => p.id === de)!.rol;
    const d: Delegacion = { id: `d${lista.length + 1}`, de, a, desde, hasta, motivo, permisos: ROLES.find((r) => r.id === rolDe)!.descripcion };
    setLista((l) => [d, ...l]);
    addAudit("Delegación temporal", `${nombrePersona(de)} pasa sus permisos a ${nombrePersona(a)} del ${fechaCorta(desde)} al ${fechaCorta(hasta)} (${motivo})`, true);
    toast(`Delegación creada. Vence sola el ${fechaCorta(hasta)}.`);
  };

  const estado = (d: Delegacion) => (d.hasta < HOY ? { t: "Vencida", tone: undefined } : d.desde > HOY ? { t: `Empieza en ${dias(d.desde)} días`, tone: "info" as const } : { t: `Activa, vence en ${dias(d.hasta)} días`, tone: "ok" as const });

  return (
    <Bloque titulo="Delegación temporal" idea="Delegación temporal">
      <div className="grid g2" style={{ alignItems: "end" }}>
        <div>
          <label htmlFor="del-de">Quién delega</label>
          <select id="del-de" value={de} onChange={(e) => setDe(e.target.value)}>{EQUIPO.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select>
        </div>
        <div>
          <label htmlFor="del-a">A quién</label>
          <select id="del-a" value={a} onChange={(e) => setA(e.target.value)}>{EQUIPO.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select>
        </div>
        <div>
          <label htmlFor="del-desde">Desde</label>
          <input id="del-desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </div>
        <div>
          <label htmlFor="del-hasta">Hasta</label>
          <input id="del-hasta" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </div>
        <div>
          <label htmlFor="del-motivo">Motivo</label>
          <input id="del-motivo" type="text" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </div>
        <button type="button" className="btn" onClick={crear}>Delegar permisos</button>
      </div>
      <div className="stack tight" style={{ marginTop: 12 }}>
        {lista.map((d) => {
          const e = estado(d);
          return (
            <div key={d.id} className="row between small" style={{ borderTop: "1px dashed var(--line)", paddingTop: 8 }}>
              <div className="row" style={{ gap: 6 }}>
                <Avatar nombre={nombrePersona(d.de)} color={COLOR_PERSONA[d.de]} size={24} />
                <span>→</span>
                <Avatar nombre={nombrePersona(d.a)} color={COLOR_PERSONA[d.a]} size={24} />
                <span><b>{nombrePersona(d.de)}</b> a <b>{nombrePersona(d.a)}</b> · {d.motivo}<div className="muted tiny">{d.permisos} · {fechaDiaMes(d.desde)} al {fechaDiaMes(d.hasta)}</div></span>
              </div>
              <Pill tone={e.tone}>{e.t}</Pill>
            </div>
          );
        })}
      </div>
      <AsiFunciona>al terminar el período los permisos vuelven solos, sin que nadie se acuerde de quitarlos.</AsiFunciona>
    </Bloque>
  );
}

export function QuienHizoQue() {
  const { auditoria } = useStore();
  const [quien, setQuien] = useState("");
  const conteo = EQUIPO.map((p) => ({ p, n: auditoria.filter((a) => a.usuario === p.nombre).length }));
  const sistema = auditoria.filter((a) => a.usuario === "Sistema").length;
  const lista = auditoria.filter((a) => (quien ? a.usuario === quien : a.usuario !== "Sistema")).slice(0, 6);

  return (
    <Bloque titulo="Registro de quién hizo qué" idea="Registro de quién hizo qué">
      <p className="tiny muted" style={{ marginTop: -6 }}>Acciones registradas por persona</p>
      <BarsH rows={[...conteo.map((c) => ({ label: c.p.nombre, value: c.n, color: "var(--etiqueta)" })), { label: "Sistema (reglas automáticas)", value: sistema, color: "var(--line-2)" }]} height={7} />
      <div className="divider" />
      <div className="chips" style={{ marginBottom: 8 }}>
        <button type="button" className={`chip ${quien === "" ? "on" : ""}`} onClick={() => setQuien("")}>Todo el equipo</button>
        {EQUIPO.map((p) => <button key={p.id} type="button" className={`chip ${quien === p.nombre ? "on" : ""}`} onClick={() => setQuien(p.nombre)}>{p.nombre.split(" ")[0]}</button>)}
      </div>
      <div className="stack tight">
        {lista.length === 0 && <span className="muted small">Sin acciones registradas hoy.</span>}
        {lista.map((a) => {
          const p = personaPorNombre(a.usuario);
          return (
            <div key={a.id} className="row nowrap small" style={{ alignItems: "flex-start" }}>
              <span className="mono muted">{a.fecha === HOY ? a.hora : fechaDiaMes(a.fecha)}</span>
              {p && <Avatar nombre={p.nombre} color={COLOR_PERSONA[p.id]} size={20} />}
              <span><b>{a.accion}</b> · <span className="muted">{a.detalle}</span></span>
            </div>
          );
        })}
      </div>
      <AsiFunciona>cada acción queda firmada con nombre y hora. Sin culpas, pero con claridad.</AsiFunciona>
    </Bloque>
  );
}
