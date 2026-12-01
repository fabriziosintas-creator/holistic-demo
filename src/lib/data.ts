// Datos de ejemplo compartidos por todos los módulos.
// Nada de esto es información real del club. Todo es determinista (semillas
// fijas) para que el servidor y el navegador generen exactamente lo mismo.

import { HOY, seeded, sumarDias } from "./format";

/* =========================================================================
   Genéticas
   ========================================================================= */

export type GeneticaId = "gorilla" | "amnesia" | "northern" | "bluedream" | "critical" | "purple";
export type Objetivo = "Dormir mejor" | "Dolor crónico" | "Ansiedad" | "Creatividad" | "Ánimo" | "Apetito";
export type Terpeno = "mirceno" | "limoneno" | "cariofileno" | "pineno" | "linalool" | "terpinoleno";

export const OBJETIVOS: Objetivo[] = ["Dormir mejor", "Dolor crónico", "Ansiedad", "Creatividad", "Ánimo", "Apetito"];
export const TERPENOS: Terpeno[] = ["mirceno", "limoneno", "cariofileno", "pineno", "linalool", "terpinoleno"];

export interface Genetica {
  id: GeneticaId;
  nombre: string;
  /** Color categórico (hex) para gráficos, etiquetas y 3D. */
  color: string;
  tipo: "Híbrida" | "Sativa" | "Índica";
  thc: number;
  cbd: number;
  terp: string;
  familia: "Terrosa" | "Cítrica" | "Dulce" | "Frutal" | "Skunk";
  semanasVege: number;
  semanasFlora: number;
  /** Rendimiento promedio en seco por planta (g). */
  gPorPlanta: number;
  efectos: string[];
  objetivos: Objetivo[];
  /** Perfil de terpenos en % del peso seco. */
  terpenos: Record<Terpeno, number>;
  disponible: boolean;
  proxima?: string;
}

export const GENETICAS: Genetica[] = [
  { id: "gorilla", nombre: "Gorilla Glue", color: "#5fd38d", tipo: "Híbrida", thc: 24, cbd: 0.1, terp: "Pino, terroso", familia: "Terrosa", semanasVege: 4, semanasFlora: 9, gPorPlanta: 65, efectos: ["Relajación profunda", "Alivio corporal"], objetivos: ["Dolor crónico", "Dormir mejor"], terpenos: { mirceno: 0.48, limoneno: 0.22, cariofileno: 0.62, pineno: 0.18, linalool: 0.08, terpinoleno: 0.03 }, disponible: true },
  { id: "amnesia", nombre: "Amnesia Haze", color: "#5ec8e8", tipo: "Sativa", thc: 21, cbd: 0.1, terp: "Cítrico, especiado", familia: "Cítrica", semanasVege: 5, semanasFlora: 11, gPorPlanta: 60, efectos: ["Energía", "Foco creativo"], objetivos: ["Creatividad", "Ánimo"], terpenos: { mirceno: 0.2, limoneno: 0.41, cariofileno: 0.18, pineno: 0.14, linalool: 0.05, terpinoleno: 0.55 }, disponible: true },
  { id: "northern", nombre: "Northern Lights", color: "#a98bf0", tipo: "Índica", thc: 18, cbd: 0.2, terp: "Dulce, terroso", familia: "Dulce", semanasVege: 4, semanasFlora: 8, gPorPlanta: 55, efectos: ["Sueño", "Calma"], objetivos: ["Dormir mejor", "Ansiedad"], terpenos: { mirceno: 0.71, limoneno: 0.09, cariofileno: 0.25, pineno: 0.12, linalool: 0.21, terpinoleno: 0.02 }, disponible: true },
  { id: "bluedream", nombre: "Blue Dream", color: "#f28ab8", tipo: "Híbrida", thc: 20, cbd: 0.2, terp: "Frutos rojos", familia: "Frutal", semanasVege: 4, semanasFlora: 10, gPorPlanta: 62, efectos: ["Calma alegre", "Ánimo"], objetivos: ["Ansiedad", "Ánimo"], terpenos: { mirceno: 0.45, limoneno: 0.17, cariofileno: 0.2, pineno: 0.38, linalool: 0.1, terpinoleno: 0.06 }, disponible: true },
  { id: "critical", nombre: "Critical", color: "#f2c25e", tipo: "Índica", thc: 19, cbd: 0.3, terp: "Skunk, dulce", familia: "Skunk", semanasVege: 4, semanasFlora: 8, gPorPlanta: 70, efectos: ["Apetito", "Relajación"], objetivos: ["Apetito", "Dolor crónico"], terpenos: { mirceno: 0.58, limoneno: 0.12, cariofileno: 0.33, pineno: 0.16, linalool: 0.07, terpinoleno: 0.02 }, disponible: true },
  { id: "purple", nombre: "Purple Punch", color: "#f0a35e", tipo: "Índica", thc: 20, cbd: 0.1, terp: "Uva, dulce", familia: "Dulce", semanasVege: 4, semanasFlora: 9, gPorPlanta: 58, efectos: ["Calma", "Sueño"], objetivos: ["Dormir mejor", "Ansiedad"], terpenos: { mirceno: 0.52, limoneno: 0.2, cariofileno: 0.3, pineno: 0.1, linalool: 0.15, terpinoleno: 0.02 }, disponible: false, proxima: "Ganó la votación de socios. Entra en febrero." },
];

export const GEN = Object.fromEntries(GENETICAS.map((g) => [g.id, g])) as Record<GeneticaId, Genetica>;
export const GENETICAS_DISPONIBLES = GENETICAS.filter((g) => g.disponible);

/* =========================================================================
   Socios
   ========================================================================= */

export type EstadoCuota = "Al día" | "Debe 1 mes" | "Debe 2 meses";
export type Nivel = "Semilla" | "Planta" | "Cosecha";

