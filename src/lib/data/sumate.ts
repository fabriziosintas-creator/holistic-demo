// "Sumate a Holistic": las preguntas del inicio para quien se quiere sumar y el
// perfil que sale de las respuestas. Dosis, precios y tramos son los de EJEMPLO
// del resto de la demo (reemplazar por la tabla y la lista oficial).

import { PROD, planNutricion, presentacionesPara, totalPorProducto, type TipoCultivo } from "@/lib/data";
import { ALIADOS, DESCUENTO_KIT, LINEA_INFO, TRAMOS, puntosPor, type Aliado, type LineaNutri } from "@/lib/data/marca";
import { fmt, HOY, sumarDias } from "@/lib/format";

export type Modo = "club" | "propio" | "terceros" | "growshop";
export type EstadoRepro = "vigente" | "tramite" | "quiero" | "no";
export type Modalidad = "autocultivo" | "tercero" | "ong";
export type Experiencia = "nunca" | "menos1" | "1a3" | "mas3";
export type Lugar = "interior" | "exterior" | "invernadero";
export type Sustrato = "tierra" | "coco" | "hidro";
export type Marca = "holistic" | "otra" | "organico" | "ninguno";
export type VentaMes = "menos12" | "12a47" | "48a119" | "120mas";
export type Paso = "modo" | "reprocann" | "datos" | "experiencia" | "cultivo" | "fertilizantes" | "local";

export interface Respuestas {
  modo?: Modo;
  repro?: EstadoRepro;
  modalidad?: Modalidad;
  vence: string;
  edad: string;
  provincia: string;
  localidad: string;
  experiencia?: Experiencia;
  lugar?: Lugar;
  m2: number;
  plantas: number;
  sustrato?: Sustrato;
  marca?: Marca;
  lineas: LineaNutri[];
  otraMarca: string;
  /** Tamaño del bidón que compra, en ml. 0 = no sabe. */
  bidon?: number;
  /** Cada cuántos meses lo compra. */
  cadaMeses?: number;
  /** Growshop */
  local: string;
  vendeHolistic?: boolean;
  ventaMes?: VentaMes;
}

export const VACIAS: Respuestas = {
  vence: "", edad: "", provincia: "", localidad: "", m2: 1, plantas: 4, lineas: [], otraMarca: "", local: "",
};

export const MODOS: { id: Modo; titulo: string; desc: string }[] = [
  { id: "club", titulo: "Retirar en el club", desc: "Ser socio y retirar tu flor en la sede" },
  { id: "propio", titulo: "Cultivar yo", desc: "Plan de cultivo, fertilizantes y seguimiento" },
  { id: "terceros", titulo: "Cultivar para otros", desc: "Sos cultivador solidario de uno o más pacientes" },
  { id: "growshop", titulo: "Tengo un growshop", desc: "Vender Holistic en tu local" },
];

export const ESTADOS_REPRO: { id: EstadoRepro; titulo: string; desc: string }[] = [
  { id: "vigente", titulo: "Sí, vigente", desc: "Tengo la credencial al día" },
  { id: "tramite", titulo: "En trámite", desc: "Ya lo pedí y estoy esperando" },
  { id: "quiero", titulo: "Quiero tramitarlo", desc: "Te ayudamos con un médico de la red" },
  { id: "no", titulo: "No tengo", desc: "Por ahora no" },
];

export const MODALIDADES: { id: Modalidad; titulo: string }[] = [
  { id: "autocultivo", titulo: "Autocultivo" },
  { id: "tercero", titulo: "Por un tercero" },
  { id: "ong", titulo: "Por una ONG" },
];

export const EXPERIENCIAS: { id: Experiencia; titulo: string }[] = [
  { id: "nunca", titulo: "Todavía no cultivo" },
  { id: "menos1", titulo: "Menos de 1 año" },
  { id: "1a3", titulo: "De 1 a 3 años" },
  { id: "mas3", titulo: "Más de 3 años" },
];

export const LUGARES: { id: Lugar; titulo: string }[] = [
  { id: "interior", titulo: "Interior" },
  { id: "exterior", titulo: "Exterior" },
  { id: "invernadero", titulo: "Invernadero" },
];

