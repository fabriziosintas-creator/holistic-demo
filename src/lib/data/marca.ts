// Datos de ejemplo del área Marca Holistic (growshop y fertilizantes).
// Precios, dosis, stock, ensayos y análisis son de EJEMPLO: reemplazar por
// la lista oficial, la tabla de dosis y los datos reales de los ensayos.

import { PROD, PRODUCTOS, SOCIOS_INICIALES, type Etapa, type GeneticaId, type Linea, type TipoCultivo } from "@/lib/data";
import { HOY, clamp, seeded, sumarDias } from "@/lib/format";

/* =========================================================================
   Utilidades
   ========================================================================= */

/** Holistic Points: 1 punto cada $ 12.000 (programa actual de la marca). */
export const PUNTOS_CADA = 12000;
export const puntosPor = (monto: number) => Math.floor(monto / PUNTOS_CADA);

export const LINEAS = ["Pro", "Elite", "Race"] as const;
export type LineaNutri = (typeof LINEAS)[number];

export const LINEA_INFO: Record<LineaNutri, { color: string; desc: string }> = {
  Pro: { color: "#5fd38d", desc: "4 sólidos solubles por etapa" },
  Elite: { color: "#f2f2ee", desc: "Líquido A + B para hidro, coco y sustratos" },
  Race: { color: "#a98bf0", desc: "Sistema líquido de 5 productos" },
};

export const TIPOS: { id: TipoCultivo; nombre: string; desc: string }[] = [
  { id: "fotoperiodica", nombre: "Fotoperiódica", desc: "Indoor con cambio a 12/12" },
  { id: "automatica", nombre: "Automática", desc: "Florece sola, ciclo corto" },
  { id: "exterior", nombre: "Exterior", desc: "Al sol, ciclo largo" },
];

export const ETAPA_COLOR: Record<Etapa, string> = {
  Enraizamiento: "#5ec8e8",
  Vegetativo: "#5fd38d",
  Preflora: "#f2c25e",
  Floración: "#a98bf0",
  Final: "#f28ab8",
};

export function tamTxt(prodId: string, tam: number): string {
  const g = PROD[prodId]?.unidad === "g";
  if (tam >= 1000) return `${tam / 1000} ${g ? "kg" : "L"}`;
  return `${tam} ${g ? "g" : "ml"}`;
}

export const nombreSocio = (n: number) => SOCIOS_INICIALES.find((s) => s.n === n)?.nombre ?? `Cliente #${n}`;

/* =========================================================================
   Stock único (inventario del growshop, compartido por todos los canales)
   ========================================================================= */

export type Canal = "web" | "ml" | "local" | "wa";

export const CANALES: { id: Canal; nombre: string; color: string }[] = [
  { id: "web", nombre: "Web", color: "#5fd38d" },
  { id: "ml", nombre: "MercadoLibre", color: "#f2c25e" },
  { id: "local", nombre: "Local", color: "#5ec8e8" },
  { id: "wa", nombre: "WhatsApp", color: "#f28ab8" },
];

export interface Sku {
  id: string;
  prodId?: string;
  tam?: number;
  nombre: string;
  linea: Linea | "Accesorios";
  precio: number;
  stock: number;
  /** Unidades vendidas por semana, sumando todos los canales. */
  ventasSemana: number;
  proveedor: string;
  /** Días que tarda el proveedor en entregar. */
  entregaDias: number;
  color: string;
}

export const skuId = (prodId: string, tam: number) => `${prodId}|${tam}`;