export interface Socio {
  n: number;
  nombre: string;
  edad: number;
  dni: string;
  telefono: string;
  alta: string;
  /** Vencimiento de la autorización REPROCANN. */
  vence: string;
  /** Cupo mensual autorizado (g). */
  cupo: number;
  /** Gramos retirados en el mes en curso. */
  usado: number;
  cuota: EstadoCuota;
  fav: GeneticaId[];
  objetivo: Objetivo;
  puntos: number;
  nivel: Nivel;
  ultimoRetiro: string;
  cultivaEnCasa: boolean;
  /** MM-DD */
  cumple: string;
  documentacionCompleta: boolean;
  consentimientoDatos: boolean;
  padrino?: number;
  cuidador?: string;
  /** true para los 16 socios con historia armada a mano (los que conviene mostrar). */
  destacado: boolean;
}

export const CUOTA_MENSUAL = 36000;

const DESTACADOS: Omit<Socio, "edad" | "dni" | "telefono" | "alta" | "puntos" | "nivel" | "ultimoRetiro" | "cultivaEnCasa" | "cumple" | "documentacionCompleta" | "consentimientoDatos" | "destacado">[] = [
  { n: 1023, nombre: "Lucía F.", vence: "2027-03-14", cupo: 40, usado: 22, cuota: "Al día", fav: ["northern", "critical"], objetivo: "Dormir mejor" },
  { n: 1041, nombre: "Martín R.", vence: "2026-12-09", cupo: 40, usado: 35, cuota: "Al día", fav: ["amnesia", "bluedream"], objetivo: "Creatividad" },
  { n: 1057, nombre: "Sofía G.", vence: "2027-06-30", cupo: 30, usado: 8, cuota: "Debe 1 mes", fav: ["bluedream"], objetivo: "Ansiedad" },
  { n: 1062, nombre: "Diego A.", vence: "2026-12-02", cupo: 40, usado: 40, cuota: "Al día", fav: ["gorilla", "critical"], objetivo: "Dolor crónico" },
  { n: 1078, nombre: "Valentina P.", vence: "2027-01-21", cupo: 20, usado: 5, cuota: "Al día", fav: ["amnesia"], objetivo: "Ánimo" },
  { n: 1084, nombre: "Federico L.", vence: "2027-09-11", cupo: 40, usado: 18, cuota: "Debe 2 meses", fav: ["gorilla"], objetivo: "Dolor crónico" },
  { n: 1090, nombre: "Camila S.", vence: "2027-04-05", cupo: 30, usado: 12, cuota: "Al día", fav: ["northern", "bluedream"], objetivo: "Dormir mejor" },
  { n: 1102, nombre: "Joaquín M.", vence: "2026-12-18", cupo: 40, usado: 27, cuota: "Al día", fav: ["critical", "gorilla"], objetivo: "Apetito" },
  { n: 1110, nombre: "Agustina B.", vence: "2027-05-19", cupo: 30, usado: 14, cuota: "Al día", fav: ["bluedream", "northern"], objetivo: "Ansiedad" },
  { n: 1117, nombre: "Nicolás V.", vence: "2027-02-08", cupo: 40, usado: 31, cuota: "Al día", fav: ["amnesia", "gorilla"], objetivo: "Creatividad" },
  { n: 1123, nombre: "Rosa M.", vence: "2027-08-01", cupo: 20, usado: 10, cuota: "Al día", fav: ["northern"], objetivo: "Dormir mejor", cuidador: "Pablo M. (hijo)" },
  { n: 1131, nombre: "Tomás H.", vence: "2027-01-12", cupo: 30, usado: 0, cuota: "Debe 1 mes", fav: ["critical"], objetivo: "Apetito" },
  { n: 1138, nombre: "Julieta C.", vence: "2027-10-30", cupo: 40, usado: 20, cuota: "Al día", fav: ["gorilla", "northern"], objetivo: "Dolor crónico" },
  { n: 1144, nombre: "Ezequiel D.", vence: "2026-12-27", cupo: 30, usado: 9, cuota: "Al día", fav: ["amnesia"], objetivo: "Ánimo" },
  { n: 1150, nombre: "Micaela R.", vence: "2027-07-07", cupo: 20, usado: 6, cuota: "Al día", fav: ["bluedream"], objetivo: "Ansiedad", padrino: 1023 },
  { n: 1156, nombre: "Hernán G.", vence: "2027-03-30", cupo: 40, usado: 0, cuota: "Al día", fav: ["northern", "critical"], objetivo: "Dormir mejor" },
];

const NOMBRES = ["Ana", "Bruno", "Carla", "Dario", "Elena", "Facundo", "Gabriela", "Hugo", "Inés", "Javier", "Karina", "Leandro", "Mora", "Nahuel", "Olivia", "Pedro", "Quimey", "Ramiro", "Silvina", "Tadeo", "Uma", "Vicente", "Wanda", "Ximena", "Yamil", "Zoe", "Lautaro", "Brenda", "Matías", "Paula", "Gonzalo", "Lorena", "Emiliano", "Celeste", "Franco", "Daniela", "Santiago", "Florencia", "Maximiliano", "Antonella"];
const INICIALES = "ABCDEFGHIJLMNOPRSTV";

