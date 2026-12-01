"use client";

// "Necesita atención": avisos priorizados, filtrables y accionables.
// Lo que se resuelve se va con animación y queda en el registro.

import Link from "next/link";
import { useState } from "react";
import { Bandera, type TipoBandera } from "@/components/carrera";
import { Icono } from "@/components/Icono";
import { GEN, PROYECCION, enRango } from "@/lib/data";
import { HOY, dias } from "@/lib/format";
import { salaEnAlerta, useStore } from "@/lib/store";
import s from "@/app/(panel)/inicio.module.css";

type Tipo = "salas" | "stock" | "socios";
type Tono = "ok" | "warn" | "crit" | "info";

interface Aviso {
  id: string;
  tipo: Tipo;
  tono: Tono;
  icono: string;
  titulo: string;
  detalle: string;
  link?: { href: string; label: string };
  accion?: { label: string; hecho: string; audit: [string, string] };
}

// Cada aviso lleva la bandera de carrera que corresponde a su gravedad.
const BANDERA: Record<Tono, TipoBandera> = { crit: "roja", warn: "amarilla", info: "azul", ok: "verde" };

const FILTROS: { id: "todo" | Tipo; label: string }[] = [
  { id: "todo", label: "Todo" },
  { id: "salas", label: "Salas" },
  { id: "stock", label: "Stock y calidad" },
  { id: "socios", label: "Socios" },
];

