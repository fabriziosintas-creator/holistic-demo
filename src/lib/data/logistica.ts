// Datos de ejemplo del módulo de logística de fertilizantes Holistic.
// Locales aliados, pedidos, lotes y depósitos son ficticios. Precios, costos de
// envío y plazos son de ejemplo. Todo determinista (semillas fijas).

import { PROD, SOCIOS_INICIALES } from "@/lib/data";
import { HOY, seeded, sumarDias } from "@/lib/format";

/* =========================================================================
   Productos que manejan los locales aliados
   ========================================================================= */

export interface Sku {
  id: string;
  prodId: string;
  tam: number;
}

export const SKUS: Sku[] = [
  { id: "pv100", prodId: "pro-vegetativo", tam: 100 },
  { id: "pf100", prodId: "pro-flora", tam: 100 },
  { id: "ea1", prodId: "elite-a", tam: 1000 },
  { id: "eb1", prodId: "elite-b", tam: 1000 },
  { id: "r3a", prodId: "race-3a", tam: 500 },
  { id: "r3b", prodId: "race-3b", tam: 500 },
  { id: "bio", prodId: "bio", tam: 250 },
  { id: "d0", prodId: "day0", tam: 250 },
];

export const SKU = Object.fromEntries(SKUS.map((s) => [s.id, s])) as Record<string, Sku>;

export const tamTexto = (prodId: string, tam: number) => {
  const u = PROD[prodId].unidad;
  return u === "ml" && tam >= 1000 ? `${tam / 1000} L` : `${tam} ${u}`;
};

export const skuNombre = (id: string) => {
  const s = SKU[id];
  return `${PROD[s.prodId].nombre} ${tamTexto(s.prodId, s.tam)}`;
};

export const precioLista = (id: string) => {
  const s = SKU[id];
  return PROD[s.prodId].presentaciones.find((p) => p.tam === s.tam)?.precio ?? 0;
};

/** Precio mayorista de ejemplo: 35% menos que la lista. */
export const precioMayorista = (id: string) => Math.round((precioLista(id) * 0.65) / 10) * 10;

/** Los pedidos a locales se arman en bultos de 6 unidades. */
export const BULTO = 6;

/* =========================================================================
   Locales aliados (ficticios) y su venta semanal
   ========================================================================= */

export type Region = "CABA" | "GBA Norte" | "GBA Oeste" | "GBA Sur" | "Córdoba" | "Rosario" | "Mendoza" | "Patagonia";
export const AMBA: Region[] = ["CABA", "GBA Norte", "GBA Oeste", "GBA Sur"];
export const esAmba = (r: Region) => AMBA.includes(r);

export interface StockSku {
  sku: string;
  /** Unidades vendidas por semana, últimas 8 semanas (la última es la actual). */
  ventas: number[];
  stock: number;
}

export interface Aliado {
  id: string;
  nombre: string;
  barrio: string;
  region: Region;
  /** Posición aproximada en km respecto del Obelisco (x este, y norte). Solo AMBA. */
  x: number;
  y: number;
  puntoRetiro: boolean;
  horario: string;
  /** Días que tarda en llegar la reposición. */
  demora: number;
  /** Paquetes de clientes esperando retiro en el local. */
  paquetes: number;
  skus: StockSku[];
  /** Pedido del mes pasado (para "lo mismo que el mes pasado"). */
  ultimoPedido: { fecha: string; items: { sku: string; u: number }[] };
}