function armarSocios(): Socio[] {
  const r = seeded(20261128);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const lista: Socio[] = [];

  const completar = (base: (typeof DESTACADOS)[number], destacado: boolean): Socio => {
    const anios = 2023 + Math.floor(r() * 4);
    const alta = `${anios}-${String(1 + Math.floor(r() * 12)).padStart(2, "0")}-${String(1 + Math.floor(r() * 28)).padStart(2, "0")}`;
    const altaOk = alta > "2026-11-01" ? "2026-03-15" : alta;
    const antiguedad = 2026 - +altaOk.slice(0, 4);
    const puntos = Math.round(40 + r() * 900);
    return {
      ...base,
      edad: 24 + Math.floor(r() * 46),
      dni: "•• ••• " + String(100 + Math.floor(r() * 899)),
      telefono: "11 •••• " + String(1000 + Math.floor(r() * 8999)),
      alta: altaOk,
      puntos,
      nivel: antiguedad >= 2 && puntos > 500 ? "Cosecha" : antiguedad >= 1 ? "Planta" : "Semilla",
      ultimoRetiro: base.usado > 0 ? sumarDias(HOY, -Math.floor(r() * 10)) : sumarDias(HOY, -(38 + Math.floor(r() * 20))),
      cultivaEnCasa: r() < 0.35,
      cumple: `${String(1 + Math.floor(r() * 12)).padStart(2, "0")}-${String(1 + Math.floor(r() * 28)).padStart(2, "0")}`,
      documentacionCompleta: r() > 0.08,
      consentimientoDatos: r() > 0.1,
      destacado,
    };
  };

  for (const d of DESTACADOS) lista.push(completar(d, true));
  // Ajustes de historia para la demo
  const rosa = lista.find((s) => s.n === 1123)!;
  rosa.edad = 72;
  const lucia = lista.find((s) => s.n === 1023)!;
  lucia.nivel = "Cosecha";
  lucia.alta = "2023-04-12";
  lucia.puntos = 1240;
  lucia.cumple = "11-28";
  const diego = lista.find((s) => s.n === 1062)!;
  diego.documentacionCompleta = true;
  const tomas = lista.find((s) => s.n === 1131)!;
  tomas.ultimoRetiro = sumarDias(HOY, -47);
  const hernan = lista.find((s) => s.n === 1156)!;
  hernan.ultimoRetiro = sumarDias(HOY, -52);

  let n = 1160;
  const disp: GeneticaId[] = ["gorilla", "amnesia", "northern", "bluedream", "critical"];
  for (let i = 0; i < 68; i++) {
    n += 1 + Math.floor(r() * 5);
    const cupo = pick([20, 30, 30, 40, 40] as const);
    const objetivo = pick(OBJETIVOS);
    const afines = GENETICAS_DISPONIBLES.filter((g) => g.objetivos.includes(objetivo)).map((g) => g.id);
    const f1 = afines.length ? pick(afines) : pick(disp);
    const f2 = r() < 0.5 ? pick(disp) : f1;
    const venceDias = 8 + Math.floor(r() * 360);
    const cuotaR = r();
    lista.push(
      completar(
        {
          n,
          nombre: `${pick(NOMBRES)} ${INICIALES[Math.floor(r() * INICIALES.length)]}.`,
          vence: sumarDias(HOY, venceDias),
          cupo,
          usado: Math.round(r() * cupo * 0.95),
          cuota: cuotaR < 0.94 ? "Al día" : cuotaR < 0.985 ? "Debe 1 mes" : "Debe 2 meses",
          fav: f1 === f2 ? [f1] : [f1, f2],
          objetivo,
        },
        false,
      ),
    );
  }
  return lista;
}

export const SOCIOS_INICIALES: Socio[] = armarSocios();

/* =========================================================================
   Equipo (nombres de ejemplo)
   ========================================================================= */

export type Rol = "presidencia" | "cultivo" | "dispensa" | "tesoreria";

export const ROLES: { id: Rol; nombre: string; descripcion: string }[] = [
  { id: "presidencia", nombre: "Presidencia", descripcion: "Ve todo el club" },
  { id: "cultivo", nombre: "Cultivo", descripcion: "Salas, cosechas, calidad y trazabilidad" },
  { id: "dispensa", nombre: "Dispensa", descripcion: "Socios, retiros y comunicación" },
  { id: "tesoreria", nombre: "Tesorería", descripcion: "Finanzas, cuotas y cumplimiento" },
];

export interface Persona {
  id: string;
  nombre: string;
  rol: Rol;
  puesto: string;
  telefono: string;
}

export const EQUIPO: Persona[] = [
  { id: "gonzalo", nombre: "Gonzalo P.", rol: "presidencia", puesto: "Presidente de la comisión", telefono: "11 •••• 2210" },
  { id: "gaston", nombre: "Gastón R.", rol: "cultivo", puesto: "Cultivador responsable", telefono: "11 •••• 7781" },
  { id: "mariela", nombre: "Mariela S.", rol: "cultivo", puesto: "Cultivadora", telefono: "11 •••• 3390" },
  { id: "ivan", nombre: "Iván T.", rol: "dispensa", puesto: "Dispensa y atención", telefono: "11 •••• 5126" },
  { id: "carla", nombre: "Carla D.", rol: "tesoreria", puesto: "Tesorera", telefono: "11 •••• 8843" },
  { id: "bruno", nombre: "Bruno A.", rol: "cultivo", puesto: "Ingeniero agrónomo", telefono: "11 •••• 6674" },
];

/* =========================================================================
   Salas
   ========================================================================= */

export type Dispositivo = "luces" | "extractor" | "deshum" | "humidificador" | "riego" | "co2";

export const DISPOSITIVOS: { id: Dispositivo; nombre: string; watts: number }[] = [
  { id: "luces", nombre: "Luces", watts: 2400 },
  { id: "extractor", nombre: "Extractor", watts: 180 },
  { id: "deshum", nombre: "Deshumidificador", watts: 650 },
  { id: "humidificador", nombre: "Humidificador", watts: 120 },
  { id: "riego", nombre: "Riego", watts: 90 },
  { id: "co2", nombre: "Inyección de CO2", watts: 20 },
];

export interface Planta {
  id: string;
  gen: GeneticaId;
  /** Posición en el plano de la sala (columna, fila). */
  x: number;
  y: number;
  estado: "ok" | "warn";
  nota?: string;
}

export interface Sala {
  id: string;
  nombre: string;
  etapa: "Floración" | "Vegetativo" | "Madres" | "Secado";
  detalleEtapa: string;
  semana: number;
  semanasTotal: number;
  plan: "Línea Pro" | "Línea Elite" | "Línea Race";
  responsable: string;
  t: number;
  h: number;
  co2: number;
  ph: number;
  ec: number;
  sustrato: number;
  obj: { t: [number, number]; h: [number, number]; vpd: [number, number] };
  dev: Record<Dispositivo, boolean>;
  cols: number;
  filas: number;
  plantas: Planta[];
}

function plantasGrid(prefijo: string, cols: number, filas: number, gens: GeneticaId[], warn: (i: number) => boolean): Planta[] {
  const out: Planta[] = [];
  for (let i = 0; i < cols * filas; i++) {
    const x = i % cols;
    const y = Math.floor(i / cols);
    out.push({
      id: `${prefijo}-P${String(i + 1).padStart(2, "0")}`,
      gen: gens[Math.floor((x / cols) * gens.length)],
      x,
      y,
      estado: warn(i) ? "warn" : "ok",
      nota: warn(i) ? "Puntas de hojas quemadas, revisar EC" : undefined,
    });
  }
  return out;
}