export function Atencion() {
  const { salas, socios, lotes, toast, addAudit } = useStore();
  const [filtro, setFiltro] = useState<"todo" | Tipo>("todo");
  const [saliendo, setSaliendo] = useState<string[]>([]);
  const [resueltos, setResueltos] = useState<string[]>([]);

  const s1 = salas[0];
  const deudores = socios.filter((x) => x.cuota !== "Al día");
  const vencen = socios.filter((x) => dias(x.vence) <= 30 && dias(x.vence) >= 0);
  const seAlejan = socios.filter((x) => dias(x.ultimoRetiro) <= -35);
  const cumple = socios.filter((x) => x.cumple === HOY.slice(5));
  const faltan = PROYECCION.filter((p) => p.cosecha < p.demanda * 3);

  const avisoSala1: Aviso = !enRango(s1.h, s1.obj.h)
    ? { id: "s1", tipo: "salas", tono: "warn", icono: "gota", titulo: `Sala 1: humedad en ${s1.h}%, objetivo ${s1.obj.h[0]} a ${s1.obj.h[1]}%`, detalle: "Floración semana 6. El deshumidificador se prendió solo a las 16:20 y se avisó por WhatsApp al cultivador.", link: { href: "/cultivo", label: "Ver sala" } }
    : { id: "s1ok", tipo: "salas", tono: "ok", icono: "check", titulo: `Sala 1: humedad de vuelta en rango (${s1.h}%)`, detalle: "A las 16:20 estaba en 61%. El sistema prendió el deshumidificador solo y avisó al cultivador.", link: { href: "/automatizacion", label: "Ver registro" } };

  const avisos: Aviso[] = [
    avisoSala1,
    ...salas.filter((x) => x.id !== "s1" && salaEnAlerta(x)).map<Aviso>((x) => ({
      id: `sala-${x.id}`, tipo: "salas", tono: "warn", icono: "termometro", titulo: `${x.nombre}: fuera de rango`, detalle: `${x.t.toFixed(1)} °C y ${x.h}% de humedad. Las reglas automáticas ya están actuando.`, link: { href: "/cultivo", label: "Ver sala" },
    })),
    ...(faltan.length ? [{ id: "faltan", tipo: "stock" as const, tono: "crit" as const, icono: "cosechas", titulo: `${faltan.map((f) => GEN[f.gen].nombre).join(" y ")} van a faltar en febrero`, detalle: "La cosecha proyectada no cubre la demanda de los socios. Hay que sembrar esta semana.", link: { href: "/cosechas", label: "Planificar siembra" } }] : []),
    ...lotes.filter((l) => l.estado === "Cuarentena").map<Aviso>((l) => ({
      id: `cuar-${l.id}`, tipo: "stock", tono: "crit", icono: "calidad", titulo: `Lote ${l.id} en cuarentena`, detalle: l.motivoEstado ?? "", link: { href: "/calidad", label: "Revisar lote" },
    })),
    ...(vencen.length ? [{ id: "reprocann", tipo: "socios" as const, tono: "warn" as const, icono: "cumplimiento", titulo: `${vencen.length} socios con REPROCANN por vencer en 30 días`, detalle: vencen.slice(0, 4).map((x) => `${x.nombre} (${dias(x.vence)} d)`).join(" · "), accion: { label: "Reenviar recordatorio", hecho: `Recordatorio reenviado por WhatsApp a ${vencen.length} socios`, audit: ["Recordatorio REPROCANN", `Reenviado a ${vencen.length} socios`] as [string, string] } }] : []),
    ...(deudores.length ? [{ id: "cuotas", tipo: "socios" as const, tono: "warn" as const, icono: "finanzas", titulo: `${deudores.length} socios deben la cuota`, detalle: "Ya recibieron el link de MercadoPago. El sistema reintenta el cobro en 3 días.", accion: { label: "Reenviar link de pago", hecho: `Link de pago reenviado a ${deudores.length} socios`, audit: ["Cobro de cuotas", `Link reenviado a ${deudores.length} socios`] as [string, string] } }] : []),
    ...(seAlejan.length ? [{ id: "alejan", tipo: "socios" as const, tono: "info" as const, icono: "comunicacion", titulo: `${seAlejan.length} socios no retiran hace más de 5 semanas`, detalle: seAlejan.map((x) => x.nombre).join(" · "), accion: { label: "Enviar mensaje", hecho: `Mensaje de reconexión enviado a ${seAlejan.length} socios`, audit: ["Fidelización", `Mensaje a ${seAlejan.map((x) => x.nombre).join(", ")}`] as [string, string] } }] : []),
    ...cumple.map<Aviso>((x) => ({
      id: `cumple-${x.n}`, tipo: "socios", tono: "ok", icono: "regalo", titulo: `Hoy cumple años ${x.nombre}`, detalle: "Recibe 100 Holistic Points y 10% en el growshop toda la semana.", accion: { label: "Saludar", hecho: `Saludo de cumpleaños enviado a ${x.nombre}`, audit: ["Fidelización", `Saludo de cumpleaños a ${x.nombre}`] },
    })),
  ].filter((a) => !resueltos.includes(a.id));

  const visibles = avisos.filter((a) => filtro === "todo" || a.tipo === filtro);
  const cuenta = (t: "todo" | Tipo) => avisos.filter((a) => t === "todo" || a.tipo === t).length;

  const resolver = (a: Aviso, hecho?: string, audit?: [string, string]) => {
    if (hecho) toast(hecho);
    if (audit) addAudit(audit[0], audit[1]);
    setSaliendo((x) => [...x, a.id]);
    setTimeout(() => {
      setResueltos((x) => [...x, a.id]);
      setSaliendo((x) => x.filter((id) => id !== a.id));
    }, 380);
  };

  return (
    <section className={`etq ${s.panel} ${s.atencion}`}>
      <div className={s.panelHead}>
        <h2>Necesita atención</h2>
        <span className={s.contadorAtencion}><span className="numero">{avisos.length}</span> {avisos.length === 1 ? "aviso" : "avisos"}</span>
      </div>
      <div className={s.filtros} role="tablist" aria-label="Filtrar avisos">
        {FILTROS.map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={filtro === f.id} className={`${s.filtro} ${filtro === f.id ? s.filtroOn : ""}`} onClick={() => setFiltro(f.id)}>
            {f.label}<span>{cuenta(f.id)}</span>
          </button>
        ))}
      </div>
      <div className={s.avisos}>
        {visibles.map((a, i) => (
          <div key={a.id} className={`${s.aviso} ${s[`tono_${a.tono}`]} ${saliendo.includes(a.id) ? s.saliendo : ""}`} style={{ animationDelay: `${i * 60}ms` }}>
            <span className={s.avisoBandera}>
              <Bandera tipo={saliendo.includes(a.id) ? "cuadros" : BANDERA[a.tono]} size={22} />
            </span>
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
        {visibles.length === 0 && (
          <div className={s.todoOk}>
            <Bandera tipo="cuadros" size={44} />
            <b>Todo en orden</b>
            <span className="muted small">No queda nada pendiente {filtro === "todo" ? "" : "en este filtro"}.</span>
          </div>
        )}
      </div>
      <p className={s.leyenda}>
        <span><Bandera tipo="roja" size={13} /> urgente</span>
        <span><Bandera tipo="amarilla" size={13} /> atención</span>
        <span><Bandera tipo="azul" size={13} /> para tener en cuenta</span>
        <span><Bandera tipo="cuadros" size={13} /> resuelto</span>
      </p>
    </section>
  );
}
