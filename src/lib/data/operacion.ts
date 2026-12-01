// Datos extra de ejemplo para Operación: dispensa, finanzas, asistente, vitrina y TV.
// Todo determinista. Montos y gramos son de ejemplo.

import {
  CATEGORIAS_GASTO, CUOTA_MENSUAL, FINANZAS_MESES, GEN, GENETICAS_DISPONIBLES, LOTES_INICIALES,
  totalGastos, type GeneticaId, type MesFinanzas,
} from "../data";
import { seeded } from "../format";

/* =========================================================================
   Dispensa
   ========================================================================= */

/** Orden de socios que "aparecen" al tocar Escanear carnet en la demo. Diego A. primero: cupo agotado. */
export const DEMO_ESCANEO = [1062, 1090, 1084, 1110, 1041, 1138];

export interface Reserva {
  id: string;
  franja: string;
  socio: number;
  gen: GeneticaId;
  gramos: number;
  nota?: string;
}

/** Reservas hechas desde la app para hoy (alimentan el pre-armado y los turnos). */
export const RESERVAS_HOY: Reserva[] = [
  { id: "RV1", franja: "17:00", socio: 1090, gen: "northern", gramos: 10 },
  { id: "RV2", franja: "17:00", socio: 1110, gen: "bluedream", gramos: 5 },
  { id: "RV3", franja: "17:30", socio: 1117, gen: "amnesia", gramos: 5 },
  { id: "RV4", franja: "18:00", socio: 1138, gen: "gorilla", gramos: 10 },
  { id: "RV5", franja: "18:00", socio: 1062, gen: "gorilla", gramos: 5 },
  { id: "RV6", franja: "18:30", socio: 1078, gen: "amnesia", gramos: 5 },
  { id: "RV7", franja: "19:00", socio: 1150, gen: "bluedream", gramos: 5 },
  { id: "RV8", franja: "19:30", socio: 1123, gen: "northern", gramos: 5, nota: "Retira su cuidador, Pablo M. (hijo)" },
  { id: "RV9", franja: "19:30", socio: 1084, gen: "gorilla", gramos: 10 },
];

export interface Turno {
  hora: string;
  cupo: number;
  ocupados: number;
}

/** Franjas de 30 minutos con cupo máximo de 4 socios. */
export const TURNOS_HOY: Turno[] = (() => {
  const r = seeded(5128);
  const horas = ["14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00", "19:30"];
  return horas.map((hora) => {
    const reservas = RESERVAS_HOY.filter((x) => x.franja === hora).length;
    const base = hora < "17:00" ? 1 + Math.floor(r() * 3) : reservas;
    return { hora, cupo: 4, ocupados: Math.min(4, Math.max(base, reservas + (hora === "18:00" ? 2 : 0))) };
  });
})();

/** Umbral de stock mínimo por genética (g). Por debajo, avisa a cultivo. */
export const UMBRAL_STOCK: Record<GeneticaId, number> = {
  gorilla: 300, amnesia: 250, northern: 250, bluedream: 200, critical: 220, purple: 0,
};

/** Cuándo entra la próxima tanda de cada genética. */
export const PROXIMA_COSECHA: Record<GeneticaId, { fecha: string; detalle: string; gramos: number }> = {
  gorilla: { fecha: "2026-12-10", detalle: "Lote L-2611-GG2 sale de curado", gramos: 800 },
  critical: { fecha: "2026-12-19", detalle: "Sala 1, floración semana 6 de 9", gramos: 700 },
  northern: { fecha: "2027-01-08", detalle: "Próxima tanda de Sala 1", gramos: 660 },
  amnesia: { fecha: "2027-01-15", detalle: "Y L-2611-AH2 (262 g) si pasa el análisis", gramos: 840 },
  bluedream: { fecha: "2027-01-22", detalle: "Tanda que hoy está en Sala 2", gramos: 372 },
  purple: { fecha: "2027-02-15", detalle: "Primera tanda, ganó la votación de socios", gramos: 580 },
};