export const SUSTRATOS: { id: Sustrato; titulo: string }[] = [
  { id: "tierra", titulo: "Tierra o sustrato" },
  { id: "coco", titulo: "Fibra de coco" },
  { id: "hidro", titulo: "Hidroponía" },
];

export const MARCAS: { id: Marca; titulo: string }[] = [
  { id: "holistic", titulo: "Holistic" },
  { id: "otra", titulo: "Otra marca" },
  { id: "organico", titulo: "Orgánicos o caseros" },
  { id: "ninguno", titulo: "Todavía ninguno" },
];

export const BIDONES: { ml: number; titulo: string }[] = [
  { ml: 250, titulo: "250 ml" },
  { ml: 500, titulo: "500 ml" },
  { ml: 1000, titulo: "1 L" },
  { ml: 5000, titulo: "5 L" },
  { ml: 0, titulo: "No sé" },
];

export const FRECUENCIAS: { meses: number; titulo: string }[] = [
  { meses: 1, titulo: "Cada mes" },
  { meses: 2, titulo: "Cada 2 meses" },
  { meses: 3, titulo: "Cada 3 meses" },
  { meses: 6, titulo: "Cada 6 meses" },
];

export const VENTAS: { id: VentaMes; titulo: string; unidades: number }[] = [
  { id: "menos12", titulo: "Menos de 12", unidades: 12 },
  { id: "12a47", titulo: "De 12 a 47", unidades: 12 },
  { id: "48a119", titulo: "De 48 a 119", unidades: 48 },
  { id: "120mas", titulo: "120 o más", unidades: 120 },
];

export const PROVINCIAS = [
  "CABA", "Buenos Aires", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes", "Entre Ríos", "Formosa", "Jujuy", "La Pampa",
  "La Rioja", "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta", "San Juan", "San Luis", "Santa Cruz", "Santa Fe",
  "Santiago del Estero", "Tierra del Fuego", "Tucumán",
];

/** Qué preguntas le tocan según lo que ya contestó. */
export function pasosPara(r: Respuestas): Paso[] {
  if (r.modo === "growshop") return ["modo", "datos", "local"];
  const base: Paso[] = ["modo", "reprocann", "datos", "experiencia"];
  // Quien solo va a retirar en el club y no cultiva no necesita las preguntas de cultivo.
  if (r.modo === "club" && r.experiencia === "nunca") return base;
  return [...base, "cultivo", "fertilizantes"];
}

/** ¿Puede pasar a la pregunta siguiente? */
export function completo(p: Paso, r: Respuestas): boolean {
  switch (p) {
    case "modo": return !!r.modo;
    case "reprocann": return !!r.repro && (r.repro !== "vigente" || !!r.modalidad);
    case "datos": return Number(r.edad) >= 18 && Number(r.edad) <= 110 && !!r.provincia;
    case "experiencia": return !!r.experiencia;
    case "cultivo": return !!r.lugar && !!r.sustrato && r.m2 > 0 && r.plantas > 0;
    case "fertilizantes":
      if (!r.marca) return false;
      if (r.marca === "ninguno") return true;
      if (r.marca === "holistic" && r.lineas.length === 0) return false;
      return r.bidon !== undefined && (r.bidon === 0 || !!r.cadaMeses);
    case "local": return r.vendeHolistic !== undefined && !!r.ventaMes;
  }
}

/* ---------------- Cuentas del perfil ---------------- */

/** Litros de riego por planta por semana (valores de ejemplo, los mismos que usan los kits del growshop). */
export function litrosPorPlanta(lugar: Lugar, sustrato: Sustrato): number {
  if (sustrato === "hidro") return 5;
  if (lugar === "exterior") return 8;
  if (lugar === "invernadero") return 6;
  return sustrato === "coco" ? 4 : 3;
}

export function tipoCultivo(lugar: Lugar): TipoCultivo {
  return lugar === "interior" ? "fotoperiodica" : "exterior";
}

export function lineaRecomendada(r: Respuestas): { linea: LineaNutri; motivo: string } {
  if (r.marca === "holistic" && r.lineas.length === 1) return { linea: r.lineas[0], motivo: "Es la que ya usás. Te armamos el plan con esa." };
  if (r.sustrato === "hidro" || r.sustrato === "coco") return { linea: "Elite", motivo: "Elite A + B está hecha para hidroponía y fibra de coco." };
  const experto = r.experiencia === "1a3" || r.experiencia === "mas3";
  if (r.lugar === "interior" && experto) return { linea: "Race", motivo: "Ya tenés experiencia: Race te da un producto por etapa para afinar cada fase." };
  return { linea: "Pro", motivo: "Un sólido soluble por etapa: la más simple para arrancar y la que más rinde." };
}