const BASE_ALIADOS: Omit<Aliado, "skus" | "ultimoPedido">[] = [
  { id: "palermo", nombre: "Aliado Palermo", barrio: "Palermo", region: "CABA", x: -3, y: 4.5, puntoRetiro: true, horario: "Lun a sáb 10 a 20 h", demora: 1, paquetes: 6 },
  { id: "caballito", nombre: "Aliado Caballito", barrio: "Caballito", region: "CABA", x: -4.5, y: 0, puntoRetiro: true, horario: "Lun a sáb 10 a 19 h", demora: 1, paquetes: 4 },
  { id: "belgrano", nombre: "Aliado Belgrano", barrio: "Belgrano", region: "CABA", x: -5, y: 8.5, puntoRetiro: true, horario: "Lun a vie 11 a 20 h", demora: 1, paquetes: 3 },
  { id: "sanisidro", nombre: "Aliado San Isidro", barrio: "San Isidro", region: "GBA Norte", x: -10, y: 19, puntoRetiro: true, horario: "Mar a sáb 10 a 19 h", demora: 1, paquetes: 2 },
  { id: "moron", nombre: "Aliado Morón", barrio: "Morón", region: "GBA Oeste", x: -19, y: -3, puntoRetiro: true, horario: "Lun a sáb 9 a 18 h", demora: 1, paquetes: 1 },
  { id: "quilmes", nombre: "Aliado Quilmes", barrio: "Quilmes", region: "GBA Sur", x: 8, y: -15, puntoRetiro: true, horario: "Lun a sáb 10 a 19 h", demora: 1, paquetes: 2 },
  { id: "cordoba", nombre: "Aliado Córdoba Centro", barrio: "Nueva Córdoba", region: "Córdoba", x: 0, y: 0, puntoRetiro: true, horario: "Lun a sáb 10 a 20 h", demora: 2, paquetes: 3 },
  { id: "rosario", nombre: "Aliado Rosario", barrio: "Pichincha", region: "Rosario", x: 0, y: 0, puntoRetiro: true, horario: "Lun a sáb 10 a 19 h", demora: 2, paquetes: 1 },
  { id: "mendoza", nombre: "Aliado Mendoza", barrio: "Ciudad", region: "Mendoza", x: 0, y: 0, puntoRetiro: false, horario: "Lun a vie 10 a 18 h", demora: 3, paquetes: 0 },
];

/** Tamaño relativo de cada local (multiplica la venta). */
const ESCALA: Record<string, number> = { palermo: 1.6, caballito: 1.1, belgrano: 1.2, sanisidro: 0.9, moron: 0.7, quilmes: 0.8, cordoba: 1.3, rosario: 1.0, mendoza: 0.8 };
/** Venta base por semana de cada SKU en un local tipo. */
const VENTA_BASE: Record<string, number> = { pv100: 7, pf100: 9, ea1: 4, eb1: 4, r3a: 5, r3b: 5, bio: 3, d0: 3 };
/** Semanas de stock con las que arranca cada local (algunos casos armados para la demo). */
const COBERTURA_FORZADA: Record<string, number> = { "palermo:pf100": 0.35, "palermo:r3a": 0.8, "caballito:ea1": 0.5, "caballito:eb1": 0.55, "cordoba:pv100": 0.6, "quilmes:d0": 0.4, "rosario:pf100": 1.2 };

function armarAliados(): Aliado[] {
  const r = seeded(4401);
  return BASE_ALIADOS.map((a) => {
    const skus: StockSku[] = SKUS.map((s) => {
      const base = VENTA_BASE[s.id] * ESCALA[a.id];
      // La primavera empuja la venta: tendencia en subida las últimas 8 semanas
      const ventas = Array.from({ length: 8 }, (_, k) => Math.max(1, Math.round(base * (0.78 + k * 0.045) + (r() - 0.5) * base * 0.35)));
      const prom = ventas.slice(-4).reduce((x, y) => x + y, 0) / 4;
      const semanas = COBERTURA_FORZADA[`${a.id}:${s.id}`] ?? 1.6 + r() * 2.4;
      return { sku: s.id, ventas, stock: Math.max(1, Math.round(prom * semanas)) };
    });
    const items = SKUS.filter((s) => s.id !== "d0" || a.id === "palermo").map((s) => ({
      sku: s.id,
      u: Math.max(1, Math.round((VENTA_BASE[s.id] * ESCALA[a.id] * 3.5) / BULTO)) * BULTO,
    }));
    return { ...a, skus, ultimoPedido: { fecha: "2026-10-28", items } };
  });
}

export const ALIADOS: Aliado[] = armarAliados();

/** Días de cobertura de un SKU según el promedio de las últimas 4 semanas. */
export function cobertura(s: StockSku): number {
  const diaria = s.ventas.slice(-4).reduce((x, y) => x + y, 0) / 4 / 7;
  return diaria > 0 ? s.stock / diaria : 999;
}

/** Pedido sugerido: cubrir 4 semanas más la demora de entrega, en bultos de 6. */
export function sugerido(s: StockSku, demora: number, objetivoDias = 28): number {
  const diaria = s.ventas.slice(-4).reduce((x, y) => x + y, 0) / 4 / 7;
  const falta = diaria * (objetivoDias + demora) - s.stock;
  if (cobertura(s) >= 21 || falta <= 0) return 0;
  return Math.ceil(falta / BULTO) * BULTO;
}

/* =========================================================================
   Pedidos de hoy (web, MercadoLibre, WhatsApp)
   ========================================================================= */