/** Inventario cíclico: cada día se cuenta un estante distinto. */
export const INVENTARIO_CICLICO = {
  hoy: { ubicacion: "Estante B · fila 2", lote: "L-2610-CR", frascos: 34 },
  proximos: [
    { fecha: "2026-11-29", ubicacion: "Estante A · fila 1", lote: "L-2609-NL" },
    { fecha: "2026-12-01", ubicacion: "Estante C · fila 1", lote: "L-2610-GG" },
    { fecha: "2026-12-02", ubicacion: "Estante A · fila 3", lote: "L-2610-AH" },
    { fecha: "2026-12-03", ubicacion: "Estante B · fila 1", lote: "L-2611-BD" },
  ],
  historial: [
    { fecha: "2026-11-27", lote: "L-2611-BD", diferencia: 0, nota: "Sin diferencias" },
    { fecha: "2026-11-26", lote: "L-2610-AH", diferencia: -1, nota: "1 g de merma por humedad, dentro de lo normal" },
    { fecha: "2026-11-25", lote: "L-2610-GG", diferencia: 0, nota: "Sin diferencias" },
  ],
};

/** Sensores de humedad dentro de los frascos del lote en curado (objetivo 58 a 62%). */
export const CURADO = {
  lote: "L-2611-GG2",
  objetivo: [58, 62] as [number, number],
  frascos: [
    { id: "Frasco 1", h: 62 },
    { id: "Frasco 2", h: 61 },
    { id: "Frasco 3", h: 64 },
    { id: "Frasco 4", h: 60 },
    { id: "Frasco 5", h: 62 },
    { id: "Frasco 6", h: 59 },
  ],
  /** Humedad promedio de los frascos en los últimos 10 días (va bajando hacia el objetivo). */
  tendencia: [71, 69, 68, 66, 65, 64, 63, 63, 62, 61.5],
};

export const MOTIVOS_ANULACION = ["Gramos mal cargados", "Genética equivocada", "Socio equivocado", "El socio no retiró"];

/* =========================================================================
   Finanzas
   ========================================================================= */

/** Plantas cosechadas por genética en el último ciclo (lotes con cosecha desde el 1/9). */
export const PLANTAS_CICLO: Record<GeneticaId, number> = (() => {
  const out = Object.fromEntries(GENETICAS_DISPONIBLES.map((g) => [g.id, 0])) as Record<GeneticaId, number>;
  for (const l of LOTES_INICIALES) if (l.cosecha >= "2026-09-01" && l.gen in out) out[l.gen] += l.plantas;
  return out;
})();

export interface CostoGenetica {
  gen: GeneticaId;
  plantas: number;
  gramos: number;
  energia: number;
  insumos: number;
  sueldos: number;
  alquiler: number;
  otros: number;
  total: number;
  porGramo: number;
}

/**
 * Costo real por gramo de cada genética en un mes.
 * Criterio: luz, sueldos y alquiler se reparten por plantas × semanas de flora
 * (lo que ocupa sala, luz y horas de trabajo); sustratos y fertilizantes por
 * plantas × semanas de ciclo completo; laboratorio y mantenimiento en partes
 * iguales. Los gramos del mes se reparten según plantas × rendimiento promedio.
 */
export function costoPorGramo(mes: MesFinanzas): { filas: CostoGenetica[]; promedio: number; total: number } {
  const gens = GENETICAS_DISPONIBLES.filter((g) => PLANTAS_CICLO[g.id] > 0);
  const wFlora = gens.map((g) => PLANTAS_CICLO[g.id] * g.semanasFlora);
  const wCiclo = gens.map((g) => PLANTAS_CICLO[g.id] * (g.semanasFlora + g.semanasVege));
  const wGramos = gens.map((g) => PLANTAS_CICLO[g.id] * g.gPorPlanta);
  const suma = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const [sF, sC, sG] = [suma(wFlora), suma(wCiclo), suma(wGramos)];
  const gs = mes.gastos;
  const otros = (gs["Análisis de laboratorio"] ?? 0) + (gs.Mantenimiento ?? 0);
  const filas = gens.map((g, i) => {
    const energia = (gs["Energía eléctrica"] * wFlora[i]) / sF;
    const sueldos = (gs["Sueldos y honorarios"] * wFlora[i]) / sF;
    const alquiler = (gs.Alquiler * wFlora[i]) / sF;
    const insumos = (gs["Sustratos y fertilizantes Holistic"] * wCiclo[i]) / sC;
    const ot = otros / gens.length;
    const gramos = (mes.gramos * wGramos[i]) / sG;
    const total = energia + sueldos + alquiler + insumos + ot;
    return { gen: g.id, plantas: PLANTAS_CICLO[g.id], gramos, energia, insumos, sueldos, alquiler, otros: ot, total, porGramo: total / gramos };
  });
  return { filas, promedio: totalGastos(mes) / mes.gramos, total: totalGastos(mes) };
}