export const SALAS_INICIALES: Sala[] = [
  {
    id: "s1", nombre: "Sala 1 · Flora", etapa: "Floración", detalleEtapa: "Floración, semana 6 de 9", semana: 6, semanasTotal: 9, plan: "Línea Race", responsable: "gaston",
    t: 26.4, h: 61, co2: 880, ph: 6.1, ec: 1.9, sustrato: 48,
    obj: { t: [22, 27], h: [45, 55], vpd: [1.2, 1.5] },
    dev: { luces: true, extractor: true, deshum: true, humidificador: false, riego: false, co2: true },
    cols: 6, filas: 4, plantas: plantasGrid("S1", 6, 4, ["gorilla", "critical"], (i) => i % 7 === 3),
  },
  {
    id: "s2", nombre: "Sala 2 · Vege", etapa: "Vegetativo", detalleEtapa: "Vegetativo, semana 3", semana: 3, semanasTotal: 5, plan: "Línea Pro", responsable: "mariela",
    t: 24.8, h: 64, co2: 720, ph: 5.9, ec: 1.3, sustrato: 55,
    obj: { t: [22, 28], h: [55, 70], vpd: [0.8, 1.1] },
    dev: { luces: true, extractor: true, deshum: false, humidificador: false, riego: true, co2: false },
    cols: 8, filas: 4, plantas: plantasGrid("S2", 8, 4, ["amnesia", "bluedream"], () => false),
  },
  {
    id: "s3", nombre: "Sala 3 · Madres", etapa: "Madres", detalleEtapa: "Madres y esquejes", semana: 0, semanasTotal: 0, plan: "Línea Pro", responsable: "mariela",
    t: 23.9, h: 72, co2: 650, ph: 6.0, ec: 1.1, sustrato: 60,
    obj: { t: [21, 27], h: [65, 80], vpd: [0.5, 0.9] },
    dev: { luces: true, extractor: false, deshum: false, humidificador: true, riego: false, co2: false },
    cols: 4, filas: 4, plantas: plantasGrid("S3", 4, 4, ["gorilla", "amnesia", "northern", "bluedream", "critical"], () => false),
  },
  {
    id: "s4", nombre: "Sala 4 · Secado", etapa: "Secado", detalleEtapa: "Secado y curado, lote L-2611-GG2", semana: 1, semanasTotal: 3, plan: "Línea Race", responsable: "gaston",
    t: 19.2, h: 59, co2: 520, ph: 0, ec: 0, sustrato: 0,
    obj: { t: [17, 21], h: [55, 62], vpd: [0.8, 1.0] },
    dev: { luces: false, extractor: true, deshum: true, humidificador: false, riego: false, co2: false },
    cols: 0, filas: 0, plantas: [],
  },
];

export const enRango = (v: number, r: [number, number]) => v >= r[0] && v <= r[1];

/** Déficit de presión de vapor (kPa) con temperatura de hoja ≈ ambiente. */
export function vpd(t: number, h: number): number {
  const svp = 0.6108 * Math.exp((17.27 * t) / (t + 237.3));
  return svp * (1 - h / 100);
}

/* =========================================================================
   Lotes (trazabilidad)
   ========================================================================= */

export type EstadoLote = "Disponible" | "En curado" | "Cuarentena" | "Agotado";

export interface EventoLote {
  fecha: string;
  paso: string;
  detalle: string;
  responsable: string;
}

export interface Lote {
  id: string;
  gen: GeneticaId;
  sala: string;
  plantas: number;
  siembra: string;
  cosecha: string;
  envasado?: string;
  pesoHumedo: number;
  pesoSeco: number;
  pesoEnvasado: number;
  /** Gramos que quedan para dispensar. */
  stock: number;
  estado: EstadoLote;
  motivoEstado?: string;
  plan: "Línea Pro" | "Línea Elite" | "Línea Race";
  analisis?: { thc: number; cbd: number; cbg: number; cbn: number; terpenos: Record<Terpeno, number>; laboratorio: string; fecha: string };
  precinto: string;
  eventos: EventoLote[];
}

function eventosLote(l: { siembra: string; cosecha: string; envasado?: string; sala: string; plan: string }, extra: EventoLote[] = []): EventoLote[] {
  const ev: EventoLote[] = [
    { fecha: l.siembra, paso: "Esquejes", detalle: "Esquejes de la madre seleccionada, Sala 3", responsable: "Mariela S." },
    { fecha: sumarDias(l.siembra, 14), paso: "Trasplante", detalle: `Pasaje a maceta de 11 L. Plan de nutrición: ${l.plan}`, responsable: "Mariela S." },
    { fecha: sumarDias(l.siembra, 35), paso: "Cambio a floración", detalle: `Pasa a ${l.sala}, fotoperíodo 12/12`, responsable: "Gastón R." },
    { fecha: l.cosecha, paso: "Cosecha", detalle: "Corte y pesaje en húmedo con balanza conectada", responsable: "Gastón R." },
    { fecha: sumarDias(l.cosecha, 12), paso: "Secado", detalle: "Secado a 18 °C y 60% de humedad durante 12 días", responsable: "Gastón R." },
  ];
  if (l.envasado) ev.push({ fecha: l.envasado, paso: "Envasado", detalle: "Frascos de 5 y 10 g con precinto numerado", responsable: "Iván T." });
  return [...ev, ...extra];
}

const terpVar = (g: GeneticaId, f: number): Record<Terpeno, number> =>
  Object.fromEntries(TERPENOS.map((t) => [t, +(GEN[g].terpenos[t] * f).toFixed(2)])) as Record<Terpeno, number>;