export interface Consumo {
  /** ml de líquidos por mes */
  mlMes: number;
  /** g de sólidos por mes */
  gMes: number;
  semanas: number;
  /** Cantidad total del ciclo por producto (g o ml). */
  total: Record<string, number>;
}

export function consumoEstimado(r: Respuestas, linea: LineaNutri): Consumo | null {
  if (!r.lugar || !r.sustrato) return null;
  const plan = planNutricion(linea, tipoCultivo(r.lugar));
  const total = totalPorProducto(plan, r.plantas * litrosPorPlanta(r.lugar, r.sustrato));
  const semanas = plan.length;
  const porMes = 4.345 / semanas;
  let ml = 0;
  let g = 0;
  for (const [id, q] of Object.entries(total)) {
    if (PROD[id].unidad === "g") g += q;
    else ml += q;
  }
  return { mlMes: ml * porMes, gMes: g * porMes, semanas, total };
}

/** Lo que el cultivador dice que usa por mes, a partir del bidón y de cada cuánto lo compra. */
export function consumoDeclarado(r: Respuestas): number | null {
  if (!r.bidon || !r.cadaMeses) return null;
  return r.bidon / r.cadaMeses;
}

export function volTxt(ml: number): string {
  if (ml >= 1000) return `${fmt(ml / 1000, ml >= 10000 ? 0 : 1)} L`;
  if (ml >= 100) return `${Math.round(ml / 10) * 10} ml`;
  return `${Math.max(5, Math.round(ml / 5) * 5)} ml`;
}

export function pesoTxt(g: number): string {
  if (g >= 1000) return `${fmt(g / 1000, 1)} kg`;
  return `${Math.max(5, Math.round(g / 5) * 5)} g`;
}

export interface ItemKit { prodId: string; nombre: string; tam: number; unidades: number; unitario: number; precio: number }

/** Kit para un ciclo completo: la combinación de presentaciones más barata de cada producto. */
export function kitCiclo(c: Consumo): { items: ItemKit[]; lista: number; conDescuento: number; puntos: number } {
  const items: ItemKit[] = [];
  for (const [id, q] of Object.entries(c.total)) {
    for (const p of presentacionesPara(id, q)) items.push({ prodId: id, nombre: PROD[id].nombre, tam: p.tam, unidades: p.unidades, unitario: p.precio, precio: p.precio * p.unidades });
  }
  const lista = items.reduce((a, i) => a + i.precio, 0);
  const conDescuento = lista * (1 - DESCUENTO_KIT);
  return { items, lista, conDescuento, puntos: puntosPor(conDescuento) };
}

/** Cuándo le avisamos que se le termina el fertilizante. */
export function proximaCompra(r: Respuestas): string | null {
  if (!r.cadaMeses || !r.bidon) return null;
  return sumarDias(HOY, Math.round(r.cadaMeses * 30.4) - 7);
}

/** Growshop aliado más cercano (los de ejemplo). */
export function aliadoCercano(r: Respuestas): Aliado | null {
  const loc = r.localidad.toLowerCase();
  const por = (id: string) => ALIADOS.find((a) => a.id === id) ?? null;
  switch (r.provincia) {
    case "CABA": return por("a1");
    case "Santa Fe": return por("a2");
    case "Córdoba": return por("a3");
    case "Mendoza": return por("a5");
    case "Buenos Aires":
      if (/mar del plata|miramar|necochea|balcarce/.test(loc)) return por("a6");
      if (/san isidro|vicente l[oó]pez|olivos|tigre|san fernando|pilar|escobar|mart[ií]nez|zona norte/.test(loc)) return por("a7");
      return por("a4");
    default: return null;
  }
}

export function tramoGrowshop(v: VentaMes) {
  const u = VENTAS.find((x) => x.id === v)?.unidades ?? 12;
  return [...TRAMOS].reverse().find((t) => u >= t.min) ?? TRAMOS[1];
}

export const colorLinea = (l: LineaNutri) => LINEA_INFO[l].color;