export type EstadoPedido = "Pendiente" | "Preparando" | "Despachado" | "En camino" | "Entregado" | "Demorado";
export type Correo = "Andreani" | "OCA" | "Correo Argentino" | "Mensajería propia" | "Retiro en local";

export interface Pedido {
  id: string;
  hora: string;
  canal: "Web" | "MercadoLibre" | "WhatsApp" | "Mayorista";
  cliente: string;
  destino: string;
  region: Region;
  items: { sku: string; u: number }[];
  estado: EstadoPedido;
  correo: Correo;
  costoEnvio: number;
}

const nombreSocio = (n: number) => SOCIOS_INICIALES.find((s) => s.n === n)?.nombre ?? `Cliente #${n}`;

export const PEDIDOS_HOY: Pedido[] = [
  { id: "W-58231", hora: "08:47", canal: "Web", cliente: nombreSocio(1090), destino: "Recoleta", region: "CABA", items: [{ sku: "pf100", u: 2 }, { sku: "bio", u: 1 }], estado: "Entregado", correo: "Mensajería propia", costoEnvio: 3900 },
  { id: "W-58232", hora: "09:15", canal: "MercadoLibre", cliente: "Cliente ML #7731", destino: "Córdoba", region: "Córdoba", items: [{ sku: "ea1", u: 1 }, { sku: "eb1", u: 1 }], estado: "Despachado", correo: "Andreani", costoEnvio: 4300 },
  { id: "W-58233", hora: "09:40", canal: "Web", cliente: nombreSocio(1117), destino: "Belgrano", region: "CABA", items: [{ sku: "r3a", u: 1 }, { sku: "r3b", u: 1 }], estado: "En camino", correo: "Mensajería propia", costoEnvio: 3900 },
  { id: "W-58234", hora: "10:05", canal: "WhatsApp", cliente: nombreSocio(1138), destino: "Villa Urquiza", region: "CABA", items: [{ sku: "pv100", u: 1 }, { sku: "pf100", u: 1 }], estado: "En camino", correo: "Mensajería propia", costoEnvio: 3900 },
  { id: "W-58235", hora: "10:32", canal: "Web", cliente: "Cliente web #4812", destino: "Neuquén", region: "Patagonia", items: [{ sku: "ea1", u: 2 }, { sku: "eb1", u: 2 }, { sku: "d0", u: 1 }], estado: "Demorado", correo: "OCA", costoEnvio: 9800 },
  { id: "W-58236", hora: "11:10", canal: "Web", cliente: nombreSocio(1110), destino: "Caballito", region: "CABA", items: [{ sku: "pf100", u: 3 }], estado: "Preparando", correo: "Mensajería propia", costoEnvio: 3900 },
  { id: "W-58237", hora: "11:28", canal: "MercadoLibre", cliente: "Cliente ML #7790", destino: "Rosario", region: "Rosario", items: [{ sku: "r3a", u: 2 }, { sku: "r3b", u: 2 }], estado: "Preparando", correo: "Andreani", costoEnvio: 3900 },
  { id: "W-58238", hora: "12:02", canal: "Web", cliente: nombreSocio(1090), destino: "Avellaneda", region: "GBA Sur", items: [{ sku: "bio", u: 2 }], estado: "Preparando", correo: "Mensajería propia", costoEnvio: 5200 },
  { id: "W-58239", hora: "12:41", canal: "WhatsApp", cliente: nombreSocio(1144), destino: "Vicente López", region: "GBA Norte", items: [{ sku: "pv100", u: 2 }, { sku: "bio", u: 1 }], estado: "Pendiente", correo: "Mensajería propia", costoEnvio: 5200 },
  { id: "W-58240", hora: "12:55", canal: "Web", cliente: nombreSocio(1023), destino: "San Telmo", region: "CABA", items: [{ sku: "pf100", u: 2 }, { sku: "d0", u: 1 }], estado: "Pendiente", correo: "Mensajería propia", costoEnvio: 3900 },
  { id: "W-58241", hora: "13:20", canal: "Web", cliente: "Cliente web #4840", destino: "Flores", region: "CABA", items: [{ sku: "ea1", u: 1 }, { sku: "eb1", u: 1 }], estado: "Pendiente", correo: "Mensajería propia", costoEnvio: 3900 },
  { id: "W-58242", hora: "14:08", canal: "MercadoLibre", cliente: "Cliente ML #7812", destino: "Mendoza", region: "Mendoza", items: [{ sku: "pf100", u: 4 }], estado: "Pendiente", correo: "Correo Argentino", costoEnvio: 4900 },
  { id: "W-58243", hora: "15:36", canal: "Web", cliente: "Cliente web #4851", destino: "Morón", region: "GBA Oeste", items: [{ sku: "r3a", u: 1 }], estado: "Pendiente", correo: "Retiro en local", costoEnvio: 0 },
];