function armarSkus(): Sku[] {
  const r = seeded(4401);
  const out: Sku[] = [];
  for (const p of PRODUCTOS) {
    p.presentaciones.forEach((pr, i) => {
      const chico = i < 2;
      const ventas = Math.max(1, Math.round((chico ? 4 : 1) + r() * (chico ? 9 : 4)));
      out.push({
        id: skuId(p.id, pr.tam), prodId: p.id, tam: pr.tam, nombre: `${p.nombre} ${tamTxt(p.id, pr.tam)}`, linea: p.linea, precio: pr.precio,
        stock: Math.round(ventas * (1 + r() * 5)), ventasSemana: ventas, proveedor: "Planta Holistic", entregaDias: 4, color: p.color,
      });
    });
  }
  const acc: [string, number, string, number, number, number][] = [
    ["Sustrato orgánico 50 L", 18500, "Proveedor de sustratos", 7, 9, 6],
    ["Maceta textil 11 L", 4900, "Proveedor de macetas", 10, 8, 11],
    ["Medidor de pH digital", 38000, "Importador de instrumentos", 25, 2, 3],
    ["Kit de riego por goteo", 27000, "Proveedor de riego", 12, 3, 9],
  ];
  for (const [nombre, precio, proveedor, entregaDias, ventasSemana, stock] of acc) {
    out.push({ id: "acc-" + nombre.split(" ")[0].toLowerCase(), nombre, linea: "Accesorios", precio, stock, ventasSemana, proveedor, entregaDias, color: "#9a9f9b" });
  }
  // Algunos casos armados para la demo
  const set = (id: string, stock: number, ventasSemana: number) => {
    const s = out.find((x) => x.id === id);
    if (s) Object.assign(s, { stock, ventasSemana });
  };
  set(skuId("pro-flora", 100), 6, 14);
  set(skuId("race-3a", 500), 3, 11);
  set(skuId("race-4", 250), 5, 12);
  set(skuId("elite-a", 1000), 4, 4);
  return out;
}

export const SKUS_INICIALES: Sku[] = armarSkus();

/* =========================================================================
   Recompra automática
   ========================================================================= */

export interface ClienteRecompra {
  socio: number;
  prodId: string;
  tam: number;
  compra: string;
  /** Litros de riego por semana. */
  litros: number;
  /** Dosis por litro que está usando (g o ml). */
  dosis: number;
  canal: Canal;
}

export const CLIENTES_RECOMPRA: ClienteRecompra[] = [
  { socio: 1102, prodId: "pro-vegetativo", tam: 25, compra: "2026-11-10", litros: 10, dosis: 0.75, canal: "wa" },
  { socio: 1041, prodId: "race-3a", tam: 500, compra: "2026-10-08", litros: 30, dosis: 2, canal: "web" },
  { socio: 1023, prodId: "pro-flora", tam: 100, compra: "2026-10-20", litros: 18, dosis: 0.9, canal: "local" },
  { socio: 1138, prodId: "race-4", tam: 250, compra: "2026-10-12", litros: 15, dosis: 2, canal: "ml" },
  { socio: 1117, prodId: "bio", tam: 250, compra: "2026-10-01", litros: 20, dosis: 1, canal: "web" },
  { socio: 1090, prodId: "elite-a", tam: 1000, compra: "2026-08-20", litros: 25, dosis: 2, canal: "wa" },
];

/** Fecha estimada en que se termina el envase según la dosis y los litros. */
export function fechaFin(c: ClienteRecompra): string {
  const semanas = c.tam / (c.dosis * c.litros);
  return sumarDias(c.compra, Math.round(semanas * 7));
}

/* =========================================================================
   Kits armados por la IA
   ========================================================================= */

export type PerfilKit = "indoor" | "exterior" | "hidro";

export const KITS: Record<PerfilKit, { nombre: string; linea: LineaNutri; tipo: TipoCultivo; litrosPlanta: number; motivo: string }> = {
  indoor: { nombre: "Indoor", linea: "Pro", tipo: "fotoperiodica", litrosPlanta: 3, motivo: "Compraste macetas de 11 L y Pro Vegetativo el mes pasado" },
  exterior: { nombre: "Exterior", linea: "Pro", tipo: "exterior", litrosPlanta: 8, motivo: "Es temporada de siembra de exterior y cultivás en tierra" },
  hidro: { nombre: "Hidro y coco", linea: "Elite", tipo: "fotoperiodica", litrosPlanta: 5, motivo: "Compraste fibra de coco y un medidor de pH" },
};

export const DESCUENTO_KIT = 0.12;

