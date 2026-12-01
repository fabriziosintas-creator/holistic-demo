"use client";

// Datos cifrados de punta a punta, ingreso con doble factor, backups automáticos
// y auditoría de movimientos sensibles.

import { useEffect, useRef, useState } from "react";
import s from "@/app/(panel)/seguridad/seguridad.module.css";
import { Icono } from "@/components/Icono";
import { Bar, Pill, QR, Toggle } from "@/components/ui";
import { AsiFunciona, Avatar, Bloque, COLOR_PERSONA, huella } from "@/components/gestion/comun";
import { EQUIPO, GEN, ROLES } from "@/lib/data";
import { BACKUPS, DESTINOS_BACKUP, DOBLE_FACTOR } from "@/lib/data/gestion";
import { HOY, fechaCorta, fechaDiaMes, fmt } from "@/lib/format";
import { useStore } from "@/lib/store";

const PUEDEN_VER_SALUD = ["presidencia", "dispensa"];

const cifrar = (t: string) => {
  let out = "";
  for (let i = 0; out.length < t.length * 1.6; i++) out += huella(t + i);
  return out.match(/.{1,4}/g)!.join(" ");
};

export function DatosCifrados() {
  const { socios, rol, usuario, addAudit, toast } = useStore();
  const [visto, setVisto] = useState<number | null>(null);
  const socio = socios.find((x) => x.n === 1123)!;
  const puede = PUEDEN_VER_SALUD.includes(rol);
  const ficha = `Objetivo: ${socio.objetivo.toLowerCase()}. Genética preferida: ${GEN[socio.fav[0]].nombre}. Cuidador: ${socio.cuidador ?? "no"}. Diario de bienestar: 41 registros.`;
  const abierto = visto === socio.n && puede;

  const descifrar = () => {
    if (!puede) {
      addAudit("Acceso denegado", `${usuario} intentó descifrar la ficha de salud de ${socio.nombre} (#${socio.n})`, true);
      toast(`Tu rol (${ROLES.find((r) => r.id === rol)?.nombre}) no tiene la llave de los datos de salud`);
      return;
    }
    setVisto(socio.n);
    addAudit("Consulta de ficha de salud", `Ficha de ${socio.nombre} (#${socio.n}) descifrada`, true);
  };

  return (
    <Bloque titulo="Datos cifrados de punta a punta" idea="Datos cifrados de punta a punta" accion={<Pill tone={puede ? "ok" : "warn"}>Rol {ROLES.find((r) => r.id === rol)?.nombre}: {puede ? "tiene la llave" : "sin llave"}</Pill>}>
      <div className="row between small" style={{ marginBottom: 8 }}>
        <span><b>Ficha de salud</b> · {socio.nombre} (#{socio.n})</span>
        <span className="muted tiny">Ley 25.326</span>
      </div>
      {abierto ? (
        <div className="card flat small" style={{ padding: 10, borderColor: "var(--verde-line)" }}>{ficha}</div>
      ) : (
        <div className={s.cifrado}>{cifrar(ficha).slice(0, 190)}…</div>
      )}
      <div className="row" style={{ marginTop: 10 }}>
        {abierto
          ? <button type="button" className="btn ghost sm" onClick={() => setVisto(null)}>Volver a cifrar</button>
          : <button type="button" className="btn sm" onClick={descifrar}>Descifrar con mi llave</button>}
        <span className="tiny muted">Cambiá &quot;Ver como&quot; a Tesorería o Cultivo: la ficha queda cifrada.</span>
      </div>
      <div className="grid g3" style={{ marginTop: 12, gap: 8 }}>
        {[["En el celular", "Cifrado antes de salir"], ["En tránsito", "Conexión segura"], ["En la base", "Llave por rol"]].map(([a, b]) => (
          <div key={a} className="card flat" style={{ padding: 8 }}><div className="tiny muted">{a}</div><b className="small">{b}</b></div>
        ))}
      </div>
    </Bloque>
  );
}

export function DobleFactor() {
  const { addAudit, toast } = useStore();
  const [estado, setEstado] = useState(DOBLE_FACTOR);
  const [codigo, setCodigo] = useState("— — —");
  const [seg, setSeg] = useState(30);
  const [activando, setActivando] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => {
      const t = Math.floor(Date.now() / 1000);
      setSeg(30 - (t % 30));
      const c = String(parseInt(huella(String(Math.floor(t / 30))), 16) % 1000000).padStart(6, "0");
      setCodigo(`${c.slice(0, 3)} ${c.slice(3)}`);
    };
    const id = setInterval(tick, 1000);
    const primero = setTimeout(tick, 0);
    return () => { clearInterval(id); clearTimeout(primero); };
  }, []);

  const activos = Object.values(estado).filter((x) => x.activo).length;

  const confirmar = (id: string) => {
    setEstado((e) => ({ ...e, [id]: { metodo: "App de códigos", activo: true, ultimo: "recién" } }));
    setActivando(null);
    const p = EQUIPO.find((x) => x.id === id)!;
    addAudit("Doble factor", `${p.nombre} activó el ingreso con doble factor`, true);
    toast(`${p.nombre} ya entra con contraseña y código`);
  };

  return (
    <Bloque titulo="Ingreso con doble factor" idea="Ingreso con doble factor" accion={<Pill tone={activos === EQUIPO.length ? "ok" : "warn"}>{activos}/{EQUIPO.length} activos</Pill>}>
      <div className="row" style={{ gap: 16, alignItems: "center", marginBottom: 12 }}>
        <div className="card flat" style={{ padding: 12, flex: "1 1 200px" }}>
          <div className="tiny muted">Código de este momento en la app</div>
          <div className={s.codigo2fa}>{codigo}</div>
          <Bar value={seg} max={30} color={seg < 6 ? "var(--warn)" : "var(--celeste)"} />
          <div className="tiny muted" style={{ marginTop: 3 }}>Cambia en {seg} s</div>
        </div>
        {activando && (
          <div style={{ textAlign: "center" }}>
            <QR value={`otpauth://totp/Holistic:${activando}?issuer=Holistic%20Club%20(demo)&secret=JBSWY3DPEHPK3PXP`} size={104} />
            <div className="tiny muted">Escaneá con la app de códigos</div>
          </div>
        )}
      </div>
      <div className="stack tight">
        {EQUIPO.map((p) => {
          const e = estado[p.id];
          return (
            <div key={p.id} className="row between small">
              <span className="row nowrap" style={{ gap: 6 }}><Avatar nombre={p.nombre} color={COLOR_PERSONA[p.id]} size={22} />{p.nombre} <span className="muted tiny">· {e.metodo}</span></span>
              {e.activo
                ? <span className="row" style={{ gap: 6 }}><span className="tiny muted">{e.ultimo}</span><Pill tone="ok">Activo</Pill></span>
                : activando === p.id
                  ? <button type="button" className="btn green sm" onClick={() => confirmar(p.id)}>Ya lo escaneé</button>
                  : <button type="button" className="btn ghost sm" onClick={() => setActivando(p.id)}>Activar</button>}
            </div>
          );
        })}
      </div>
      <AsiFunciona>sin el código del celular no se entra al panel, aunque alguien sepa la contraseña.</AsiFunciona>
    </Bloque>
  );
}