export const LOTES_INICIALES: Lote[] = [
  {
    id: "L-2609-NL", gen: "northern", sala: "Sala 1", plantas: 12, siembra: "2026-06-22", cosecha: "2026-09-28", envasado: "2026-10-24",
    pesoHumedo: 3150, pesoSeco: 760, pesoEnvasado: 745, stock: 610, estado: "Disponible", plan: "Línea Pro", precinto: "HC-004812",
    analisis: { thc: 18.4, cbd: 0.2, cbg: 0.6, cbn: 0.3, terpenos: terpVar("northern", 1.04), laboratorio: "Laboratorio de ejemplo", fecha: "2026-10-28" },
    eventos: [],
  },
  {
    id: "L-2610-GG", gen: "gorilla", sala: "Sala 1", plantas: 12, siembra: "2026-07-02", cosecha: "2026-10-12", envasado: "2026-11-06",
    pesoHumedo: 3480, pesoSeco: 820, pesoEnvasado: 801, stock: 420, estado: "Disponible", plan: "Línea Race", precinto: "HC-005103",
    analisis: { thc: 24.6, cbd: 0.1, cbg: 0.9, cbn: 0.2, terpenos: terpVar("gorilla", 1.08), laboratorio: "Laboratorio de ejemplo", fecha: "2026-11-09" },
    eventos: [],
  },
  {
    id: "L-2610-CR", gen: "critical", sala: "Sala 1", plantas: 10, siembra: "2026-07-10", cosecha: "2026-10-18", envasado: "2026-11-11",
    pesoHumedo: 3020, pesoSeco: 700, pesoEnvasado: 688, stock: 340, estado: "Disponible", plan: "Línea Pro", precinto: "HC-005344",
    analisis: { thc: 19.2, cbd: 0.3, cbg: 0.7, cbn: 0.2, terpenos: terpVar("critical", 0.97), laboratorio: "Laboratorio de ejemplo", fecha: "2026-11-14" },
    eventos: [],
  },
  {
    id: "L-2610-AH", gen: "amnesia", sala: "Sala 1", plantas: 8, siembra: "2026-06-30", cosecha: "2026-10-25", envasado: "2026-11-18",
    pesoHumedo: 2040, pesoSeco: 470, pesoEnvasado: 458, stock: 185, estado: "Disponible", plan: "Línea Elite", precinto: "HC-005611",
    analisis: { thc: 21.3, cbd: 0.1, cbg: 0.5, cbn: 0.1, terpenos: terpVar("amnesia", 1.02), laboratorio: "Laboratorio de ejemplo", fecha: "2026-11-20" },
    eventos: [],
  },
  {
    id: "L-2611-BD", gen: "bluedream", sala: "Sala 1", plantas: 6, siembra: "2026-07-24", cosecha: "2026-11-02", envasado: "2026-11-24",
    pesoHumedo: 1610, pesoSeco: 372, pesoEnvasado: 361, stock: 95, estado: "Disponible", plan: "Línea Race", precinto: "HC-005802",
    analisis: { thc: 20.1, cbd: 0.2, cbg: 0.6, cbn: 0.1, terpenos: terpVar("bluedream", 0.99), laboratorio: "Laboratorio de ejemplo", fecha: "2026-11-25" },
    eventos: [],
  },
  {
    id: "L-2611-AH2", gen: "amnesia", sala: "Sala 1", plantas: 6, siembra: "2026-07-20", cosecha: "2026-11-08", envasado: "2026-11-26",
    pesoHumedo: 1480, pesoSeco: 290, pesoEnvasado: 262, stock: 262, estado: "Cuarentena", motivoEstado: "Checklist de cosecha: posible botrytis en 2 cogollos. Espera análisis microbiológico.", plan: "Línea Elite", precinto: "HC-005877",
    eventos: [],
  },
  {
    id: "L-2611-GG2", gen: "gorilla", sala: "Sala 1", plantas: 12, siembra: "2026-08-12", cosecha: "2026-11-20",
    pesoHumedo: 3560, pesoSeco: 0, pesoEnvasado: 0, stock: 0, estado: "En curado", motivoEstado: "Listo para envasar el 10/12", plan: "Línea Race", precinto: "—",
    eventos: [],
  },
  {
    id: "L-2608-CR", gen: "critical", sala: "Sala 1", plantas: 10, siembra: "2026-05-28", cosecha: "2026-08-30", envasado: "2026-09-22",
    pesoHumedo: 2980, pesoSeco: 690, pesoEnvasado: 679, stock: 0, estado: "Agotado", plan: "Línea Pro", precinto: "HC-004390",
    analisis: { thc: 18.9, cbd: 0.3, cbg: 0.6, cbn: 0.3, terpenos: terpVar("critical", 1.0), laboratorio: "Laboratorio de ejemplo", fecha: "2026-09-25" },
    eventos: [],
  },
];
for (const l of LOTES_INICIALES) {
  const extra: EventoLote[] = [];
  if (l.analisis) extra.push({ fecha: l.analisis.fecha, paso: "Análisis", detalle: `${l.analisis.laboratorio}: THC ${l.analisis.thc}%, CBD ${l.analisis.cbd}%`, responsable: "Bruno A." });
  if (l.estado === "Disponible") extra.push({ fecha: l.envasado ? sumarDias(l.envasado, 2) : l.cosecha, paso: "Liberado", detalle: "Pasa todos los controles y queda disponible para dispensa", responsable: "Gonzalo P." });
  if (l.estado === "Cuarentena") extra.push({ fecha: sumarDias(l.envasado!, 1), paso: "Cuarentena", detalle: l.motivoEstado!, responsable: "Bruno A." });
  l.eventos = eventosLote({ ...l, plan: l.plan }, extra);
}

/** Gramos disponibles para dispensar por genética (solo lotes "Disponible"). */
export function stockPorGenetica(lotes: Lote[]): Record<GeneticaId, number> {
  const s = Object.fromEntries(GENETICAS.map((g) => [g.id, 0])) as Record<GeneticaId, number>;
  for (const l of lotes) if (l.estado === "Disponible") s[l.gen] += l.stock;
  return s;
}

/* =========================================================================
   Retiros (dispensas)
   ========================================================================= */

export interface Retiro {
  id: string;
  fecha: string;
  hora: string;
  socio: number;
  gen: GeneticaId;
  gramos: number;
  lote: string;
  operador: string;
  /** Anulado con motivo (nunca se borra). */
  anulado?: string;
}