export const MES_ACTUAL = FINANZAS_MESES[FINANZAS_MESES.length - 1];
export const MES_ANTERIOR = FINANZAS_MESES[FINANZAS_MESES.length - 2];

/** Socios que pagan la cuota en noviembre (cuotas cobradas / cuota mensual). */
export const SOCIOS_QUE_PAGAN = Math.round(MES_ACTUAL.cuotas / CUOTA_MENSUAL);

export const COLOR_CATEGORIA: Record<string, string> = {
  "Energía eléctrica": "#f2c25e",
  "Sustratos y fertilizantes Holistic": "#5fd38d",
  "Sueldos y honorarios": "#5ec8e8",
  Alquiler: "#a98bf0",
  "Análisis de laboratorio": "#f28ab8",
  Mantenimiento: "#9a9f9b",
};

export const CATEGORIAS = CATEGORIAS_GASTO;

export interface Gasto {
  id: string;
  fecha: string;
  proveedor: string;
  concepto: string;
  categoria: string;
  monto: number;
  origen: "Foto" | "Débito" | "Manual";
}

/** Últimos gastos cargados en noviembre. */
export const GASTOS_RECIENTES: Gasto[] = [
  { id: "G6", fecha: "2026-11-26", proveedor: "Distribuidora eléctrica", concepto: "Factura de energía de noviembre", categoria: "Energía eléctrica", monto: 620000, origen: "Foto" },
  { id: "G5", fecha: "2026-11-24", proveedor: "Laboratorio de ejemplo", concepto: "Análisis de potencia, 3 lotes", categoria: "Análisis de laboratorio", monto: 180000, origen: "Foto" },
  { id: "G4", fecha: "2026-11-21", proveedor: "Holistic · fertilizantes", concepto: "Línea Race y Pro para Salas 1 y 2", categoria: "Sustratos y fertilizantes Holistic", monto: 410000, origen: "Foto" },
  { id: "G3", fecha: "2026-11-15", proveedor: "Equipo del club", concepto: "Sueldos y honorarios", categoria: "Sueldos y honorarios", monto: 1500000, origen: "Débito" },
  { id: "G2", fecha: "2026-11-10", proveedor: "Service técnico", concepto: "Mantenimiento de extractores y deshumidificador", categoria: "Mantenimiento", monto: 140000, origen: "Manual" },
  { id: "G1", fecha: "2026-11-05", proveedor: "Dueño del inmueble", concepto: "Alquiler de la sede", categoria: "Alquiler", monto: 660000, origen: "Débito" },
];

/** Lo que "lee" la IA de cada foto de ticket en la demo (rota en orden). */
export const TICKETS_DEMO: Omit<Gasto, "id" | "fecha" | "origen">[] = [
  { proveedor: "Laboratorio de ejemplo", concepto: "Análisis microbiológico del lote L-2611-AH2", categoria: "Análisis de laboratorio", monto: 60000 },
  { proveedor: "Ferretería de ejemplo", concepto: "Repuestos de riego y abrazaderas", categoria: "Mantenimiento", monto: 48500 },
  { proveedor: "Holistic · fertilizantes", concepto: "Race 3A y 3B de 500 ml", categoria: "Sustratos y fertilizantes Holistic", monto: 30800 },
  { proveedor: "Corralón de ejemplo", concepto: "Placas aislantes para la Sala 4", categoria: "Mantenimiento", monto: 132000 },
];

export interface Movimiento {
  id: string;
  fecha: string;
  origen: "Banco" | "MercadoPago" | "Registro";
  concepto: string;
  monto: number;
  /** Con qué se cruzó en el registro del club. */
  registrado?: string;
  problema?: "sin-registrar" | "sin-identificar" | "no-en-banco";
}