export const totalPedido = (p: { items: { sku: string; u: number }[] }) => p.items.reduce((a, it) => a + precioLista(it.sku) * it.u, 0);

export const RECLAMOS: { id: string; pedido: string; motivo: string; estado: "Abierto" | "Resuelto"; detalle: string }[] = [
  { id: "RC-112", pedido: "W-58235", motivo: "Demora del correo", estado: "Abierto", detalle: "OCA a Neuquén lleva 2 días de atraso. Se le avisó al cliente por WhatsApp con la nueva fecha." },
  { id: "RC-111", pedido: "W-58190", motivo: "Envase golpeado", estado: "Abierto", detalle: "Elite B 1 L llegó abollado, sin pérdida. Reposición en camino, sin costo." },
  { id: "RC-109", pedido: "W-58122", motivo: "No estaba en el domicilio", estado: "Resuelto", detalle: "Se reprogramó para el día siguiente en la franja que eligió el cliente." },
];

/** Costo promedio de envío por zona (de ejemplo), sin y con mini depósitos regionales. */
export const COSTO_ZONA: { zona: string; costo: number; antes?: number }[] = [
  { zona: "CABA", costo: 3900 },
  { zona: "GBA", costo: 5200 },
  { zona: "Córdoba", costo: 4300, antes: 7900 },
  { zona: "Rosario", costo: 3900, antes: 6900 },
  { zona: "Mendoza", costo: 4900, antes: 9400 },
  { zona: "Patagonia", costo: 9800 },
  { zona: "NOA y NEA", costo: 8900 },
];

/* =========================================================================
   Cotizador multi-correo (montos de ejemplo)
   ========================================================================= */

export interface DestinoCotizacion {
  id: string;
  nombre: string;
  /** Distancia relativa desde el depósito que despacha (1 = CABA). */
  factor: number;
  amba: boolean;
  /** Si hay mini depósito regional, el envío sale de ahí. */
  deposito?: string;
}

export const DESTINOS: DestinoCotizacion[] = [
  { id: "caba", nombre: "CABA", factor: 1, amba: true },
  { id: "gba", nombre: "Gran Buenos Aires", factor: 1.3, amba: true },
  { id: "laplata", nombre: "La Plata", factor: 1.5, amba: false },
  { id: "cordoba", nombre: "Córdoba capital", factor: 1.4, amba: false, deposito: "Córdoba" },
  { id: "rosario", nombre: "Rosario", factor: 1.3, amba: false, deposito: "Rosario" },
  { id: "mendoza", nombre: "Mendoza capital", factor: 1.6, amba: false, deposito: "Mendoza" },
  { id: "neuquen", nombre: "Neuquén", factor: 2.6, amba: false },
  { id: "salta", nombre: "Salta", factor: 2.8, amba: false },
  { id: "ushuaia", nombre: "Ushuaia", factor: 4.2, amba: false },
];

export interface Cotizacion {
  correo: Correo;
  precio: number;
  /** Horas hábiles estimadas. */
  horas: number;
  plazo: string;
}

export function cotizar(destino: DestinoCotizacion, kg: number): Cotizacion[] {
  const f = destino.deposito ? 1 : destino.factor;
  const redondear = (n: number) => Math.round(n / 100) * 100;
  const out: Cotizacion[] = [
    { correo: "Andreani", precio: redondear((3600 + kg * 420) * f), horas: destino.amba ? 24 : destino.deposito ? 24 : Math.round(30 * destino.factor), plazo: "" },
    { correo: "OCA", precio: redondear((3300 + kg * 390) * f * 1.04), horas: destino.amba ? 48 : destino.deposito ? 48 : Math.round(36 * destino.factor), plazo: "" },
    { correo: "Correo Argentino", precio: redondear((2900 + kg * 360) * f * 1.02), horas: destino.amba ? 48 : destino.deposito ? 48 : Math.round(44 * destino.factor), plazo: "" },
  ];
  if (destino.amba) out.push({ correo: "Mensajería propia", precio: redondear((destino.id === "caba" ? 3200 : 4300) + kg * 150), horas: 6, plazo: "" });
  for (const c of out) c.plazo = c.horas <= 8 ? "En el día" : c.horas <= 24 ? "24 h" : `${Math.ceil(c.horas / 24)} días hábiles`;
  return out;
}