const PASOS_RESTAURACION = ["Descargar la copia de anoche", "Descifrar con la llave de respaldo", "Restaurar en un entorno de prueba", "Verificar que no falte nada"];

export function Backups() {
  const { socios, retiros, lotes, auditoria, addAudit, toast } = useStore();
  const [paso, setPaso] = useState(-1);
  const [resultado, setResultado] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const probar = () => {
    setResultado(null);
    let i = 0;
    setPaso(0);
    timer.current = setInterval(() => {
      i++;
      setPaso(i);
      if (i >= PASOS_RESTAURACION.length) {
        if (timer.current) clearInterval(timer.current);
        const r = `${socios.length} socios, ${fmt(retiros.length)} retiros, ${lotes.length} lotes y ${auditoria.length} registros restaurados. Integridad verificada.`;
        setResultado(r);
        setPaso(-1);
        addAudit("Prueba de restauración", r, true);
        toast("Restauración de prueba OK");
      }
    }, 600);
  };

  return (
    <Bloque titulo="Backups automáticos" idea="Backups automáticos" accion={<Pill tone="ok">Último: hoy 03:00</Pill>}>
      <div className="row" style={{ gap: 6, marginBottom: 10 }}>
        {DESTINOS_BACKUP.map((d) => <Pill key={d} tone="info">{d}</Pill>)}
      </div>
      <div className="row" style={{ gap: 4, alignItems: "flex-end", height: 54 }} aria-label="Copias de los últimos 7 días">
        {[...BACKUPS].reverse().map((b) => (
          <div key={b.fecha} style={{ flex: 1, textAlign: "center" }}>
            <div style={{ height: (b.mb - 130) * 2.4, background: "var(--verde)", borderRadius: 3, opacity: b.fecha === HOY ? 1 : 0.55 }} title={`${fechaCorta(b.fecha)} ${b.hora}: ${b.mb} MB`} />
            <div className="tiny muted">{fechaDiaMes(b.fecha).split(" ")[0]}</div>
          </div>
        ))}
      </div>
      <div className="small muted" style={{ marginTop: 6 }}>7 de 7 copias diarias OK, cifradas y en dos lugares. Última prueba de restauración: 02/11/2026.</div>
      <div className="divider" />
      {paso >= 0 ? (
        <div className="stack tight">
          {PASOS_RESTAURACION.map((p, i) => (
            <div key={p} className="row between small"><span className={i < paso ? "" : "muted"}>{p}</span><span className={i < paso ? "ok-text" : "muted"}>{i < paso ? <Icono nombre="check" size={14} /> : i === paso ? "…" : ""}</span></div>
          ))}
          <Bar value={paso} max={PASOS_RESTAURACION.length} color="var(--celeste)" />
        </div>
      ) : (
        <div className="stack">
          {resultado && <div className="alert ok"><div><b>Restauración verificada</b><span>{resultado}</span></div></div>}
          <button type="button" className="btn ghost" onClick={probar}>Probar restauración ahora</button>
        </div>
      )}
    </Bloque>
  );
}