export const MOVIMIENTOS: Movimiento[] = [
  { id: "M1", fecha: "2026-11-03", origen: "MercadoPago", concepto: "Débitos automáticos de cuotas (71 socios)", monto: 2556000, registrado: "Cuotas de noviembre" },
  { id: "M2", fecha: "2026-11-05", origen: "Banco", concepto: "Débito alquiler de la sede", monto: -660000, registrado: "Alquiler" },
  { id: "M3", fecha: "2026-11-08", origen: "MercadoPago", concepto: "Pagos con link de cuotas (6 socios)", monto: 216000, registrado: "Cuotas de noviembre" },
  { id: "M4", fecha: "2026-11-12", origen: "MercadoPago", concepto: "Comisión por cobros", monto: -18400, problema: "sin-registrar" },
  { id: "M5", fecha: "2026-11-15", origen: "Banco", concepto: "Sueldos y honorarios", monto: -1500000, registrado: "Sueldos y honorarios" },
  { id: "M6", fecha: "2026-11-18", origen: "Banco", concepto: "Transferencia recibida sin referencia", monto: 36000, problema: "sin-identificar" },
  { id: "M7", fecha: "2026-11-21", origen: "Banco", concepto: "Pago a Holistic · fertilizantes", monto: -410000, registrado: "Sustratos y fertilizantes Holistic" },
  { id: "M8", fecha: "2026-11-24", origen: "Registro", concepto: "Análisis de laboratorio (cargado, no salió del banco)", monto: -180000, problema: "no-en-banco" },
  { id: "M9", fecha: "2026-11-26", origen: "Banco", concepto: "Pago factura de energía", monto: -620000, registrado: "Energía eléctrica" },
  { id: "M10", fecha: "2026-11-27", origen: "MercadoPago", concepto: "Aportes de socios por retiros", monto: 1960000, registrado: "Aportes de noviembre" },
];

/** Presupuesto mensual por sala y gasto acumulado al 28/11. */
export const PRESUPUESTO_SALAS = [
  { sala: "s1", nombre: "Sala 1 · Flora", presupuesto: 1600000, gastado: 1520000, nota: "La luz de flora y el deshumidificador extra por la humedad alta" },
  { sala: "s2", nombre: "Sala 2 · Vege", presupuesto: 900000, gastado: 610000 },
  { sala: "s3", nombre: "Sala 3 · Madres", presupuesto: 450000, gastado: 290000 },
  { sala: "s4", nombre: "Sala 4 · Secado", presupuesto: 380000, gastado: 305000 },
];

/** Fondo de reserva: saldo antes de junio y porcentaje de cada cuota que se separa. */
export const FONDO_RESERVA = { saldoPrevio: 1200000, porcentaje: 10, objetivoMeses: 2 };

export const PROYECTOS_APORTE = [
  { id: "deshum", nombre: "Deshumidificador nuevo para la Sala 1", meta: 1200000, recaudado: 860000, socios: 41, color: "#5ec8e8" },
  { id: "talleres", nombre: "Sala de talleres y biblioteca", meta: 2500000, recaudado: 640000, socios: 18, color: "#a98bf0" },
];

/* =========================================================================
   Vitrina y TV
   ========================================================================= */

export const TALLERES = [
  { fecha: "2026-12-05", hora: "16 h", titulo: "Taller de esquejes", quien: "Mariela S.", cupos: 6 },
  { fecha: "2026-12-12", hora: "16 h", titulo: "Cómo leer el pasaporte del lote", quien: "Bruno A.", cupos: 12 },
  { fecha: "2026-12-19", hora: "17 h", titulo: "Nutrición con la Línea Race", quien: "Gastón R.", cupos: 9 },
];

export const AVISOS = [
  { titulo: "Retirá sin filas", texto: "Reservá tu turno desde la app y tu pedido te espera armado." },
  { titulo: "Purple Punch entra en febrero", texto: "Ganó la votación de socios. Gracias por participar." },
  { titulo: "¿Tu REPROCANN vence este mes?", texto: "Pasá por la dispensa: te acompañamos con la renovación paso a paso." },
  { titulo: "Horario de dispensa", texto: "Martes a sábado de 14 a 20 h. Traé tu carnet en el celular." },
];

/** Estado de stock para la vitrina (sin cantidades exactas). */
export function estadoVitrina(gen: GeneticaId, gramos: number): { texto: string; tono: "ok" | "warn" | "crit" } {
  if (gramos <= 0) return { texto: "Agotada por ahora", tono: "crit" };
  if (gramos < UMBRAL_STOCK[gen]) return { texto: "Quedan pocos frascos", tono: "warn" };
  return { texto: "Disponible hoy", tono: "ok" };
}

/** Terpenos dominantes de una genética (los 3 más altos). */
export function terpenosTop(gen: GeneticaId, n = 3): { t: string; v: number }[] {
  return Object.entries(GEN[gen].terpenos)
    .map(([t, v]) => ({ t, v }))
    .sort((a, b) => b.v - a.v)
    .slice(0, n);
}