/* =========================================================================
   Diagnóstico por foto (resultados de ejemplo)
   ========================================================================= */

export type Sintoma = "nitrogeno" | "exceso" | "calmag" | "sana";

export const DIAGNOSTICOS: Record<Sintoma, { titulo: string; foto: string; hallazgo: string; confianza: number; accion: string; prodId: string; tam: number }> = {
  nitrogeno: { titulo: "Hojas de abajo amarillas", foto: "Vegetativo, semana 4", hallazgo: "Carencia de nitrógeno", confianza: 92, accion: "Subí la dosis de vegetativo a 1 g/L las próximas 2 semanas y retirá las hojas que ya están amarillas.", prodId: "pro-vegetativo", tam: 100 },
  exceso: { titulo: "Puntas quemadas", foto: "Floración, semana 3", hallazgo: "Exceso de sales (EC alta)", confianza: 88, accion: "Regá una vez solo con agua, bajá la dosis 25% y sumá el estimulante para recuperar raíces.", prodId: "bio", tam: 250 },
  calmag: { titulo: "Manchas color óxido", foto: "Floración, semana 5", hallazgo: "Falta de calcio y magnesio", confianza: 81, accion: "Pasá a Elite A + B en partes iguales, que aporta calcio y magnesio, y controlá el pH entre 5,8 y 6,2.", prodId: "elite-b", tam: 500 },
  sana: { titulo: "Planta sana", foto: "Floración, semana 6", hallazgo: "Sin carencias visibles", confianza: 95, accion: "Seguí con tu plan. Esta semana te toca la dosis de engorde: preparate para la etapa final.", prodId: "day0", tam: 250 },
};

/* =========================================================================
   Reseñas con fotos de cosecha
   ========================================================================= */

export const RESENAS: { socio: number; gen: GeneticaId; linea: LineaNutri; estrellas: number; texto: string; rinde: number; semanas: number }[] = [
  { socio: 1023, gen: "northern", linea: "Pro", estrellas: 5, texto: "Seguí el plan semana a semana y fue la cosecha más pareja que tuve.", rinde: 58, semanas: 14 },
  { socio: 1117, gen: "amnesia", linea: "Race", estrellas: 5, texto: "Los colores de Race hacen imposible equivocarse de botella.", rinde: 64, semanas: 17 },
  { socio: 1110, gen: "bluedream", linea: "Elite", estrellas: 4, texto: "En coco anduvo perfecto. El pH se mantuvo estable todo el ciclo.", rinde: 55, semanas: 15 },
  { socio: 1102, gen: "critical", linea: "Pro", estrellas: 5, texto: "Con el polvo un envase de 100 g me alcanzó para todo el engorde.", rinde: 71, semanas: 13 },
];

/* =========================================================================
   Mayoristas, growshops aliados y precios por volumen
   ========================================================================= */

export const TRAMOS: { min: number; nombre: string; desc: number }[] = [
  { min: 1, nombre: "Minorista", desc: 0 },
  { min: 12, nombre: "Aliado inicial", desc: 0.25 },
  { min: 48, nombre: "Aliado plata", desc: 0.32 },
  { min: 120, nombre: "Aliado oro", desc: 0.38 },
];

export const tramoPara = (unidades: number) => [...TRAMOS].reverse().find((t) => unidades >= t.min) ?? TRAMOS[0];

export interface Aliado {
  id: string;
  nombre: string;
  ciudad: string;
  /** Unidades vendidas en el mes. */
  unidades: number;
  capacitado: boolean;
  pop: boolean;
}