const LOTE_POR_GEN: Record<GeneticaId, string> = {
  gorilla: "L-2610-GG", amnesia: "L-2610-AH", northern: "L-2609-NL", bluedream: "L-2611-BD", critical: "L-2610-CR", purple: "",
};

function armarRetiros(socios: Socio[]): Retiro[] {
  const r = seeded(777);
  const out: Retiro[] = [];
  let k = 0;
  const hora = () => `${String(11 + Math.floor(r() * 8)).padStart(2, "0")}:${String(Math.floor(r() * 60)).padStart(2, "0")}`;
  // Retiros de hoy (los mismos de la presentación)
  const hoy: [string, number, GeneticaId, number][] = [
    ["16:42", 1023, "northern", 5],
    ["15:10", 1102, "critical", 10],
    ["13:55", 1041, "amnesia", 5],
  ];
  for (const s of socios) {
    const deHoy = hoy.filter((h) => h[1] === s.n).reduce((a, h) => a + h[3], 0);
    let resto = s.usado - deHoy;
    // Mes en curso: reparte lo usado en retiros de 5 o 10 g entre el 1 y el 27 de noviembre
    while (resto > 0) {
      const g = Math.min(resto, r() < 0.5 ? 5 : 10);
      const gen = s.fav[Math.floor(r() * s.fav.length)];
      out.push({ id: `R${++k}`, fecha: `2026-11-${String(1 + Math.floor(r() * 27)).padStart(2, "0")}`, hora: hora(), socio: s.n, gen, gramos: g, lote: LOTE_POR_GEN[gen], operador: "Iván T." });
      resto -= g;
    }
    // Agosto, septiembre y octubre: historial para estadísticas
    if (s.ultimoRetiro >= "2026-10-01" || s.usado > 0) {
      for (const mes of ["08", "09", "10"]) {
        let total = Math.round(s.cupo * (0.45 + r() * 0.5));
        while (total > 0) {
          const g = Math.min(total, r() < 0.5 ? 5 : 10);
          const gen = s.fav[Math.floor(r() * s.fav.length)];
          out.push({ id: `R${++k}`, fecha: `2026-${mes}-${String(1 + Math.floor(r() * 28)).padStart(2, "0")}`, hora: hora(), socio: s.n, gen, gramos: g, lote: LOTE_POR_GEN[gen] || "L-2608-CR", operador: r() < 0.7 ? "Iván T." : "Gonzalo P." });
          total -= g;
        }
      }
    }
  }
  for (const [h, socio, gen, g] of hoy) out.push({ id: `R${++k}`, fecha: HOY, hora: h, socio, gen, gramos: g, lote: LOTE_POR_GEN[gen], operador: "Iván T." });
  return out.sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora));
}

export const RETIROS_INICIALES: Retiro[] = armarRetiros(SOCIOS_INICIALES);

/* =========================================================================
   Demanda y proyección de cosecha (próximos 90 días)
   ========================================================================= */

/** Demanda mensual de socios (g) y cosecha proyectada para los próximos 90 días (g). */
export const PROYECCION: { gen: GeneticaId; demanda: number; cosecha: number }[] = [
  { gen: "gorilla", demanda: 610, cosecha: 2100 },
  { gen: "amnesia", demanda: 540, cosecha: 1100 },
  { gen: "northern", demanda: 480, cosecha: 1700 },
  { gen: "bluedream", demanda: 390, cosecha: 700 },
  { gen: "critical", demanda: 450, cosecha: 1500 },
];

/* =========================================================================
   Productos Holistic y plan de nutrición
   Precios y dosis de EJEMPLO: reemplazar por la lista y la tabla oficial.
   ========================================================================= */

export type Linea = "Pro" | "Elite" | "Race" | "Complementos";

export interface Producto {
  id: string;
  linea: Linea;
  nombre: string;
  descripcion: string;
  unidad: "g" | "ml";
  presentaciones: { tam: number; precio: number }[];
  color: string;
}

const PRES_PRO = [{ tam: 25, precio: 6900 }, { tam: 100, precio: 19500 }, { tam: 500, precio: 72000 }, { tam: 1000, precio: 128000 }];
const PRES_ELITE = [{ tam: 250, precio: 9800 }, { tam: 500, precio: 16900 }, { tam: 1000, precio: 29500 }];
const PRES_RACE = [{ tam: 250, precio: 8900 }, { tam: 500, precio: 15400 }];

export const PRODUCTOS: Producto[] = [
  { id: "pro-enraizante", linea: "Pro", nombre: "Pro Enraizante", descripcion: "Sólido soluble para las primeras semanas", unidad: "g", presentaciones: PRES_PRO, color: "#5fd38d" },
  { id: "pro-vegetativo", linea: "Pro", nombre: "Pro Vegetativo", descripcion: "Crecimiento vegetativo", unidad: "g", presentaciones: PRES_PRO, color: "#5fd38d" },
  { id: "pro-preflora", linea: "Pro", nombre: "Pro Preflora", descripcion: "Transición a floración", unidad: "g", presentaciones: PRES_PRO, color: "#5fd38d" },
  { id: "pro-flora", linea: "Pro", nombre: "Pro Flora", descripcion: "Engorde de flores", unidad: "g", presentaciones: PRES_PRO, color: "#5fd38d" },
  { id: "elite-a", linea: "Elite", nombre: "Elite A", descripcion: "Parte A, hidroponía, coco y sustratos", unidad: "ml", presentaciones: PRES_ELITE, color: "#f2f2ee" },
  { id: "elite-b", linea: "Elite", nombre: "Elite B", descripcion: "Parte B, se usa en partes iguales con A", unidad: "ml", presentaciones: PRES_ELITE, color: "#f2f2ee" },
  { id: "race-1", linea: "Race", nombre: "Race 1", descripcion: "Enraizamiento y vegetativo", unidad: "ml", presentaciones: PRES_RACE, color: "#5fd38d" },
  { id: "race-2", linea: "Race", nombre: "Race 2", descripcion: "Vegetativo avanzado y preflora", unidad: "ml", presentaciones: PRES_RACE, color: "#5ec8e8" },
  { id: "race-3a", linea: "Race", nombre: "Race 3A", descripcion: "Floración, parte A", unidad: "ml", presentaciones: PRES_RACE, color: "#a98bf0" },
  { id: "race-3b", linea: "Race", nombre: "Race 3B", descripcion: "Floración, parte B", unidad: "ml", presentaciones: PRES_RACE, color: "#a98bf0" },
  { id: "race-4", linea: "Race", nombre: "Race 4", descripcion: "Engorde final", unidad: "ml", presentaciones: PRES_RACE, color: "#f28ab8" },
  { id: "bio", linea: "Complementos", nombre: "Bio Estimulante", descripcion: "Refuerzo de raíces y vida del sustrato", unidad: "ml", presentaciones: [{ tam: 250, precio: 11200 }, { tam: 500, precio: 19800 }], color: "#9a9f9b" },
  { id: "cloner", linea: "Complementos", nombre: "Cloner", descripcion: "Gel enraizante para esquejes", unidad: "ml", presentaciones: [{ tam: 50, precio: 7400 }, { tam: 100, precio: 12900 }], color: "#9a9f9b" },
  { id: "day0", linea: "Complementos", nombre: "Day 0", descripcion: "Finalizador de los últimos días", unidad: "ml", presentaciones: [{ tam: 250, precio: 9600 }, { tam: 500, precio: 16800 }], color: "#9a9f9b" },
];