/* =========================================================================
   Ruteo de entregas propias en AMBA
   ========================================================================= */

export const DEPOSITO_CENTRAL = { nombre: "Depósito central", barrio: "Parque Patricios", x: -1, y: -4 };

export interface Parada {
  id: string;
  pedido: string;
  barrio: string;
  cliente: string;
  x: number;
  y: number;
  /** Franja horaria pedida por el cliente. */
  franja: "10 a 13 h" | "14 a 18 h";
}

/** En el orden en que entraron los pedidos. */
export const PARADAS: Parada[] = [
  { id: "p1", pedido: "W-58233", barrio: "Belgrano", cliente: nombreSocio(1117), x: -5, y: 8.5, franja: "14 a 18 h" },
  { id: "p2", pedido: "W-58236", barrio: "Caballito", cliente: nombreSocio(1110), x: -4.5, y: 0, franja: "10 a 13 h" },
  { id: "p3", pedido: "W-58238", barrio: "Avellaneda", cliente: nombreSocio(1090), x: 2.5, y: -5, franja: "14 a 18 h" },
  { id: "p4", pedido: "W-58234", barrio: "Villa Urquiza", cliente: nombreSocio(1138), x: -8, y: 7.5, franja: "10 a 13 h" },
  { id: "p5", pedido: "W-58240", barrio: "San Telmo", cliente: nombreSocio(1023), x: 0.5, y: -1.5, franja: "10 a 13 h" },
  { id: "p6", pedido: "W-58239", barrio: "Vicente López", cliente: nombreSocio(1144), x: -7, y: 13, franja: "14 a 18 h" },
  { id: "p7", pedido: "W-58241", barrio: "Flores", cliente: "Cliente web #4840", x: -7.5, y: -1.5, franja: "14 a 18 h" },
  { id: "p8", pedido: "W-58199", barrio: "Recoleta", cliente: nombreSocio(1057), x: -1.5, y: 2, franja: "10 a 13 h" },
  { id: "p9", pedido: "W-58201", barrio: "Palermo", cliente: nombreSocio(1078), x: -3, y: 4.5, franja: "10 a 13 h" },
];

/** Factor para pasar de distancia en línea recta a kilómetros de calle. */
const FACTOR_CALLE = 1.35;

export const distancia = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) * FACTOR_CALLE;

export function kmRecorrido(orden: Parada[]): number {
  let km = 0;
  let prev: { x: number; y: number } = DEPOSITO_CENTRAL;
  for (const p of orden) {
    km += distancia(prev, p);
    prev = p;
  }
  return km + distancia(prev, DEPOSITO_CENTRAL);
}

/** Ordena por franja horaria y, dentro de cada franja, por la parada más cercana. */
export function ordenarRuta(paradas: Parada[]): Parada[] {
  const out: Parada[] = [];
  let actual: { x: number; y: number } = DEPOSITO_CENTRAL;
  for (const franja of ["10 a 13 h", "14 a 18 h"] as const) {
    const pend = paradas.filter((p) => p.franja === franja);
    while (pend.length) {
      pend.sort((a, b) => distancia(actual, a) - distancia(actual, b));
      const sig = pend.shift()!;
      out.push(sig);
      actual = sig;
    }
  }
  return out;
}

/* =========================================================================
   Mini depósitos regionales
   ========================================================================= */

export interface Deposito {
  id: string;
  ciudad: string;
  /** Unidades en stock. */
  stock: number;
  /** Días de cobertura con la venta actual de su región. */
  cobertura: number;
  /** Plazo de entrega a su región sin y con el depósito. */
  plazoAntes: string;
  plazoAhora: string;
  costoAntes: number;
  costoAhora: number;
  aliados: number;
}

export const DEPOSITOS: Deposito[] = [
  { id: "central", ciudad: "Buenos Aires (central)", stock: 6420, cobertura: 38, plazoAntes: "24 h", plazoAhora: "En el día en AMBA", costoAntes: 3900, costoAhora: 3900, aliados: 6 },
  { id: "cordoba", ciudad: "Córdoba", stock: 1180, cobertura: 26, plazoAntes: "72 h", plazoAhora: "24 h", costoAntes: 7900, costoAhora: 4300, aliados: 1 },
  { id: "rosario", ciudad: "Rosario", stock: 960, cobertura: 29, plazoAntes: "48 h", plazoAhora: "24 h", costoAntes: 6900, costoAhora: 3900, aliados: 1 },
  { id: "mendoza", ciudad: "Mendoza", stock: 710, cobertura: 33, plazoAntes: "96 h", plazoAhora: "24 a 48 h", costoAntes: 9400, costoAhora: 4900, aliados: 1 },
];