export const ALIADOS: Aliado[] = [
  { id: "a1", nombre: "Local aliado Palermo", ciudad: "CABA", unidades: 312, capacitado: true, pop: true },
  { id: "a2", nombre: "Local aliado Rosario Centro", ciudad: "Rosario", unidades: 268, capacitado: true, pop: true },
  { id: "a3", nombre: "Local aliado Nueva Córdoba", ciudad: "Córdoba", unidades: 241, capacitado: true, pop: false },
  { id: "a4", nombre: "Local aliado La Plata", ciudad: "La Plata", unidades: 196, capacitado: false, pop: true },
  { id: "a5", nombre: "Local aliado Mendoza", ciudad: "Mendoza", unidades: 154, capacitado: true, pop: false },
  { id: "a6", nombre: "Local aliado Mar del Plata", ciudad: "Mar del Plata", unidades: 121, capacitado: false, pop: false },
  { id: "a7", nombre: "Local aliado Zona Norte", ciudad: "San Isidro", unidades: 97, capacitado: false, pop: true },
];

export const PEDIDOS_MAYORISTAS: { id: string; local: string; fecha: string; unidades: number; total: number; estado: "Preparando" | "Despachado" | "Entregado" }[] = [
  { id: "PM-3321", local: "Local aliado Rosario Centro", fecha: "2026-11-27", unidades: 64, total: 812000, estado: "Preparando" },
  { id: "PM-3318", local: "Local aliado Mendoza", fecha: "2026-11-25", unidades: 36, total: 455000, estado: "Despachado" },
  { id: "PM-3309", local: "Local aliado Palermo", fecha: "2026-11-21", unidades: 140, total: 1690000, estado: "Entregado" },
];

/* =========================================================================
   Modelo de crecimiento (comparador 3D, fotos del ensayo y métricas)
   Simulación ilustrativa: las curvas reales salen de los ensayos.
   ========================================================================= */

export type Variante = "holistic" | "generica";
export const SEMANA_FLORA = 8;
export const SEMANAS_ENSAYO = 16;
export const CM_POR_UNIDAD = 52;

export const PLANTA: Record<Variante, { nodos: number; ritmo: number; internodo: number; hoja: number; cogollo: number; estira: number; amarillea: number; ramas: number; gMax: number; hojaColor: string; cogolloColor: string }> = {
  holistic: { nodos: 13, ritmo: 1.75, internodo: 0.115, hoja: 1, cogollo: 1, estira: 1.45, amarillea: 0.3, ramas: 1, gMax: 68, hojaColor: "#3fae68", cogolloColor: "#cfe9c4" },
  generica: { nodos: 12, ritmo: 1.55, internodo: 0.105, hoja: 0.85, cogollo: 0.7, estira: 1.32, amarillea: 0.8, ramas: 0.8, gMax: 52, hojaColor: "#7f9f5c", cogolloColor: "#a9bd8a" },
};

export interface NodoPlanta {
  y: number;
  edad: number;
  hoja: number;
  cogollo: number;
  amarillo: number;
  rama: number;
}

export interface EstadoPlanta {
  nodos: NodoPlanta[];
  tallo: number;
  cola: number;
  altura: number;
  flor: number;
}

const suave = (x: number) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

/** Estado de la planta en una semana (puede ser fraccionaria para animar). */
export function estadoPlanta(v: Variante, semana: number): EstadoPlanta {
  const p = PLANTA[v];
  const flor = suave((semana - SEMANA_FLORA) / (SEMANAS_ENSAYO - SEMANA_FLORA));
  const estira = 1 + (p.estira - 1) * suave((semana - SEMANA_FLORA + 0.5) / 3);
  const madura = suave((semana - 12) / 4);
  const nodos: NodoPlanta[] = [];
  let y = 0;
  for (let i = 0; i < p.nodos; i++) {
    const nace = 0.35 + i / p.ritmo;
    const edad = semana - nace;
    if (edad <= 0) break;
    const rel = (i + 1) / p.nodos;
    y += p.internodo * suave(edad / 1.4) * (i >= 3 ? estira : 1) * (0.7 + 0.3 * Math.min(1, i / 4));
    nodos.push({
      y,
      edad,
      hoja: p.hoja * suave(edad / 2) * (0.5 + 0.5 * Math.sin(Math.PI * (0.15 + rel * 0.7))),
      cogollo: i >= 2 ? p.cogollo * flor * (0.25 + 0.75 * rel ** 1.5) : 0,
      amarillo: clamp(p.amarillea * madura * (1.1 - rel), 0, 1),
      rama: i >= 1 && i <= 7 ? p.ramas * suave(edad / 2.5) * (1 - rel * 0.6) : 0,
    });
  }
  const cola = nodos.length ? p.cogollo * flor * 0.28 + 0.03 : 0;
  return { nodos, tallo: y, cola, altura: y + cola, flor };
}