export const PROD = Object.fromEntries(PRODUCTOS.map((p) => [p.id, p])) as Record<string, Producto>;

export type TipoCultivo = "fotoperiodica" | "automatica" | "exterior";
export type Etapa = "Enraizamiento" | "Vegetativo" | "Preflora" | "Floración" | "Final";

export const ETAPAS_POR_TIPO: Record<TipoCultivo, [Etapa, number][]> = {
  fotoperiodica: [["Enraizamiento", 2], ["Vegetativo", 4], ["Preflora", 2], ["Floración", 7], ["Final", 1]],
  automatica: [["Enraizamiento", 1], ["Vegetativo", 3], ["Preflora", 1], ["Floración", 5], ["Final", 1]],
  exterior: [["Enraizamiento", 2], ["Vegetativo", 8], ["Preflora", 3], ["Floración", 8], ["Final", 1]],
};

export interface DosisSemana {
  semana: number;
  etapa: Etapa;
  productos: { id: string; dosis: number }[];
}

/** Dosis por litro de agua según línea y etapa. Valores de ejemplo. */
function dosisEtapa(linea: Exclude<Linea, "Complementos">, etapa: Etapa, avance: number): { id: string; dosis: number }[] {
  const r1 = (a: number, b: number) => +(a + (b - a) * avance).toFixed(2);
  if (linea === "Pro") {
    switch (etapa) {
      case "Enraizamiento": return [{ id: "pro-enraizante", dosis: r1(0.25, 0.5) }];
      case "Vegetativo": return [{ id: "pro-vegetativo", dosis: r1(0.5, 1) }, { id: "bio", dosis: 1 }];
      case "Preflora": return [{ id: "pro-preflora", dosis: 0.75 }];
      case "Floración": return [{ id: "pro-flora", dosis: r1(0.75, 1) }, { id: "bio", dosis: 1 }];
      case "Final": return [{ id: "day0", dosis: 2 }];
    }
  }
  if (linea === "Elite") {
    const ab = (v: number) => [{ id: "elite-a", dosis: v }, { id: "elite-b", dosis: v }];
    switch (etapa) {
      case "Enraizamiento": return ab(0.5);
      case "Vegetativo": return ab(r1(1, 1.5));
      case "Preflora": return ab(2);
      case "Floración": return ab(r1(2, 2.5));
      case "Final": return [{ id: "day0", dosis: 2 }];
    }
  }
  switch (etapa) {
    case "Enraizamiento": return [{ id: "race-1", dosis: 1 }];
    case "Vegetativo": return [{ id: "race-1", dosis: 2 }, { id: "race-2", dosis: r1(0.5, 1) }];
    case "Preflora": return [{ id: "race-2", dosis: 2 }, { id: "race-3a", dosis: 1 }];
    case "Floración": return avance < 0.6 ? [{ id: "race-3a", dosis: 2 }, { id: "race-3b", dosis: 2 }] : [{ id: "race-3b", dosis: 1.5 }, { id: "race-4", dosis: 2 }];
    case "Final": return [{ id: "day0", dosis: 2 }];
  }
}

/** Plan de nutrición semana a semana (dosis por litro). */
export function planNutricion(linea: Exclude<Linea, "Complementos">, tipo: TipoCultivo): DosisSemana[] {
  const out: DosisSemana[] = [];
  let semana = 1;
  for (const [etapa, n] of ETAPAS_POR_TIPO[tipo]) {
    for (let i = 0; i < n; i++) {
      out.push({ semana, etapa, productos: dosisEtapa(linea, etapa, n > 1 ? i / (n - 1) : 1) });
      semana++;
    }
  }
  return out;
}

/** Cantidad total de cada producto para un plan completo (g o ml), dados los litros de riego por semana. */
export function totalPorProducto(plan: DosisSemana[], litrosSemana: number): Record<string, number> {
  const tot: Record<string, number> = {};
  for (const s of plan) for (const p of s.productos) tot[p.id] = (tot[p.id] ?? 0) + p.dosis * litrosSemana;
  return tot;
}

/** Elige la combinación de presentaciones más barata que cubre la cantidad. */
export function presentacionesPara(prodId: string, cantidad: number): { tam: number; precio: number; unidades: number }[] {
  const pres = PROD[prodId].presentaciones;
  const q = Math.max(cantidad, 1);
  type Opcion = { tam: number; precio: number; unidades: number }[];
  const costo = (o: Opcion) => o.reduce((a, p) => a + p.precio * p.unidades, 0);
  let mejor: Opcion | null = null;
  // Una sola presentación, o una grande más el resto en una más chica
  for (const g of pres) {
    const solo: Opcion = [{ ...g, unidades: Math.ceil(q / g.tam) }];
    if (!mejor || costo(solo) < costo(mejor)) mejor = solo;
    const u = Math.floor(q / g.tam);
    const resto = q - u * g.tam;
    if (u === 0 || resto === 0) continue;
    for (const c of pres) {
      if (c.tam >= g.tam) continue;
      const mix: Opcion = [{ ...g, unidades: u }, { ...c, unidades: Math.ceil(resto / c.tam) }];
      if (costo(mix) < costo(mejor)) mejor = mix;
    }
  }
  return mejor!;
}

