"use client";

// "Necesita atención": avisos priorizados, filtrables y accionables.
// Lo que se resuelve se va con animación y queda en el registro.

import Link from "next/link";
import { useState } from "react";
import { Icono } from "@/components/Icono";
import { GEN, PROYECCION, enRango } from "@/lib/data";
import { HOY, dias } from "@/lib/format";
import { salaEnAlerta, useStore } from "@/lib/store";
import s from "@/app/(panel)/inicio.module.css";

type Tipo = "salas" | "stock" | "socios";
type Tono = "ok" | "warn" | "crit" | "info";

export interface Aviso {
  id: string;
  tipo: Tipo;
  tono: Tono;
  icono: string;
  titulo: string;
  /** Nombre corto para el saludo: "Lo urgente está primero: empezá por {corto}." */
  corto: string;
  detalle: string;
  link?: { href: string; label: string };
  accion?: { label: string; hecho: string; audit: [string, string] };
}

const FILTROS: { id: "todo" | Tipo; label: string }[] = [
  { id: "todo", label: "Todo" },
  { id: "salas", label: "Salas" },
  { id: "stock", label: "Stock y calidad" },
  { id: "socios", label: "Socios" },
];

/** Cuántos avisos se ven antes de "Ver N más". */
const VISIBLES = 4;

/** La lista de avisos, ordenada por urgencia, sin los que ya se resolvieron. */
export function useAvisos(resueltos: string[]): Aviso[] {
  const { salas, socios, lotes } = useStore();
  const s1 = salas[0];
  const deudores = socios.filter((x) => x.cuota !== "Al día");
  const vencen = socios.filter((x) => dias(x.vence) <= 30 && dias(x.vence) >= 0);
  const seAlejan = socios.filter((x) => dias(x.ultimoRetiro) <= -35);
  const cumple = socios.filter((x) => x.cumple === HOY.slice(5));
  const faltan = PROYECCION.filter((p) => p.cosecha < p.demanda * 3);

  const avisoSala1: Aviso = !enRango(s1.h, s1.obj.h)
    ? { id: "s1", tipo: "salas", tono: "warn", icono: "gota", titulo: `Sala 1: humedad en ${s1.h}%, objetivo ${s1.obj.h[0]} a ${s1.obj.h[1]}%`, corto: "la Sala 1", detalle: "Floración semana 6. El deshumidificador se prendió solo a las 16:20 y se avisó por WhatsApp al cultivador.", link: { href: "/cultivo", label: "Ver sala" } }
    : { id: "s1ok", tipo: "salas", tono: "ok", icono: "check", titulo: `Sala 1: humedad de vuelta en rango (${s1.h}%)`, corto: "la Sala 1", detalle: "A las 16:20 estaba en 61%. El sistema prendió el deshumidificador solo y avisó al cultivador.", link: { href: "/automatizacion", label: "Ver registro" } };

  const avisos: Aviso[] = [
    avisoSala1,
    ...salas.filter((x) => x.id !== "s1" && salaEnAlerta(x)).map<Aviso>((x) => ({
      id: `sala-${x.id}`, tipo: "salas", tono: "warn", icono: "termometro", titulo: `${x.nombre}: fuera de rango`, corto: `la ${x.nombre.split(" · ")[0]}`, detalle: `${x.t.toFixed(1)} °C y ${x.h}% de humedad. Las reglas automáticas ya están actuando.`, link: { href: "/cultivo", label: "Ver sala" },
    })),
    ...(faltan.length ? [{ id: "faltan", tipo: "stock" as const, tono: "crit" as const, icono: "cosechas", titulo: `${faltan.map((f) => GEN[f.gen].nombre).join(" y ")} van a faltar en febrero`, corto: "planificar la siembra", detalle: "La cosecha proyectada no cubre la demanda de los socios. Hay que sembrar esta semana.", link: { href: "/cosechas", label: "Planificar siembra" } }] : []),
    ...lotes.filter((l) => l.estado === "Cuarentena").map<Aviso>((l) => ({
      id: `cuar-${l.id}`, tipo: "stock", tono: "crit", icono: "calidad", titulo: `Lote ${l.id} en cuarentena`, corto: `el lote ${l.id}`, detalle: l.motivoEstado ?? "", link: { href: "/calidad", label: "Revisar lote" },
    })),
    ...(vencen.length ? [{ id: "reprocann", tipo: "socios" as const, tono: "warn" as const, icono: "cumplimiento", titulo: `${vencen.length} socios con REPROCANN por vencer en 30 días`, corto: "los REPROCANN por vencer", detalle: vencen.slice(0, 4).map((x) => `${x.nombre} (${dias(x.vence)} d)`).join(" · "), accion: { label: "Reenviar recordatorio", hecho: `Recordatorio reenviado por WhatsApp a ${vencen.length} socios`, audit: ["Recordatorio REPROCANN", `Reenviado a ${vencen.length} socios`] as [string, string] } }] : []),
    ...(deudores.length ? [{ id: "cuotas", tipo: "socios" as const, tono: "warn" as const, icono: "finanzas", titulo: `${deudores.length} socios deben la cuota`, corto: "las cuotas pendientes", detalle: "Ya recibieron el link de MercadoPago. El sistema reintenta el cobro en 3 días.", accion: { label: "Reenviar link de pago", hecho: `Link de pago reenviado a ${deudores.length} socios`, audit: ["Cobro de cuotas", `Link reenviado a ${deudores.length} socios`] as [string, string] } }] : []),
    ...(seAlejan.length ? [{ id: "alejan", tipo: "socios" as const, tono: "info" as const, icono: "comunicacion", titulo: `${seAlejan.length} socios no retiran hace más de 5 semanas`, corto: "los socios que no retiran", detalle: seAlejan.map((x) => x.nombre).join(" · "), accion: { label: "Enviar mensaje", hecho: `Mensaje de reconexión enviado a ${seAlejan.length} socios`, audit: ["Fidelización", `Mensaje a ${seAlejan.map((x) => x.nombre).join(", ")}`] as [string, string] } }] : []),
    ...cumple.map<Aviso>((x) => ({
      id: `cumple-${x.n}`, tipo: "socios", tono: "ok", icono: "regalo", titulo: `Hoy cumple años ${x.nombre}`, corto: `saludar a ${x.nombre}`, detalle: "Recibe 100 Holistic Points y 10% en el growshop toda la semana.", accion: { label: "Saludar", hecho: `Saludo de cumpleaños enviado a ${x.nombre}`, audit: ["Fidelización", `Saludo de cumpleaños a ${x.nombre}`] },
    })),
  ];
  return avisos.filter((a) => !resueltos.includes(a.id));
}