const TIPOS_SENSIBLES = [
  { id: "anul", label: "Anulaciones de retiros", match: (a: string) => a.startsWith("Anulación") },
  { id: "stock", label: "Cuarentenas y cambios de stock", match: (a: string) => a === "Cuarentena" || a.includes("lote") || a.includes("bóveda") },
  { id: "socios", label: "Cambios de cupo y datos de socios", match: (a: string) => a.includes("cupo") || a.includes("socio") || a.includes("Consentimiento") },
  { id: "accesos", label: "Accesos denegados y fichas de salud", match: (a: string) => a.includes("denegado") || a.includes("ficha") || a.includes("Acceso") },
];

export function AuditoriaSensible() {
  const { auditoria } = useStore();
  const [activos, setActivos] = useState<Record<string, boolean>>({ anul: true, stock: true, socios: true, accesos: true });
  const sensibles = auditoria.filter((a) => a.sensible);
  const alertan = sensibles.filter((a) => TIPOS_SENSIBLES.some((t) => activos[t.id] && t.match(a.accion)));

  return (
    <Bloque titulo="Auditoría de movimientos sensibles" idea="Auditoría de movimientos sensibles" accion={<Pill>{alertan.length} avisos a la directiva</Pill>}>
      <div className="stack tight" style={{ marginBottom: 10 }}>
        {TIPOS_SENSIBLES.map((t) => (
          <div key={t.id} className="toggle small">
            <span>{t.label}</span>
            <Toggle on={!!activos[t.id]} label={t.label} onClick={() => setActivos((a) => ({ ...a, [t.id]: !a[t.id] }))} />
          </div>
        ))}
      </div>
      <div className="stack tight">
        {alertan.slice(0, 5).map((a) => (
          <div key={a.id} className="row nowrap small" style={{ alignItems: "flex-start", borderTop: "1px dashed var(--line)", paddingTop: 6 }}>
            <span className="mono muted">{a.fecha === HOY ? a.hora : fechaDiaMes(a.fecha)}</span>
            <span style={{ flex: 1 }}><b>{a.accion}</b> · {a.usuario}<div className="tiny muted">{a.detalle}</div></span>
            <span className="tiny ok-text" style={{ whiteSpace: "nowrap" }}>Avisado</span>
          </div>
        ))}
        {alertan.length === 0 && <span className="muted small">Sin avisos con estos filtros.</span>}
      </div>
      <AsiFunciona>cada movimiento sensible le llega a la directiva por WhatsApp en el momento, con quién lo hizo y desde dónde.</AsiFunciona>
    </Bloque>
  );
}