/* =========================================================================
   Finanzas
   ========================================================================= */

export interface MesFinanzas {
  mes: string;
  cuotas: number;
  aportes: number;
  gastos: Record<string, number>;
  gramos: number;
}

export const CATEGORIAS_GASTO = ["Energía eléctrica", "Sustratos y fertilizantes Holistic", "Sueldos y honorarios", "Alquiler", "Análisis de laboratorio", "Mantenimiento"] as const;

export const FINANZAS_MESES: MesFinanzas[] = [
  { mes: "Junio", cuotas: 2520000, aportes: 1640000, gramos: 1890, gastos: { "Energía eléctrica": 540000, "Sustratos y fertilizantes Holistic": 380000, "Sueldos y honorarios": 1350000, Alquiler: 600000, "Análisis de laboratorio": 120000, Mantenimiento: 90000 } },
  { mes: "Julio", cuotas: 2590000, aportes: 1700000, gramos: 1960, gastos: { "Energía eléctrica": 575000, "Sustratos y fertilizantes Holistic": 395000, "Sueldos y honorarios": 1350000, Alquiler: 600000, "Análisis de laboratorio": 150000, Mantenimiento: 160000 } },
  { mes: "Agosto", cuotas: 2650000, aportes: 1780000, gramos: 2010, gastos: { "Energía eléctrica": 590000, "Sustratos y fertilizantes Holistic": 400000, "Sueldos y honorarios": 1420000, Alquiler: 600000, "Análisis de laboratorio": 140000, Mantenimiento: 110000 } },
  { mes: "Septiembre", cuotas: 2700000, aportes: 1850000, gramos: 2080, gastos: { "Energía eléctrica": 600000, "Sustratos y fertilizantes Holistic": 405000, "Sueldos y honorarios": 1420000, Alquiler: 660000, "Análisis de laboratorio": 160000, Mantenimiento: 120000 } },
  { mes: "Octubre", cuotas: 2740000, aportes: 1900000, gramos: 2120, gastos: { "Energía eléctrica": 610000, "Sustratos y fertilizantes Holistic": 410000, "Sueldos y honorarios": 1500000, Alquiler: 660000, "Análisis de laboratorio": 170000, Mantenimiento: 130000 } },
  { mes: "Noviembre", cuotas: 2772000, aportes: 1960000, gramos: 2150, gastos: { "Energía eléctrica": 620000, "Sustratos y fertilizantes Holistic": 410000, "Sueldos y honorarios": 1500000, Alquiler: 660000, "Análisis de laboratorio": 180000, Mantenimiento: 140000 } },
];

export const totalGastos = (m: MesFinanzas) => Object.values(m.gastos).reduce((a, b) => a + b, 0);

/* =========================================================================
   Registro inalterable (auditoría) y eventos de salas
   ========================================================================= */

export interface Auditoria {
  id: string;
  fecha: string;
  hora: string;
  usuario: string;
  accion: string;
  detalle: string;
  sensible?: boolean;
}

export const AUDITORIA_INICIAL: Auditoria[] = [
  { id: "A9", fecha: HOY, hora: "16:42", usuario: "Iván T.", accion: "Retiro", detalle: "5 g de Northern Lights a Lucía F. (#1023), lote L-2609-NL" },
  { id: "A8", fecha: HOY, hora: "16:20", usuario: "Sistema", accion: "Regla automática", detalle: "Sala 1: humedad 61%, deshumidificador encendido" },
  { id: "A7", fecha: HOY, hora: "15:10", usuario: "Iván T.", accion: "Retiro", detalle: "10 g de Critical a Joaquín M. (#1102), lote L-2610-CR" },
  { id: "A6", fecha: HOY, hora: "14:31", usuario: "Carla D.", accion: "Consulta de ficha de salud", detalle: "Ficha de Rosa M. (#1123)", sensible: true },
  { id: "A5", fecha: HOY, hora: "13:55", usuario: "Iván T.", accion: "Retiro", detalle: "5 g de Amnesia Haze a Martín R. (#1041), lote L-2610-AH" },
  { id: "A4", fecha: "2026-11-27", hora: "18:05", usuario: "Bruno A.", accion: "Cuarentena", detalle: "Lote L-2611-AH2 bloqueado: posible botrytis", sensible: true },
  { id: "A3", fecha: "2026-11-27", hora: "11:40", usuario: "Gonzalo P.", accion: "Alta de socio", detalle: "Aprobó a Micaela R. (#1150), padrino Lucía F. (#1023)" },
  { id: "A2", fecha: "2026-11-26", hora: "17:12", usuario: "Iván T.", accion: "Anulación", detalle: "Retiro R-8812 anulado. Motivo: gramos mal cargados (10 en vez de 5)", sensible: true },
  { id: "A1", fecha: "2026-11-26", hora: "09:02", usuario: "Carla D.", accion: "Gasto", detalle: "Factura de energía eléctrica $ 620.000, cargada con foto" },
];

export interface EventoSala {
  id: string;
  hora: string;
  sala: string;
  nivel: "info" | "warn" | "crit" | "ok";
  mensaje: string;
}

export const EVENTOS_INICIALES: EventoSala[] = [
  { id: "E3", hora: "16:20", sala: "s1", nivel: "warn", mensaje: "Humedad 61% (objetivo 45 a 55%). Deshumidificador encendido y aviso por WhatsApp a Gastón R." },
  { id: "E2", hora: "12:00", sala: "s2", nivel: "info", mensaje: "Riego de 2 L por maceta con la dosis Pro de la semana 3" },
  { id: "E1", hora: "06:00", sala: "s1", nivel: "info", mensaje: "Amanecer: luces al 100% en 30 minutos" },
];