export const alturaCm = (v: Variante, semana: number) => Math.round(estadoPlanta(v, semana).altura * CM_POR_UNIDAD);
export const rendimientoG = (v: Variante, semana: number) =>
  Math.round(PLANTA[v].gMax * suave((semana - SEMANA_FLORA) / (SEMANAS_ENSAYO - SEMANA_FLORA)) ** 1.3);

/* =========================================================================
   Ensayo lado a lado (carpa A con Holistic, carpa B con marca genérica)
   ========================================================================= */

export const ENSAYO = {
  id: "E-2611",
  genetica: "gorilla" as GeneticaId,
  carpas: "Carpas gemelas de 1,2 x 1,2 m",
  plantas: 4,
  inicio: sumarDias(HOY, -111),
  dias: SEMANAS_ENSAYO * 7,
};

export interface DiaEnsayo {
  dia: number;
  fecha: string;
  altA: number;
  altB: number;
  t: number;
  h: number;
  phA: number;
  phB: number;
  ecA: number;
  ecB: number;
  riego: number;
}

function armarEnsayo(): DiaEnsayo[] {
  const r = seeded(2611);
  const out: DiaEnsayo[] = [];
  for (let d = 1; d <= ENSAYO.dias; d++) {
    const w = d / 7;
    const flora = w >= SEMANA_FLORA;
    const final = w > SEMANAS_ENSAYO - 1;
    const ecBase = final ? 0.4 : flora ? 1.6 + (w - SEMANA_FLORA) * 0.06 : 0.6 + w * 0.12;
    out.push({
      dia: d,
      fecha: sumarDias(ENSAYO.inicio, d - 1),
      altA: +(estadoPlanta("holistic", w).altura * CM_POR_UNIDAD * (1 + (r() - 0.5) * 0.03)).toFixed(1),
      altB: +(estadoPlanta("generica", w).altura * CM_POR_UNIDAD * (1 + (r() - 0.5) * 0.03)).toFixed(1),
      t: +(24.6 + Math.sin(d / 5) * 0.7 + (r() - 0.5) * 0.3).toFixed(1),
      h: Math.round((flora ? 52 : 66 - w) + (r() - 0.5) * 3),
      phA: +(6.0 + (r() - 0.5) * 0.12).toFixed(2),
      phB: +(6.1 + (r() - 0.5) * 0.3).toFixed(2),
      ecA: +(ecBase + (r() - 0.5) * 0.08).toFixed(2),
      ecB: +(ecBase + 0.15 + (r() - 0.5) * 0.2).toFixed(2),
      riego: +(0.4 + Math.min(w, 10) * 0.22).toFixed(1),
    });
  }
  return out;
}

export const DIAS_ENSAYO: DiaEnsayo[] = armarEnsayo();

/* =========================================================================
   Remarketing por etapa
   ========================================================================= */

export const REMARKETING: { socio: number; prodId: string; tam: number; compra: string; compro?: boolean }[] = [
  { socio: 1057, prodId: "pro-vegetativo", tam: 100, compra: "2026-10-24", compro: true },
  { socio: 1078, prodId: "race-2", tam: 250, compra: "2026-10-27" },
  { socio: 1084, prodId: "pro-vegetativo", tam: 25, compra: "2026-10-31" },
  { socio: 1144, prodId: "elite-a", tam: 500, compra: "2026-10-31" },
  { socio: 1150, prodId: "pro-vegetativo", tam: 100, compra: "2026-11-05" },
  { socio: 1156, prodId: "race-1", tam: 500, compra: "2026-11-12" },
];

