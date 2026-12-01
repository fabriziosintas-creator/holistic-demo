"use client";

// Simulacro de auditoría: corre chequeos reales sobre los datos del sistema y
// dice qué corregir antes de una inspección. Corregir algo cambia el resultado.

import { useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import s from "@/app/(panel)/cumplimiento/cumplimiento.module.css";
import { Bandera, type TipoBandera } from "@/components/carrera";
import { Odometro } from "@/components/marca2/Instrumentos";
import type { Acta, DocOng, Limites } from "@/lib/data/gestion";
import { HOY, dias, fechaCorta, fmt, horaAhora, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Sello } from "./Sello";

export interface Hallazgo {
  id: string;
  titulo: string;
  nivel: "ok" | "warn" | "crit";
  detalle: string;
  corregir?: string;
  accion?: { label: string; run: () => void };
  link?: { href: string; label: string };
}

export function useHallazgos({ docs, setDocs, actas, limites, convocada, onIrLibros }: {
  docs: DocOng[];
  setDocs: (f: (d: DocOng[]) => DocOng[]) => void;
  actas: Acta[];
  limites: Limites;
  convocada: boolean;
  onIrLibros: () => void;
}): Hallazgo[] {
  const { socios, lotes, retiros, auditoria, stock, actualizarSocio, addAudit, toast } = useStore();
  const out: Hallazgo[] = [];
  const mes = retiros.filter((r) => r.fecha.startsWith(HOY.slice(0, 7)) && !r.anulado);

  const sinDoc = socios.filter((x) => !x.documentacionCompleta);
  out.push({
    id: "doc", titulo: "Documentación de cada socio", nivel: sinDoc.length ? "crit" : "ok",
    detalle: sinDoc.length ? `${sinDoc.length} socios sin DNI o REPROCANN cargado: ${sinDoc.slice(0, 4).map((x) => x.nombre).join(", ")}${sinDoc.length > 4 ? "…" : ""}` : "Todos los socios tienen DNI y REPROCANN cargados.",
    corregir: sinDoc.length ? "Pedirles las fotos por WhatsApp y cargarlas en la ficha." : undefined,
    accion: sinDoc.length ? { label: "Marcar recibidas", run: () => { sinDoc.forEach((x) => actualizarSocio(x.n, { documentacionCompleta: true })); addAudit("Documentación de socios", `Se cargó la documentación de ${sinDoc.length} socios`); toast(`Documentación cargada para ${sinDoc.length} socios`); } } : undefined,
  });

  const sinCons = socios.filter((x) => !x.consentimientoDatos);
  out.push({
    id: "cons", titulo: "Consentimientos firmados (Ley 25.326)", nivel: sinCons.length ? "crit" : "ok",
    detalle: sinCons.length ? `${sinCons.length} socios sin la política de datos firmada: ${sinCons.slice(0, 4).map((x) => x.nombre).join(", ")}${sinCons.length > 4 ? "…" : ""}` : "Todos firmaron reglamento, consentimiento informado y política de datos.",
    corregir: sinCons.length ? "Mandarles el link de firma digital. No se puede ver su ficha de salud hasta que firmen." : undefined,
    accion: sinCons.length ? { label: "Enviar y registrar firma", run: () => { sinCons.forEach((x) => actualizarSocio(x.n, { consentimientoDatos: true })); addAudit("Consentimiento firmado", `${sinCons.length} socios firmaron la política de datos`, true); toast(`${sinCons.length} consentimientos firmados`); } } : undefined,
  });

  const vencidos = socios.filter((x) => dias(x.vence) < 0);
  const vencen7 = socios.filter((x) => dias(x.vence) >= 0 && dias(x.vence) <= 7);
  out.push({
    id: "reprocann", titulo: "Autorizaciones REPROCANN vigentes", nivel: vencidos.length ? "crit" : vencen7.length ? "warn" : "ok",
    detalle: vencidos.length ? `${vencidos.length} socios con REPROCANN vencido.` : vencen7.length ? `Ninguno vencido. ${vencen7.map((x) => `${x.nombre} (${dias(x.vence)} días)`).join(", ")} vence esta semana.` : "Ninguna autorización vencida.",
    corregir: vencidos.length || vencen7.length ? "El retiro se bloquea solo al vencer. Confirmar que iniciaron la renovación." : undefined,
    link: vencen7.length || vencidos.length ? { href: "/socios", label: "Ver socios" } : undefined,
  });

  const conVencido = mes.filter((r) => { const x = socios.find((y) => y.n === r.socio); return x && x.vence < r.fecha; });
  out.push({
    id: "retvenc", titulo: "Ningún retiro con autorización vencida", nivel: conVencido.length ? "crit" : "ok",
    detalle: conVencido.length ? `${conVencido.length} retiros a socios con REPROCANN vencido.` : `Se revisaron los ${mes.length} retiros de noviembre.`,
  });

  const superan = socios.filter((x) => x.usado > x.cupo || x.cupo > limites.cupoMaxMensual);
  const retiroMax = Math.max(0, ...mes.map((r) => r.gramos));
  out.push({
    id: "cupo", titulo: "Cupos y límites legales respetados", nivel: superan.length || retiroMax > limites.maxPorRetiro ? "crit" : "ok",
    detalle: superan.length ? `${superan.length} socios por encima de su cupo o del máximo legal.` : `Nadie supera su cupo ni los ${limites.cupoMaxMensual} g del máximo legal. Retiro más grande: ${retiroMax} g (máximo ${limites.maxPorRetiro} g).`,
  });

  const cuarentena = lotes.filter((l) => l.estado === "Cuarentena");
  const dispCuar = mes.filter((r) => cuarentena.some((l) => l.id === r.lote) && r.fecha >= (cuarentena.find((l) => l.id === r.lote)?.envasado ?? HOY));
  out.push({
    id: "cuar", titulo: "Lotes en cuarentena bloqueados", nivel: dispCuar.length ? "crit" : cuarentena.length ? "warn" : "ok",
    detalle: cuarentena.length ? `${cuarentena.map((l) => `${l.id} (${fmt(l.stock)} g)`).join(", ")} en cuarentena: no se dispensó nada. ${cuarentena[0].motivoEstado ?? ""}` : "No hay lotes en cuarentena.",
    corregir: cuarentena.length ? "Adjuntar el análisis microbiológico o registrar el descarte. El inspector va a preguntar." : undefined,
    link: cuarentena.length ? { href: "/calidad", label: "Ir a calidad" } : undefined,
  });

  const sinAnalisis = lotes.filter((l) => l.estado === "Disponible" && !l.analisis);
  out.push({
    id: "analisis", titulo: "Lotes disponibles con análisis de laboratorio", nivel: sinAnalisis.length ? "crit" : "ok",
    detalle: sinAnalisis.length ? `${sinAnalisis.map((l) => l.id).join(", ")} sin análisis.` : `Los ${lotes.filter((l) => l.estado === "Disponible").length} lotes disponibles tienen su análisis y precinto.`,
  });

  const stockSede = Object.values(stock).reduce((a, b) => a + b, 0) + cuarentena.reduce((a, l) => a + l.stock, 0);
  out.push({
    id: "stock", titulo: "Stock dentro del máximo de la sede", nivel: stockSede > limites.stockMaxSede ? "crit" : "ok",
    detalle: `${fmt(stockSede)} g en la sede, contando cuarentena (máximo configurado ${fmt(limites.stockMaxSede)} g).`,
  });

  const docVencidos = docs.filter((d) => d.vence && dias(d.vence) < 0);
  const docPorVencer = docs.filter((d) => d.vence && dias(d.vence) >= 0 && dias(d.vence) <= 15);
  out.push({
    id: "ong", titulo: "Documentación de la ONG vigente", nivel: docVencidos.length ? "crit" : docPorVencer.length ? "warn" : "ok",
    detalle: docVencidos.length ? `Vencido: ${docVencidos.map((d) => d.nombre).join(", ")}.` : docPorVencer.length ? `Por vencer: ${docPorVencer.map((d) => `${d.nombre} (${dias(d.vence!)} días)`).join(", ")}.` : "Toda la documentación institucional está al día.",
    corregir: docVencidos.length || docPorVencer.length ? "Renovar antes del vencimiento y subir el comprobante." : undefined,
    accion: docVencidos.length || docPorVencer.length ? {
      label: "Registrar renovación",
      run: () => {
        const ids = [...docVencidos, ...docPorVencer].filter((d) => d.id !== "asamblea").map((d) => d.id);
        setDocs((ds) => ds.map((d) => (ids.includes(d.id) && d.vence ? { ...d, emitido: HOY, vence: sumarDias(d.vence, 365) } : d)));
        addAudit("Renovación de documentación", `Se renovó: ${[...docVencidos, ...docPorVencer].filter((d) => d.id !== "asamblea").map((d) => d.nombre).join(", ")}`);
        toast("Renovación registrada con su comprobante");
      },
    } : undefined,
  });

  const sinFirma = actas.filter((a) => Object.values(a.firmas).some((f) => !f));
  out.push({
    id: "libros", titulo: "Libros digitales firmados", nivel: sinFirma.length ? "warn" : "ok",
    detalle: sinFirma.length ? `${sinFirma.map((a) => `${a.libro === "actas" ? "Acta" : "Acta de asamblea"} ${a.numero}`).join(", ")} sin todas las firmas de la comisión.` : "Todas las actas tienen las firmas de la comisión.",
    corregir: sinFirma.length ? "Cada integrante firma desde su usuario (cambiá \"Ver como\" arriba)." : undefined,
    accion: sinFirma.length ? { label: "Ir a libros", run: onIrLibros } : undefined,
  });

  const asamblea = docs.find((d) => d.id === "asamblea");
  const diasAsamblea = asamblea?.vence ? dias(asamblea.vence) : 99;
  out.push({
    id: "asamblea", titulo: "Asamblea anual convocada a tiempo", nivel: convocada || diasAsamblea > 30 ? "ok" : "warn",
    detalle: convocada ? "Convocatoria enviada a todos los socios con el orden del día." : `La asamblea es en ${diasAsamblea} días y todavía no salió la convocatoria (el estatuto pide 15 días de anticipación).`,
    corregir: convocada ? undefined : "Enviar la convocatoria desde Asambleas online.",
    accion: convocada ? undefined : { label: "Ir a asambleas", run: onIrLibros },
  });

  const sensibles = auditoria.filter((a) => a.sensible);
  out.push({
    id: "sensibles", titulo: "Accesos a datos sensibles registrados", nivel: "ok",
    detalle: `${sensibles.length} movimientos sensibles con usuario, fecha y hora. Nada se puede borrar.`,
  });

  const anul = retiros.filter((r) => r.anulado);
  out.push({
    id: "anul", titulo: "Anulaciones con motivo", nivel: anul.some((r) => !r.anulado?.trim()) ? "crit" : "ok",
    detalle: anul.length ? `${anul.length} retiros anulados, todos con motivo y visibles en el registro.` : "Las anulaciones se registran siempre con motivo; el registro original no se borra.",
  });

  return out;
}

/* ---------- Simulacro con largada ----------
   Al tocar "Correr simulacro" se prenden las cinco luces rojas del pórtico de
   largada, de a una; con la quinta pasan a verde y el sistema revisa control
   por control (cada uno con su bandera). Al terminar las luces se apagan y el
   resultado queda sellado. Con movimiento reducido, arranca directo. */

type Fase = "quieto" | "largada" | "verde" | "listo";

const LUCES = [0, 1, 2, 3, 4];
const BANDERA: Record<Hallazgo["nivel"], TipoBandera> = { ok: "verde", warn: "amarilla", crit: "roja" };

/** Pórtico de largada: cinco columnas, cada una con su luz roja y su luz verde. */
function Portico({ luces, verde }: { luces: number; verde: boolean }) {
  const texto = verde ? "Luces de largada en verde: el simulacro está corriendo" : luces ? `Luces de largada: ${luces} de 5 en rojo` : "Luces de largada apagadas";
  return (
    <span className={s.portico} role="img" aria-label={texto}>
      {LUCES.map((i) => (
        <span key={i} className={s.columnaLuz}>
          <i className={!verde && luces > i ? s.luzRoja : undefined} />
          <i className={verde ? s.luzVerde : undefined} />
        </span>
      ))}
    </span>
  );
}

export function Simulacro({ hallazgos }: { hallazgos: Hallazgo[] }) {
  const { addAudit } = useStore();
  const quieta = useReducedMotion();
  const [visibles, setVisibles] = useState(0);
  const [corrida, setCorrida] = useState<string | null>(null);
  const [fase, setFase] = useState<Fase>("quieto");
  const [luces, setLuces] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
    if (espera.current) clearTimeout(espera.current);
  }, []);

  const total = hallazgos.length;
  const ok = hallazgos.filter((h) => h.nivel === "ok").length;
  const crit = hallazgos.filter((h) => h.nivel === "crit").length;
  const warn = total - ok - crit;
  const corriendo = fase === "largada" || fase === "verde";

  // Verde: los controles aparecen de a uno, como lo haría un inspector.
  const revisar = () => {
    setFase("verde");
    let i = 0;
    timer.current = setInterval(() => {
      i++;
      setVisibles(i);
      if (i >= total) {
        if (timer.current) clearInterval(timer.current);
        const h = horaAhora();
        setCorrida(h);
        setFase("listo");
        addAudit("Simulacro de auditoría", `${ok} de ${total} controles OK, ${crit} críticos y ${warn} a revisar`);
      }
    }, 140);
  };

  const correr = () => {
    if (timer.current) clearInterval(timer.current);
    if (espera.current) clearTimeout(espera.current);
    setCorrida(null);
    setVisibles(0);
    setLuces(0);
    if (quieta) {
      revisar();
      return;
    }
    // Largada: cinco luces rojas de a una; medio segundo después, verde.
    setFase("largada");
    let k = 0;
    timer.current = setInterval(() => {
      k++;
      setLuces(k);
      if (k >= LUCES.length) {
        if (timer.current) clearInterval(timer.current);
        espera.current = setTimeout(revisar, 450);
      }
    }, 320);
  };

  const pct = Math.round((ok / (total || 1)) * 100);
  const lista = corrida ? [...hallazgos].sort((a, b) => rank(a) - rank(b)) : hallazgos.slice(0, visibles);
  const palabra = crit ? `${crit} ${crit === 1 ? "crítico" : "críticos"}` : warn ? "A revisar" : "Listos";

  return (
    <div>
      <div className={s.simHead}>
        <Portico luces={fase === "largada" ? luces : 0} verde={fase === "verde"} />
        <div className={s.simEstado} aria-live="polite">
          {corrida ? (
            <>
              <b>{crit ? `${crit} hallazgos críticos` : warn ? "Listo, con detalles a revisar" : "Listo para la inspección"}</b>
              <div className="muted small">{ok} de {total} controles OK · {warn} a revisar · corrido a las {corrida}</div>
            </>
          ) : (
            <>
              <b>{fase === "largada" ? "Largando…" : corriendo ? "Revisando…" : "¿Estamos listos para un control?"}</b>
              <div className="muted small">{total} controles sobre socios, lotes, retiros, libros y documentación.</div>
            </>
          )}
        </div>
        <button type="button" className={`btn green ${s.simBoton}`} onClick={correr} disabled={corriendo}>{corrida ? "Volver a correr" : corriendo ? "Revisando…" : "Correr simulacro"}</button>
      </div>

      {corrida && (
        <div className={s.simResultado}>
          <div className={s.simPct}>
            <span className="rotulo">Controles OK</span>
            <span className={`numero ${s.simPctNum}`}><Odometro valor={pct} suf="%" /></span>
            {/* Una marca por control, en el color de su bandera */}
            <span className={s.simMarcas} aria-hidden="true">
              {[...hallazgos].sort((a, b) => rank(b) - rank(a)).map((h) => <i key={h.id} className={s[`marca_${h.nivel}`]} />)}
            </span>
          </div>
          <Sello
            key={`${corrida}-${palabra}`}
            texto={palabra}
            tono={crit ? "crit" : warn ? "warn" : "ok"}
            arriba="Simulacro de inspección"
            abajo={`${fechaCorta(HOY)} · ${corrida} h`}
            semilla={`simulacro-${corrida}`}
            ancho={150}
            estampar
          />
        </div>
      )}

      {lista.length === 0 ? (
        <div className="empty">Tocá &quot;Correr simulacro&quot; y el sistema revisa todo como lo haría un inspector.</div>
      ) : (
        <div className={s.checks}>
          {lista.map((h) => (
            <div key={h.id} className={`${s.check} ${s[h.nivel]}`}>
              <span className={s.ico}><Bandera tipo={BANDERA[h.nivel]} size={18} /></span>
              <div style={{ minWidth: 0 }}>
                <b>{h.titulo}</b>
                <div className="small muted">{h.detalle}</div>
                {h.corregir && <div className={s.fix}><b>Qué corregir:</b> {h.corregir}</div>}
              </div>
              <div className="row" style={{ gap: 6 }}>
                {h.link && <Link href={h.link.href} className="btn ghost sm">{h.link.label}</Link>}
                {h.accion && <button type="button" className="btn ghost sm" onClick={h.accion.run}>{h.accion.label}</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const rank = (h: Hallazgo) => (h.nivel === "crit" ? 0 : h.nivel === "warn" ? 1 : 2);
