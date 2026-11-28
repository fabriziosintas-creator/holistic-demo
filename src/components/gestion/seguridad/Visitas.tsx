"use client";

// Modo invitado para visitas (acceso temporal con QR que vence solo) y
// detección de fraude con patrones calculados sobre retiros, auditoría y accesos.

import { useEffect, useState } from "react";
import s from "@/app/(panel)/seguridad/seguridad.module.css";
import { Pill, QR } from "@/components/ui";
import { AsiFunciona, Bloque, huella, personaPorNombre } from "@/components/gestion/comun";
import { GEN } from "@/lib/data";
import { ESCANEOS_CARNET, HORARIO, PUERTAS, type Acceso } from "@/lib/data/gestion";
import { HOY, fechaDiaMes, horaAhora } from "@/lib/format";
import { useStore } from "@/lib/store";

const DURACIONES = [
  { id: "2m", label: "2 min (demo)", ms: 2 * 60e3 },
  { id: "30m", label: "30 min", ms: 30 * 60e3 },
  { id: "2h", label: "2 horas", ms: 2 * 3600e3 },
  { id: "1d", label: "Hasta el cierre", ms: 8 * 3600e3 },
];

interface Invitacion {
  id: string;
  nombre: string;
  motivo: string;
  zonas: string[];
  hora: string;
  vence: number;
  duracion: string;
}