export const SIGUIENTE_ETAPA: Record<string, string[]> = {
  "pro-vegetativo": ["pro-preflora", "pro-flora"],
  "race-1": ["race-2", "race-3a"],
  "race-2": ["race-3a", "race-3b"],
  "elite-a": ["elite-b", "day0"],
};

/* =========================================================================
   Infraestructura: control de calidad, SENASA, fórmulas, convenios
   ========================================================================= */

export interface LoteFert {
  id: string;
  prodId: string;
  fecha: string;
  unidades: number;
  npk: [number, number, number];
  npkSpec: [number, number, number];
  ph: number;
  ce: number;
  solubilidad: number;
}

export const LOTES_FERT: LoteFert[] = [
  { id: "HF-2611-07", prodId: "pro-flora", fecha: "2026-11-24", unidades: 1800, npk: [4.1, 11.8, 28.3], npkSpec: [4, 12, 28], ph: 5.9, ce: 1.42, solubilidad: 99.6 },
  { id: "HF-2611-06", prodId: "race-3a", fecha: "2026-11-21", unidades: 2400, npk: [6.9, 4.2, 9.1], npkSpec: [7, 4, 9], ph: 6.1, ce: 1.18, solubilidad: 100 },
  { id: "HF-2611-05", prodId: "elite-a", fecha: "2026-11-18", unidades: 3000, npk: [5.2, 0.1, 3.8], npkSpec: [5, 0, 4], ph: 5.8, ce: 1.05, solubilidad: 100 },
  { id: "HF-2611-04", prodId: "pro-vegetativo", fecha: "2026-11-14", unidades: 1600, npk: [16.7, 8.9, 18.2], npkSpec: [18, 9, 18], ph: 6.0, ce: 1.31, solubilidad: 97.8 },
  { id: "HF-2611-03", prodId: "race-4", fecha: "2026-11-10", unidades: 2200, npk: [0.1, 8.1, 12.2], npkSpec: [0, 8, 12], ph: 6.2, ce: 0.98, solubilidad: 100 },
];

export const REGISTROS_SENASA: { producto: string; numero: string; vence: string }[] = [
  { producto: "Línea Pro (4 productos)", numero: "Inscripción de ejemplo 0001", vence: sumarDias(HOY, 24) },
  { producto: "Línea Race (5 productos)", numero: "Inscripción de ejemplo 0002", vence: sumarDias(HOY, 145) },
  { producto: "Línea Elite A y B", numero: "Inscripción de ejemplo 0003", vence: sumarDias(HOY, 61) },
  { producto: "Bio Estimulante", numero: "Inscripción de ejemplo 0004", vence: sumarDias(HOY, 310) },
  { producto: "Cloner y Day 0", numero: "Inscripción de ejemplo 0005", vence: sumarDias(HOY, -3) },
];

export const FORMULAS: { producto: string; version: string; fecha: string; motivo: string; resultado: string; activa?: boolean }[] = [
  { producto: "Race 3A", version: "v3.2", fecha: "2026-10-02", motivo: "Más fósforo en semanas 3 a 5 de flora", resultado: "Ensayo E-2609: +6% de rendimiento", activa: true },
  { producto: "Race 3A", version: "v3.1", fecha: "2026-05-14", motivo: "Mejor solubilidad en agua dura", resultado: "Sin precipitado a 400 ppm", },
  { producto: "Race 3A", version: "v3.0", fecha: "2025-11-20", motivo: "Fórmula base de la línea", resultado: "Línea de referencia" },
];

export const CONVENIOS: { id: string; facultad: string; ensayo: string; estado: "En curso" | "Publicado" | "Propuesto"; avance: number }[] = [
  { id: "U1", facultad: "Facultad de Agronomía, universidad pública (convenio de ejemplo)", ensayo: "Línea Pro contra testigo sin fertilizar en 3 genéticas", estado: "En curso", avance: 62 },
  { id: "U2", facultad: "Facultad de Ciencias Agrarias, universidad del interior (ejemplo)", ensayo: "Solubilidad y estabilidad de Race en agua dura", estado: "Publicado", avance: 100 },
];
