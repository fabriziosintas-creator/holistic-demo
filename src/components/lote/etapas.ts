// La vuelta del lote: de la semilla a la dispensa en seis curvas. Cada curva
// es una etapa con el color de su parte del plan (Part 1 verde, Part 2 celeste,
// Part 3 violeta, Part 4 rosa); calidad lleva el verde de la etiqueta y del
// sello, y la dispensa la tinta de la letra chica. Todo determinista: "hoy" es HOY.

import type { EventoLote, GeneticaId, Lote, Retiro } from "@/lib/data";
import type { LineaFoto } from "@/components/marca2/PanelFoto";
import { HOY } from "@/lib/format";

export type EtapaId = "semilla" | "vege" | "flora" | "secado" | "calidad" | "dispensa";
/** hecha: ya pasó · curso: el lote está ahí · pendiente: todavía no llegó · roja: frenado en cuarentena. */
export type EstadoCurva = "hecha" | "curso" | "pendiente" | "roja";

export interface Etapa {
  id: EtapaId;
  nombre: string;
  parte: string;
  color: string;
  vacio: string;
}

export const ETAPAS: Etapa[] = [
  { id: "semilla", nombre: "Semilla", parte: "Part 1 · raíz", color: "var(--verde)", vacio: "Sin esquejes registrados." },
  { id: "vege", nombre: "Vege", parte: "Part 2 · vege y preflora", color: "var(--celeste)", vacio: "Todavía no se trasplantó." },
  { id: "flora", nombre: "Flora", parte: "Part 3 · floración", color: "var(--violeta)", vacio: "Todavía no pasó a flora." },
  { id: "secado", nombre: "Secado", parte: "Part 4 · cosecha y secado", color: "var(--rosa)", vacio: "Todavía no se cosechó." },
  { id: "calidad", nombre: "Calidad", parte: "Laboratorio y sello", color: "var(--etiqueta)", vacio: "Falta el análisis y la liberación." },
  { id: "dispensa", nombre: "Dispensa", parte: "Llegada al socio", color: "var(--tinta)", vacio: "Todavía no llegó a ningún socio." },
];

/** Cada genética tiene el color de una línea: la foto de su flor sale en ese duotono. */
export const LINEA_GEN: Record<GeneticaId, LineaFoto> = { gorilla: "verde", amnesia: "celeste", northern: "violeta", bluedream: "rosa", critical: "elite", purple: "elite" };

/** En qué curva cae cada evento del lote. */
export function etapaDe(paso: string): EtapaId {
  if (/esqueje|semilla/i.test(paso)) return "semilla";
  if (/trasplante|vege/i.test(paso)) return "vege";
  if (/flora/i.test(paso)) return "flora";
  if (/cosecha|secado|envasado|curado/i.test(paso)) return "secado";
  if (/dispens|agotado|retiro/i.test(paso)) return "dispensa";
  return "calidad"; // análisis, liberado, cuarentena, disponible, recall
}

export interface Curva extends Etapa {
  n: number;
  /** Lo que ya pasó (fecha hasta HOY). */
  eventos: EventoLote[];
  /** Lo que está agendado para después de HOY. */
  previstos: EventoLote[];
  estado: EstadoCurva;
  desde?: string;
  hasta?: string;
}

export interface Vuelta {
  curvas: Curva[];
  /** Índice (0 a 5) de la última curva a la que llegó el lote. */
  llego: number;
  /** El lote cruzó la meta: está en la dispensa o ya se dispensó completo. */
  completa: boolean;
  /** Bandera roja en calidad: el lote está en cuarentena. */
  roja: boolean;
  dispensa: { retiros: number; gramos: number; stock: number; agotado: boolean };
}

export function armarVuelta(lote: Lote, retiros: Retiro[]): Vuelta {
  const todos = [...lote.eventos].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const liberado = todos.find((e) => /liberado/i.test(e.paso) && e.fecha <= HOY);
  // Los retiros cuentan desde que el lote quedó liberado (antes eran de otro lote de la misma genética).
  const desdeLib = liberado?.fecha ?? lote.envasado ?? lote.cosecha;
  const mios = retiros
    .filter((r) => r.lote === lote.id && !r.anulado && r.fecha >= desdeLib && r.fecha <= HOY)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  const roja = lote.estado === "Cuarentena";
  const completa = lote.estado === "Disponible" || lote.estado === "Agotado";

  const base = ETAPAS.map((e, i) => {
    const ev = todos.filter((x) => etapaDe(x.paso) === e.id);
    return { ...e, n: i + 1, eventos: ev.filter((x) => x.fecha <= HOY), previstos: ev.filter((x) => x.fecha > HOY) };
  });
  const alcanzada = base.map((c) => (c.id === "dispensa" ? completa : c.eventos.length > 0));
  const llego = completa ? 5 : Math.max(0, alcanzada.lastIndexOf(true));

  const curvas: Curva[] = base.map((c, i) => {
    const estado: EstadoCurva =
      c.id === "calidad" && roja ? "roja" : i < llego || (i === llego && completa) ? "hecha" : i === llego ? "curso" : "pendiente";
    let desde = c.eventos[0]?.fecha;
    let hasta = c.eventos[c.eventos.length - 1]?.fecha;
    if (c.id === "dispensa" && completa) {
      desde = mios[0]?.fecha ?? desdeLib;
      hasta = mios[mios.length - 1]?.fecha ?? desde;
    }
    return { ...c, estado, desde, hasta };
  });

  return {
    curvas,
    llego,
    completa,
    roja,
    dispensa: { retiros: mios.length, gramos: mios.reduce((a, r) => a + r.gramos, 0), stock: lote.stock, agotado: lote.estado === "Agotado" },
  };
}