/* =========================================================================
   Lotes de fertilizante en depósito (FIFO)
   ========================================================================= */

export interface LoteFert {
  id: string;
  sku: string;
  unidades: number;
  elaborado: string;
  vence: string;
  deposito: string;
}

export const LOTES_FERT: LoteFert[] = [
  { id: "E-2501-A", sku: "ea1", unidades: 38, elaborado: "2025-01-14", vence: "2027-01-14", deposito: "Central" },
  { id: "R-2502-3B", sku: "r3b", unidades: 52, elaborado: "2025-02-20", vence: "2027-02-20", deposito: "Central" },
  { id: "B-2503", sku: "bio", unidades: 24, elaborado: "2025-03-28", vence: "2027-03-28", deposito: "Córdoba" },
  { id: "P-2509-FL", sku: "pf100", unidades: 120, elaborado: "2025-09-03", vence: "2027-09-03", deposito: "Central" },
  { id: "E-2511-B", sku: "eb1", unidades: 64, elaborado: "2025-11-18", vence: "2027-11-18", deposito: "Rosario" },
  { id: "R-2604-3A", sku: "r3a", unidades: 140, elaborado: "2026-04-09", vence: "2028-04-09", deposito: "Central" },
  { id: "P-2607-VG", sku: "pv100", unidades: 210, elaborado: "2026-07-22", vence: "2028-07-22", deposito: "Central" },
  { id: "D-2609", sku: "d0", unidades: 90, elaborado: "2026-09-15", vence: "2028-09-15", deposito: "Mendoza" },
];

/* =========================================================================
   Previsión de demanda por temporada (unidades por mes, de ejemplo)
   ========================================================================= */

export const MESES_CORTOS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

/** Venta real de la temporada 2026 por línea (unidades). Diciembre es estimado. */
export const DEMANDA_MENSUAL: Record<"Pro" | "Elite" | "Race", number[]> = {
  Pro: [620, 540, 480, 430, 390, 370, 450, 690, 1120, 1480, 1390, 880],
  Elite: [310, 280, 250, 230, 210, 200, 240, 350, 520, 690, 640, 420],
  Race: [380, 340, 300, 270, 250, 240, 290, 430, 680, 910, 860, 540],
};

/* =========================================================================
   Suscripción: cajas programadas según el ciclo de cada cliente
   ========================================================================= */

export interface CajaProgramada {
  socio: number;
  nombre: string;
  linea: "Línea Pro" | "Línea Race" | "Línea Elite";
  etapa: "Vegetativo" | "Preflora" | "Floración" | "Final";
  semana: number;
  fecha: string;
}

function armarCajas(): CajaProgramada[] {
  const r = seeded(8812);
  const lineas = ["Línea Pro", "Línea Race", "Línea Elite"] as const;
  const etapas = ["Vegetativo", "Preflora", "Floración", "Final"] as const;
  const caseros = SOCIOS_INICIALES.filter((s) => s.cultivaEnCasa).slice(0, 7);
  return caseros
    .map((s, i) => ({
      socio: s.n,
      nombre: s.nombre,
      linea: lineas[Math.floor(r() * lineas.length)],
      etapa: etapas[Math.floor(r() * etapas.length)],
      semana: 3 + Math.floor(r() * 9),
      fecha: sumarDias(HOY, i === 0 ? 0 : 1 + Math.floor(r() * 12)),
    }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

export const CAJAS_PROGRAMADAS: CajaProgramada[] = armarCajas();

/* =========================================================================
   Logística inversa de envases
   ========================================================================= */

export const ENVASES: { id: string; nombre: string; puntos: number }[] = [
  { id: "l1", nombre: "Botella de 1 L", puntos: 40 },
  { id: "ml500", nombre: "Botella de 500 ml", puntos: 25 },
  { id: "ml250", nombre: "Botella de 250 ml", puntos: 15 },
  { id: "pote", nombre: "Pote de Línea Pro", puntos: 10 },
];

export const ENVASES_MES = { recuperados: 412, recargados: 251, reciclados: 161 };