const restante = (ms: number) => {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sg = t % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(sg).padStart(2, "0")}`;
};

export function ModoInvitado() {
  const { usuario, addAudit, toast } = useStore();
  const [nombre, setNombre] = useState("Inspección municipal");
  const [motivo, setMotivo] = useState("Inspección");
  const [dur, setDur] = useState("2m");
  const [zonas, setZonas] = useState<string[]>(["ingreso", "s1", "oficina"]);
  const [invs, setInvs] = useState<Invitacion[]>([]);
  const [ahora, setAhora] = useState<number | null>(null);

  useEffect(() => {
    if (!invs.length) return;
    const id = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [invs.length]);

  const crear = () => {
    const t = Date.now();
    const d = DURACIONES.find((x) => x.id === dur)!;
    const inv: Invitacion = { id: huella(`${nombre}|${t}`).toUpperCase(), nombre: nombre.trim() || "Visita", motivo, zonas, hora: horaAhora(), vence: t + d.ms, duracion: d.label };
    setInvs((l) => [inv, ...l]);
    setAhora(t);
    addAudit("Acceso de invitado", `${inv.nombre} (${motivo}) con acceso a ${zonas.length} zonas por ${d.label}. Lo generó ${usuario}`, true);
    toast(`Acceso temporal creado. Vence solo en ${d.label.replace(" (demo)", "")}.`);
  };

  const toggleZona = (id: string) => setZonas((z) => (z.includes(id) ? z.filter((x) => x !== id) : [...z, id]));
  const actual = invs[0];
  const quedan = actual && ahora ? actual.vence - ahora : null;
  const vencido = quedan !== null && quedan <= 0;

  return (
    <Bloque titulo="Modo invitado para visitas" idea="Modo invitado para visitas">
      <div className="grid g2" style={{ alignItems: "start" }}>
        <div className="stack">
          <div>
            <label htmlFor="inv-nombre">Quién viene</label>
            <input id="inv-nombre" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </div>
          <div className="row" style={{ alignItems: "flex-end" }}>
            <div style={{ flex: "1 1 120px" }}>
              <label htmlFor="inv-motivo">Motivo</label>
              <select id="inv-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)}>
                <option>Inspección</option>
                <option>Visita guiada</option>
                <option>Proveedor</option>
                <option>Técnico</option>
              </select>
            </div>
            <div style={{ flex: "1 1 120px" }}>
              <label htmlFor="inv-dur">Duración</label>
              <select id="inv-dur" value={dur} onChange={(e) => setDur(e.target.value)}>
                {DURACIONES.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>Puertas que abre</div>
            <div className="chips">
              {PUERTAS.map((p) => <button key={p.id} type="button" className={`chip ${zonas.includes(p.id) ? "on" : ""}`} onClick={() => toggleZona(p.id)}>{p.nombre.split(" · ")[0]}</button>)}
            </div>
          </div>
          <button type="button" className="btn green" onClick={crear} disabled={!zonas.length}>Generar acceso temporal</button>
        </div>
        <div style={{ textAlign: "center" }}>
          {actual ? (
            <div className="stack" style={{ alignItems: "center" }}>
              <div className={vencido ? s.qrVencido : undefined}><QR value={`HOLISTIC|INVITADO|${actual.id}|${actual.zonas.join(",")}|${actual.vence}`} size={150} /></div>
              <b>{actual.nombre}</b>
              <span className="small muted">{actual.motivo} · {actual.zonas.length} puertas · desde {actual.hora}</span>
              {vencido ? <Pill tone="crit">Vencido: ya no abre ninguna puerta</Pill> : <Pill tone="ok">Vence en {quedan !== null ? restante(quedan) : "…"}</Pill>}
              <button type="button" className="btn ghost sm" onClick={() => toast(`QR enviado por WhatsApp a ${actual.nombre}`)}>Enviar por WhatsApp</button>
            </div>
          ) : (
            <div className="empty">El QR del invitado aparece acá, con su cuenta regresiva.</div>
          )}
        </div>
      </div>
      {invs.length > 1 && (
        <div className="stack tight" style={{ marginTop: 10 }}>
          {invs.slice(1, 4).map((i) => (
            <div key={i.id} className="row between small"><span>{i.nombre} · {i.motivo} · {i.hora}</span><Pill tone={ahora && i.vence > ahora ? "ok" : undefined}>{ahora && i.vence > ahora ? `Vence en ${restante(i.vence - ahora)}` : "Vencido"}</Pill></div>
          ))}
        </div>
      )}
      <AsiFunciona>el inspector o la visita recibe un QR que abre solo las puertas elegidas y deja de funcionar solo; cada uso queda en el registro de accesos.</AsiFunciona>
    </Bloque>
  );
}

interface Patron {
  id: string;
  titulo: string;
  nivel: "ok" | "warn" | "crit" | "info";
  resumen: string;
  casos: string[];
  accion?: { label: string; run: () => void };
}

export function DeteccionFraude({ accesos }: { accesos: Acceso[] }) {
  const { retiros, auditoria, socios, anularRetiro, addAudit, toast } = useStore();
  const [abierto, setAbierto] = useState<string | null>(null);
  const [bloqueados, setBloqueados] = useState<number[]>([]);
  const nombre = (n: number) => socios.find((x) => x.n === n)?.nombre ?? `#${n}`;
  const mes = retiros.filter((r) => r.fecha.startsWith(HOY.slice(0, 7)) && !r.anulado);

  // 1. Mismo socio, dos visitas el mismo día (distinta hora; la misma hora es un retiro partido en dos lotes)
  const visitas: Record<string, Set<string>> = {};
  for (const r of mes) (visitas[`${r.socio}|${r.fecha}`] ??= new Set()).add(r.hora);
  const repetidos = Object.entries(visitas).filter(([, h]) => h.size > 1).map(([k, h]) => ({ socio: +k.split("|")[0], fecha: k.split("|")[1], horas: [...h].sort() }));

  // 2. Retiros fuera del horario de dispensa
  const raros = mes.filter((r) => r.hora < HORARIO.dispensaDesde || r.hora > HORARIO.dispensaHasta);

  // 3. Operadores con anulaciones
  const anulPorUsuario: Record<string, number> = {};
  for (const a of auditoria) if (a.accion === "Anulación") anulPorUsuario[a.usuario] = (anulPorUsuario[a.usuario] ?? 0) + 1;
  const retPorOperador: Record<string, number> = {};
  for (const r of mes) retPorOperador[r.operador] = (retPorOperador[r.operador] ?? 0) + 1;
  const operadores = Object.entries(anulPorUsuario).sort((a, b) => b[1] - a[1]);
  const peor = operadores[0];

  // 4. Fichas de salud abiertas por roles que no las necesitan
  const fichasFuera = auditoria.filter((a) => a.accion.toLowerCase().includes("ficha") && (() => { const p = personaPorNombre(a.usuario); return p && p.rol !== "presidencia" && p.rol !== "dispensa"; })());

  // 5. Diferencias de bóveda y accesos denegados
  const difBoveda = auditoria.filter((a) => a.accion === "Diferencia en bóveda");
  const denegados = accesos.filter((a) => !a.ok);

  const carnetDoble = ESCANEOS_CARNET.length > 1 && !bloqueados.includes(ESCANEOS_CARNET[0].socio);

  const simularAnulacion = () => {
    const r = retiros.find((x) => x.fecha === HOY && !x.anulado);
    if (!r) {
      toast("No quedan retiros de hoy para anular");
      return;
    }
    anularRetiro(r.id, "Prueba de detección de fraude (demo)");
  };

  const patrones: Patron[] = [
    {
      id: "carnet", titulo: "Carnet usado en dos lugares", nivel: carnetDoble ? "crit" : "ok",
      resumen: carnetDoble ? `El carnet QR de ${nombre(ESCANEOS_CARNET[0].socio)} se abrió en dos celulares en 2 minutos.` : "Ningún carnet en dos dispositivos a la vez.",
      casos: ESCANEOS_CARNET.map((e) => `${fechaDiaMes(e.fecha)} ${e.hora} · ${e.dispositivo}`),
      accion: carnetDoble ? { label: "Bloquear y emitir carnet nuevo", run: () => { setBloqueados((b) => [...b, ESCANEOS_CARNET[0].socio]); addAudit("Carnet bloqueado", `Carnet de ${nombre(ESCANEOS_CARNET[0].socio)} (#${ESCANEOS_CARNET[0].socio}) bloqueado por uso en dos dispositivos`, true); toast("Carnet bloqueado. El socio recibe uno nuevo en su app."); } } : undefined,
    },
    {
      id: "anul", titulo: "Operador con muchas anulaciones", nivel: peor && peor[1] >= 2 ? "crit" : peor ? "info" : "ok",
      resumen: peor ? `${peor[0]}: ${peor[1] === 1 ? "1 anulación" : `${peor[1]} anulaciones`}${retPorOperador[peor[0]] ? ` sobre ${retPorOperador[peor[0]]} retiros propios del mes` : ", sin retiros propios en el mes"}${peor[1] >= 2 ? ". Supera el umbral de 2 por mes." : ". Dentro de lo normal."}` : "Sin anulaciones.",
      casos: auditoria.filter((a) => a.accion === "Anulación").map((a) => `${a.fecha === HOY ? "Hoy" : fechaDiaMes(a.fecha)} ${a.hora} · ${a.usuario} · ${a.detalle}`),
      accion: { label: "Simular una anulación", run: simularAnulacion },
    },
    {
      id: "horas", titulo: "Retiros a horas extrañas", nivel: raros.length ? "crit" : "ok",
      resumen: raros.length ? `${raros.length} retiros fuera del horario de dispensa (${HORARIO.dispensaDesde} a ${HORARIO.dispensaHasta}).` : `Se revisaron ${mes.length} retiros: todos dentro del horario de dispensa.`,
      casos: raros.map((r) => `${fechaDiaMes(r.fecha)} ${r.hora} · ${nombre(r.socio)} · ${r.gramos} g de ${GEN[r.gen].nombre} · ${r.operador}`),
    },
    {
      id: "repetidos", titulo: "Mismo socio, dos visitas en el día", nivel: repetidos.length ? "warn" : "ok",
      resumen: repetidos.length ? `${repetidos.length} casos en noviembre. Pueden ser legítimos, pero conviene mirarlos.` : "Ningún socio retiró dos veces el mismo día.",
      casos: repetidos.map((x) => `${fechaDiaMes(x.fecha)} · ${nombre(x.socio)} (#${x.socio}) · ${x.horas.join(" y ")}`),
    },
    {
      id: "fichas", titulo: "Fichas de salud vistas por roles sin permiso", nivel: fichasFuera.length ? "warn" : "ok",
      resumen: fichasFuera.length ? `${fichasFuera.length} consultas desde Tesorería o Cultivo.` : "Solo Presidencia y Dispensa abrieron fichas.",
      casos: fichasFuera.map((a) => `${a.fecha === HOY ? "Hoy" : fechaDiaMes(a.fecha)} ${a.hora} · ${a.usuario} · ${a.detalle}`),
    },
    {
      id: "boveda", titulo: "Diferencias de stock y accesos denegados", nivel: difBoveda.length ? "crit" : denegados.length ? "info" : "ok",
      resumen: `${difBoveda.length === 1 ? "1 conteo" : `${difBoveda.length} conteos`} de bóveda con diferencia · ${denegados.length === 1 ? "1 intento" : `${denegados.length} intentos`} de abrir una puerta sin permiso.`,
      casos: [...difBoveda.map((a) => `${a.hora} · ${a.usuario} · ${a.detalle}`), ...denegados.map((a) => `${a.fecha === HOY ? "Hoy" : fechaDiaMes(a.fecha)} ${a.hora} · ${a.nota ?? "Acceso denegado"}`)],
    },
  ];

  const alertas = patrones.filter((p) => p.nivel === "crit" || p.nivel === "warn").length;

  return (
    <Bloque titulo="Detección de fraude" idea="Detección de fraude" accion={<Pill tone={alertas ? "crit" : "ok"}>{alertas} patrones a revisar</Pill>}>
      <p className="small muted" style={{ marginTop: -4 }}>Patrones calculados en vivo sobre {retiros.length} retiros, {auditoria.length} registros y {accesos.length} accesos.</p>
      <div className="stack tight">
        {patrones.map((p) => (
          <div key={p.id} className={`alert ${p.nivel === "warn" ? "" : p.nivel}`} style={{ flexDirection: "column", gap: 6 }}>
            <div className="row between" style={{ width: "100%" }}>
              <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                <b>{p.titulo}</b>
                <span>{p.resumen}</span>
              </div>
              <div className="row" style={{ gap: 6 }}>
                {p.casos.length > 0 && <button type="button" className="btn ghost sm" onClick={() => setAbierto(abierto === p.id ? null : p.id)}>{abierto === p.id ? "Ocultar" : `Ver ${p.casos.length}`}</button>}
                {p.accion && <button type="button" className="btn ghost sm" onClick={p.accion.run}>{p.accion.label}</button>}
              </div>
            </div>
            {abierto === p.id && (
              <ul className="small" style={{ margin: 0, paddingLeft: 18, color: "var(--muted)", width: "100%" }}>
                {p.casos.slice(0, 8).map((c) => <li key={c}>{c}</li>)}
                {p.casos.length > 8 && <li>y {p.casos.length - 8} más</li>}
              </ul>
            )}
          </div>
        ))}
      </div>
      <AsiFunciona>la IA aprende lo normal de cada socio y cada operador y marca lo raro; nadie queda acusado, solo se revisa.</AsiFunciona>
    </Bloque>
  );
}