/** El primer aviso que hay que atender (amarilla o roja), para el saludo del Inicio. */
export const primerUrgente = (avisos: Aviso[]) => avisos.find((a) => a.tono === "warn" || a.tono === "crit");

/** Se puede usar sola (guarda lo resuelto adentro) o con el estado del Inicio,
 *  así el saludo sabe qué se resolvió. */
export function Atencion({ resueltos: resExt, onResuelto }: { resueltos?: string[]; onResuelto?: (id: string) => void } = {}) {
  const { toast, addAudit } = useStore();
  const [filtro, setFiltro] = useState<"todo" | Tipo>("todo");
  const [saliendo, setSaliendo] = useState<string[]>([]);
  const [resLocal, setResLocal] = useState<string[]>([]);
  const [expandida, setExpandida] = useState(false);
  const resueltos = resExt ?? resLocal;
  const avisos = useAvisos(resueltos);

  const filtrados = avisos.filter((a) => filtro === "todo" || a.tipo === filtro);
  const visibles = expandida ? filtrados : filtrados.slice(0, VISIBLES);
  const ocultos = filtrados.length - VISIBLES;
  const cuenta = (t: "todo" | Tipo) => avisos.filter((a) => t === "todo" || a.tipo === t).length;
  const elegirFiltro = (f: "todo" | Tipo) => {
    setFiltro(f);
    setExpandida(false);
  };

  const resolver = (a: Aviso, hecho?: string, audit?: [string, string]) => {
    if (hecho) toast(hecho);
    if (audit) addAudit(audit[0], audit[1]);
    setSaliendo((x) => [...x, a.id]);
    setTimeout(() => {
      if (onResuelto) onResuelto(a.id);
      else setResLocal((x) => [...x, a.id]);
      setSaliendo((x) => x.filter((id) => id !== a.id));
    }, 380);
  };

  return (
    <div className={`card ${s.panel}`}>
      <div className={s.panelHead}>
        <h2>Necesita atención</h2>
        <span className={s.contadorAtencion}>{avisos.length}</span>
      </div>
      <div className={s.filtros} role="tablist" aria-label="Filtrar avisos">
        {FILTROS.map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={filtro === f.id} className={`${s.filtro} ${filtro === f.id ? s.filtroOn : ""}`} onClick={() => elegirFiltro(f.id)}>
            {f.label}<span>{cuenta(f.id)}</span>
          </button>
        ))}
      </div>
      <div className={s.avisos}>
        {visibles.map((a, i) => (
          <div key={a.id} className={`${s.aviso} ${s[`tono_${a.tono}`]} ${saliendo.includes(a.id) ? s.saliendo : ""}`} style={{ animationDelay: `${i * 60}ms` }}>
            <span className={s.avisoIco}><Icono nombre={a.icono} size={17} /></span>
            <div className={s.avisoTexto}>
              <b>{a.titulo}</b>
              <span>{a.detalle}</span>
              <div className={s.avisoAcciones}>
                {a.accion && (
                  <button type="button" className="btn green sm" onClick={() => resolver(a, a.accion!.hecho, a.accion!.audit)}>
                    <Icono nombre="enviar" size={13} /> {a.accion.label}
                  </button>
                )}
                {a.link && <Link href={a.link.href} className="btn ghost sm">{a.link.label} →</Link>}
              </div>
            </div>
            <button type="button" className={s.visto} onClick={() => resolver(a)} aria-label="Marcar como visto" title="Marcar como visto">
              <Icono nombre="check" size={15} />
            </button>
          </div>
        ))}
        {ocultos > 0 && (
          <button type="button" className={s.verMas} onClick={() => setExpandida((x) => !x)} aria-expanded={expandida}>
            {expandida ? "Ver menos" : `Ver ${ocultos} más`}
          </button>
        )}
        {visibles.length === 0 && (
          <div className={s.todoOk}>
            <span className={s.todoOkIco}><Icono nombre="check" size={26} /></span>
            <b>Todo en orden</b>
            <span className="muted small">No queda nada pendiente {filtro === "todo" ? "" : "en este filtro"}.</span>
          </div>
        )}
      </div>
    </div>
  );
}
