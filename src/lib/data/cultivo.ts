// Datos extra de los módulos de cultivo, automatización, cosechas, calidad y
// trazabilidad. Todo es de ejemplo y determinista (sin azar en el render).

import {
  DISPOSITIVOS, GEN, GENETICAS, PROD, TERPENOS, planNutricion,
  type Dispositivo, type EstadoLote, type Etapa, type GeneticaId, type Lote, type Sala, type Terpeno,
} from "../data";
import { HOY, seeded, sumarDias } from "../format";

export type LineaCultivo = "Pro" | "Elite" | "Race";

/** Tono de píldora para el estado de un lote. */
export const tonoEstado = (e: EstadoLote): "ok" | "crit" | "info" | undefined => (e === "Disponible" ? "ok" : e === "Cuarentena" ? "crit" : e === "En curado" ? "info" : undefined);
export const LINEAS: LineaCultivo[] = ["Pro", "Elite", "Race"];
export const lineaDePlan = (plan: Lote["plan"] | Sala["plan"]): LineaCultivo => plan.replace("Línea ", "") as LineaCultivo;

/** "Pro Vegetativo 0,75 g/L" */
export function dosisTexto(p: { id: string; dosis: number }): string {
  const prod = PROD[p.id];
  return `${prod.nombre} ${p.dosis.toLocaleString("es-AR", { maximumFractionDigits: 2 })} ${prod.unidad}/L`;
}

/* =========================================================================
   Calendario que se arma solo
   ========================================================================= */

export type EtapaCiclo = Etapa | "Cosecha y secado" | "Curado";

export interface SemanaCiclo {
  semana: number;
  desde: string;
  etapa: EtapaCiclo;
  tareas: string[];
  dosis: { id: string; dosis: number }[];
}

/** Dosis de la línea para una etapa según el avance dentro de esa etapa (0 a 1). */
function dosisDe(linea: LineaCultivo, etapa: Etapa, avance: number) {
  const plan = planNutricion(linea, "fotoperiodica").filter((s) => s.etapa === etapa);
  return plan[Math.round(avance * (plan.length - 1))]?.productos ?? [];
}

export function calendarioCiclo(gen: GeneticaId, siembra: string, linea: LineaCultivo): SemanaCiclo[] {
  const g = GEN[gen];
  const tramos: [Etapa | "Cosecha y secado" | "Curado", number][] = [
    ["Enraizamiento", 2],
    ["Vegetativo", g.semanasVege],
    ["Preflora", 2],
    ["Floración", g.semanasFlora - 3],
    ["Final", 1],
    ["Cosecha y secado", 2],
    ["Curado", 2],
  ];
  const out: SemanaCiclo[] = [];
  let semana = 1;
  for (const [etapa, n] of tramos) {
    for (let i = 0; i < n; i++) {
      const tareas: string[] = [];
      const primera = i === 0;
      const ultima = i === n - 1;
      switch (etapa) {
        case "Enraizamiento":
          tareas.push(primera ? "Esquejes de la madre con gel Cloner, domo al 80% de humedad" : "Revisar raíces y sacar el domo de a poco");
          break;
        case "Vegetativo":
          if (primera) tareas.push("Trasplante a maceta de 11 L");
          if (i === 1) tareas.push("Poda apical y entrenamiento bajo (LST)");
          if (ultima && n > 2) tareas.push("Defoliación ligera y limpieza de la sala de flora");
          if (!tareas.length) tareas.push("Riego con la dosis de la semana y control de pH");
          break;
        case "Preflora":
          tareas.push(primera ? "Cambio de fotoperíodo a 12/12 y pase a sala de flora" : "Colocar malla de soporte y revisar estiramiento");
          break;
        case "Floración":
          if (i === 1) tareas.push("Defoliación de semana 3 (limpieza de bajos)");
          else if (ultima) tareas.push("Bajar humedad a 45% para cuidar los cogollos");
          else tareas.push("Control de humedad, olor y plagas");
          break;
        case "Final":
          tareas.push("Lavado de raíces con agua sola", "Revisar tricomas con lupa: cortar con 10 a 20% ámbar");
          break;
        case "Cosecha y secado":
          tareas.push(primera ? "Cosecha y pesaje en húmedo con balanza conectada" : "Secado a 18 °C y 60% de humedad");
          break;
        case "Curado":
          tareas.push(primera ? "Envasado en frascos con precinto numerado" : "Curado: abrir los frascos 10 minutos por día y mandar muestra al laboratorio");
          break;
      }
      const dosis = etapa === "Cosecha y secado" || etapa === "Curado" ? [] : dosisDe(linea, etapa, n > 1 ? i / (n - 1) : 1);
      out.push({ semana, desde: sumarDias(siembra, (semana - 1) * 7), etapa, tareas, dosis });
      semana++;
    }
  }
  return out;
}

/* =========================================================================
   Gemelo digital: zonas de clima en cada sala (coordenadas de la grilla)
   ========================================================================= */

export interface ZonaSala {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  tipo: "caliente" | "humeda" | "fria";
  texto: string;
  consejo: string;
}

export const ZONAS: Record<string, ZonaSala[]> = {
  s1: [
    { x0: 4.5, y0: -0.5, x1: 5.5, y1: 1.5, tipo: "caliente", texto: "zona caliente bajo el balasto (+1,8 °C)", consejo: "Conviene una genética que aguante calor, como Critical." },
    { x0: -0.5, y0: 2.5, x1: 1.5, y1: 3.5, tipo: "humeda", texto: "rincón con poca ventilación (+8% de humedad)", consejo: "Riesgo de hongos en floración: mejor dejarlo libre o sumar un ventilador." },
  ],
  s2: [{ x0: 6.5, y0: -0.5, x1: 7.5, y1: 3.5, tipo: "fria", texto: "salida del aire acondicionado (−2 °C)", consejo: "Las sativas como Amnesia Haze crecen más lento con frío." }],
  s3: [{ x0: -0.5, y0: -0.5, x1: 0.5, y1: 0.5, tipo: "caliente", texto: "esquina pegada a la pared al sol (+1,5 °C)", consejo: "Las madres sufren el calor: mové la maceta un lugar." }],
};

export const enZona = (sala: string, x: number, y: number) => (ZONAS[sala] ?? []).find((z) => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1);

/** Historia de una planta para la ficha viva (determinista por id). */
export function historiaPlanta(sala: Sala, plantaId: string, nota?: string): { fecha: string; texto: string; quien: string }[] {
  const r = seeded(plantaId.split("").reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const semanasCiclo = sala.etapa === "Floración" ? 2 + 4 + sala.semana : sala.etapa === "Vegetativo" ? 2 + sala.semana : 30;
  const inicio = sumarDias(HOY, -semanasCiclo * 7);
  const ev = [
    { fecha: inicio, texto: sala.etapa === "Madres" ? "Seleccionada como madre por su rendimiento" : "Esqueje de la madre de su genética", quien: "Mariela S." },
    { fecha: sumarDias(inicio, 14), texto: "Trasplante a maceta de 11 L", quien: "Mariela S." },
  ];
  if (sala.etapa === "Floración") ev.push({ fecha: sumarDias(inicio, 42), texto: "Pasa a floración, fotoperíodo 12/12", quien: "Gastón R." });
  ev.push({ fecha: sumarDias(HOY, -2 - Math.floor(r() * 3)), texto: `Foto de control: ${Math.round(48 + r() * 50)} cm de altura`, quien: "Cámara de la sala" });
  ev.push({ fecha: sumarDias(HOY, -1), texto: `Riego de 2 L con ${sala.plan} de la semana ${sala.semana || 1}`, quien: "Riego automático" });
  if (nota) ev.push({ fecha: HOY, texto: `Observación: ${nota}`, quien: "Gastón R." });
  return ev.reverse();
}

/* =========================================================================
   Diagnóstico por foto (simulado)
   ========================================================================= */

export interface Diagnostico {
  titulo: string;
  prob: number;
  sintomas: string;
  hacer: string;
  producto: string;
  porque: string;
  otras: [string, number][];
}

export const DIAGNOSTICOS: Diagnostico[] = [
  { titulo: "Exceso de sales (EC alta)", prob: 82, sintomas: "Puntas de las hojas quemadas y secas, color verde muy oscuro.", hacer: "Regar con agua sola para lavar el sustrato y bajar la dosis un 25% las próximas 2 semanas.", producto: "bio", porque: "Recupera la raíz después del lavado.", otras: [["Carencia de potasio", 11], ["Quemadura por luz", 7]] },
  { titulo: "Carencia de nitrógeno", prob: 77, sintomas: "Hojas de abajo amarillas de forma pareja, de adentro hacia afuera.", hacer: "Subir la dosis de la etapa vegetativa y revisar el pH (entre 5,8 y 6,2).", producto: "pro-vegetativo", porque: "Aporta el nitrógeno que falta en vegetativo.", otras: [["pH fuera de rango", 15], ["Riego en exceso", 8]] },
  { titulo: "Carencia de potasio en floración", prob: 71, sintomas: "Bordes de las hojas marrones y enrulados, cogollos que no engordan.", hacer: "Pasar a la dosis de engorde de la semana y controlar la EC.", producto: "race-4", porque: "Engorde final con más potasio.", otras: [["Exceso de sales", 18], ["Estrés por calor", 11]] },
  { titulo: "Oídio (hongo) inicial", prob: 68, sintomas: "Manchas blancas como talco sobre las hojas.", hacer: "Aislar la planta, bajar la humedad a 45% y sumar ventilación. Avisar al responsable de la sala.", producto: "bio", porque: "Fortalece la planta mientras se corrige el clima.", otras: [["Polvo o residuos", 20], ["Ácaros", 12]] },
];

/* =========================================================================
   Banco de madres, recetas y comparador de ciclos
   ========================================================================= */

export const MADRES: { id: string; gen: GeneticaId; edadDias: number; esquejes: number; prendimiento: number }[] = [
  { id: "M-GG-03", gen: "gorilla", edadDias: 212, esquejes: 146, prendimiento: 94 },
  { id: "M-AH-01", gen: "amnesia", edadDias: 265, esquejes: 118, prendimiento: 78 },
  { id: "M-NL-02", gen: "northern", edadDias: 140, esquejes: 92, prendimiento: 96 },
  { id: "M-BD-04", gen: "bluedream", edadDias: 98, esquejes: 61, prendimiento: 91 },
  { id: "M-CR-02", gen: "critical", edadDias: 188, esquejes: 130, prendimiento: 89 },
];

export const RECETAS: Record<GeneticaId, { luzVege: number; luzFlora: number; diasFlora: number; linea: LineaCultivo; ecMax: number; vpdFlora: string; ciclos: number; nota: string }> = {
  gorilla: { luzVege: 450, luzFlora: 900, diasFlora: 63, linea: "Race", ecMax: 2.1, vpdFlora: "1,3 a 1,5", ciclos: 4, nota: "Rinde más con Race 4 desde la semana 6 de flora." },
  amnesia: { luzVege: 400, luzFlora: 850, diasFlora: 77, linea: "Elite", ecMax: 1.8, vpdFlora: "1,2 a 1,4", ciclos: 3, nota: "Se estira mucho: cambiar a 12/12 con plantas más bajas." },
  northern: { luzVege: 400, luzFlora: 800, diasFlora: 56, linea: "Pro", ecMax: 1.7, vpdFlora: "1,1 a 1,3", ciclos: 5, nota: "Muy estable. Sube terpenos con 2 días de oscuridad antes del corte." },
  bluedream: { luzVege: 420, luzFlora: 850, diasFlora: 70, linea: "Race", ecMax: 1.9, vpdFlora: "1,2 a 1,4", ciclos: 2, nota: "Sensible a la humedad alta en las últimas 2 semanas." },
  critical: { luzVege: 450, luzFlora: 900, diasFlora: 56, linea: "Pro", ecMax: 2.0, vpdFlora: "1,3 a 1,5", ciclos: 4, nota: "La que más rinde por planta. Aguanta bien el calor." },
  purple: { luzVege: 420, luzFlora: 850, diasFlora: 63, linea: "Race", ecMax: 1.8, vpdFlora: "1,2 a 1,4", ciclos: 0, nota: "Receta inicial del banco de genéticas. Se ajusta con el primer ciclo." },
};

/** Clima medio que tuvo cada lote durante la floración. */
export const CLIMA_LOTE: Record<string, { t: number; h: number; vpd: number; co2: number; luz: number }> = {
  "L-2608-CR": { t: 26.1, h: 57, vpd: 1.44, co2: 780, luz: 860 },
  "L-2609-NL": { t: 24.8, h: 54, vpd: 1.44, co2: 820, luz: 800 },
  "L-2610-GG": { t: 25.6, h: 52, vpd: 1.58, co2: 900, luz: 900 },
  "L-2610-CR": { t: 25.2, h: 53, vpd: 1.51, co2: 880, luz: 900 },
  "L-2610-AH": { t: 25.0, h: 55, vpd: 1.43, co2: 850, luz: 850 },
  "L-2611-BD": { t: 25.4, h: 56, vpd: 1.43, co2: 860, luz: 850 },
  "L-2611-AH2": { t: 25.9, h: 63, vpd: 1.24, co2: 840, luz: 850 },
  "L-2611-GG2": { t: 25.3, h: 54, vpd: 1.48, co2: 880, luz: 900 },
};

/* =========================================================================
   Modo exterior: pronóstico de ejemplo
   ========================================================================= */

export const PRONOSTICO: { fecha: string; min: number; max: number; lluvia: number; alerta?: "Helada" | "Granizo" | "Tormenta" }[] = [
  { fecha: HOY, min: 13, max: 27, lluvia: 0 },
  { fecha: sumarDias(HOY, 1), min: 14, max: 29, lluvia: 0 },
  { fecha: sumarDias(HOY, 2), min: 17, max: 31, lluvia: 18, alerta: "Granizo" },
  { fecha: sumarDias(HOY, 3), min: 12, max: 22, lluvia: 6, alerta: "Tormenta" },
  { fecha: sumarDias(HOY, 4), min: 2, max: 17, lluvia: 0, alerta: "Helada" },
  { fecha: sumarDias(HOY, 5), min: 8, max: 23, lluvia: 0 },
  { fecha: sumarDias(HOY, 6), min: 11, max: 26, lluvia: 0 },
];

/* =========================================================================
   Automatización
   ========================================================================= */

/** Tarifa eléctrica de ejemplo ($ por kWh). */
export const TARIFA_KWH = 145;
export const TARIFA_NOCHE = 98;

/** Horas por día que trabaja cada equipo cuando está encendido, según la etapa. */
export function horasEquipo(sala: Sala, dev: Dispositivo): number {
  if (dev === "luces") return sala.etapa === "Floración" ? 12 : sala.etapa === "Secado" ? 0 : 18;
  return { extractor: 19, deshum: 12, humidificador: 9, riego: 1.2, co2: 6 }[dev];
}

export function consumoSala(sala: Sala): { dev: Dispositivo; kwh: number; costo: number }[] {
  return DISPOSITIVOS.map((d) => {
    const kwh = sala.dev[d.id] ? (d.watts / 1000) * horasEquipo(sala, d.id) : 0;
    return { dev: d.id, kwh, costo: kwh * TARIFA_KWH };
  });
}

/** Objetivo de clima de la Sala 1 según la semana de floración. */
export function objetivoFlora(semana: number): { t: [number, number]; h: [number, number]; vpd: [number, number] } {
  const f = Math.min(1, Math.max(0, (semana - 1) / 8));
  const hTop = Math.round(65 - f * 12);
  const vLo = +(1.0 + f * 0.3).toFixed(1);
  return { t: semana >= 8 ? [20, 25] : [22, 27], h: [hTop - 10, hTop], vpd: [vLo, +(vLo + 0.3).toFixed(1)] };
}

/** Semana del plan de nutrición (fotoperiódica, 16 semanas) en la que está cada sala. */
export function semanaPlanSala(sala: Sala): number {
  if (sala.etapa === "Floración") return Math.min(16, 6 + sala.semana);
  if (sala.etapa === "Vegetativo") return 2 + sala.semana;
  if (sala.etapa === "Madres") return 6;
  return 0;
}

export const MANTENIMIENTO: { equipo: string; sala: string; uso: number; vida: number; unidad: string; senal: string }[] = [
  { equipo: "Filtro de carbón", sala: "Sala 1", uso: 2860, vida: 3000, unidad: "h", senal: "El extractor consume 9% más para mover el mismo aire" },
  { equipo: "Bomba de riego", sala: "Sala 2", uso: 1450, vida: 4000, unidad: "h", senal: "Caudal estable" },
  { equipo: "Sensor de pH", sala: "Sala 1", uso: 27, vida: 30, unidad: "días", senal: "Calibración cada 30 días" },
  { equipo: "Deshumidificador", sala: "Sala 1", uso: 6100, vida: 8000, unidad: "h", senal: "Ciclos más largos que el mes pasado (+12%)" },
  { equipo: "Lámparas LED", sala: "Sala 2", uso: 9800, vida: 50000, unidad: "h", senal: "Sin pérdida de intensidad" },
];

export const INTEGRACIONES: { nombre: string; tipo: string; estado: "Conectado" | "Listo para conectar" }[] = [
  { nombre: "Controlador de clima que ya tienen (Sala 1)", tipo: "Modbus por Wi-Fi", estado: "Conectado" },
  { nombre: "Enchufes inteligentes de los extractores", tipo: "Wi-Fi local", estado: "Conectado" },
  { nombre: "Sensores de humedad de sustrato", tipo: "Zigbee", estado: "Conectado" },
  { nombre: "Balanzas de cosecha y envasado", tipo: "USB y Bluetooth", estado: "Conectado" },
  { nombre: "Timer analógico de la Sala 3", tipo: "Se reemplaza por un enchufe inteligente", estado: "Listo para conectar" },
];

/* =========================================================================
   Trazabilidad y calidad
   ========================================================================= */

/** Rangos normales: seco/húmedo y envasado/seco (en %). */
export const RANGO_SECO: [number, number] = [21, 26];
export const RANGO_ENVASADO: [number, number] = [96.5, 99.5];

export function merma(l: Lote) {
  const seco = l.pesoSeco ? (l.pesoSeco / l.pesoHumedo) * 100 : null;
  const env = l.pesoEnvasado && l.pesoSeco ? (l.pesoEnvasado / l.pesoSeco) * 100 : null;
  return {
    seco,
    env,
    okSeco: seco === null || (seco >= RANGO_SECO[0] && seco <= RANGO_SECO[1]),
    okEnv: env === null || (env >= RANGO_ENVASADO[0] && env <= RANGO_ENVASADO[1]),
    perdidaEnvasado: l.pesoSeco && l.pesoEnvasado ? l.pesoSeco - l.pesoEnvasado : 0,
  };
}

/** Parecido (0 a 100) entre los terpenos del lote y el perfil de su genética. */
export function similitudTerpenos(l: Lote): number | null {
  if (!l.analisis) return null;
  const g = GEN[l.gen].terpenos;
  const dif = TERPENOS.reduce((a, t) => a + Math.abs(l.analisis!.terpenos[t] - g[t]), 0);
  const tot = TERPENOS.reduce((a, t) => a + g[t], 0);
  return Math.max(0, Math.round(100 - (dif / tot) * 100));
}

export const terpTotal = (t: Record<Terpeno, number>) => TERPENOS.reduce((a, k) => a + t[k], 0);

/** Criterios del sello de calidad Holistic. */
export function selloLote(l: Lote): { ok: boolean; criterios: { texto: string; ok: boolean }[] } {
  const m = merma(l);
  const criterios = [
    { texto: "Análisis de laboratorio cargado", ok: !!l.analisis },
    { texto: "Checklist de cosecha aprobado", ok: l.estado !== "Cuarentena" && l.id !== "L-2611-AH2" },
    { texto: "Merma dentro de lo normal", ok: m.okSeco && m.okEnv && l.pesoSeco > 0 },
    { texto: "Curado con humedad estable (58 a 62%)", ok: !!l.envasado },
    { texto: `Plan de nutrición ${l.plan} completo`, ok: true },
  ];
  return { ok: criterios.every((c) => c.ok), criterios };
}

/** Pesajes que mandaron las balanzas conectadas. */
export function pesajesLote(l: Lote): { fecha: string; hora: string; balanza: string; etapa: string; gramos: number }[] {
  const out = [{ fecha: l.cosecha, hora: "09:12", balanza: "Balanza de cosecha B-01", etapa: "Húmedo", gramos: l.pesoHumedo }];
  if (l.pesoSeco) out.push({ fecha: sumarDias(l.cosecha, 12), hora: "10:40", balanza: "Balanza de secado B-02", etapa: "Seco", gramos: l.pesoSeco });
  if (l.pesoEnvasado && l.envasado) out.push({ fecha: l.envasado, hora: "15:05", balanza: "Balanza de envasado B-03", etapa: "Envasado", gramos: l.pesoEnvasado });
  return out;
}

export function insumosLote(l: Lote): { tipo: string; detalle: string; codigo: string }[] {
  const madre = MADRES.find((m) => m.gen === l.gen);
  const linea = lineaDePlan(l.plan);
  const prods = [...new Set(planNutricion(linea, "fotoperiodica").flatMap((s) => s.productos.map((p) => p.id)))];
  const n = +l.id.slice(2, 6);
  return [
    { tipo: "Origen", detalle: madre ? `Esquejes de la madre ${madre.id}, Sala 3` : "Semillas del banco del club", codigo: madre?.id ?? "SEM-26" },
    { tipo: "Sustrato", detalle: "Mezcla de coco y perlita, 11 L por maceta", codigo: `SU-${n}-14` },
    { tipo: `Fertilizante ${l.plan}`, detalle: prods.map((p) => PROD[p].nombre).join(", "), codigo: `HOL-${linea.toUpperCase()}-${n + 7}` },
    { tipo: "Agua", detalle: "Ósmosis inversa, EC 0,05", codigo: "Filtro F-02" },
  ];
}

/** Firma corta (simulada) de un registro: cambia si cambia cualquier letra. */
export function firma(texto: string): string {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16).padStart(8, "0");
}

/** Curva de humedad dentro de los frascos del lote en curado (Sala 4), un punto por día. */
export const CURVA_CURADO: number[] = [76, 73, 71, 69, 67.5, 66, 65, 64, 63.2, 62.6, 62.1, 61.7, 61.4, 61.2];
export const FRASCOS_CURADO: { id: string; h: number }[] = [
  { id: "F-01", h: 61.2 }, { id: "F-02", h: 60.8 }, { id: "F-03", h: 62.9 }, { id: "F-04", h: 61.5 }, { id: "F-05", h: 64.1 }, { id: "F-06", h: 60.9 },
];

export const CATA: { lote: string; aroma: number; sabor: number; efecto: number; catadores: number }[] = [
  { lote: "L-2609-NL", aroma: 8.4, sabor: 8.1, efecto: 8.9, catadores: 9 },
  { lote: "L-2610-GG", aroma: 8.9, sabor: 8.5, efecto: 9.1, catadores: 11 },
  { lote: "L-2610-CR", aroma: 7.6, sabor: 7.9, efecto: 8.4, catadores: 8 },
  { lote: "L-2610-AH", aroma: 9.2, sabor: 8.8, efecto: 8.6, catadores: 10 },
  { lote: "L-2611-BD", aroma: 8.7, sabor: 9.0, efecto: 8.3, catadores: 7 },
];

export const FENOTIPOS: { madre: string; gen: GeneticaId; thc: number; terp: number; gPlanta: number; ciclos: number }[] = [
  { madre: "M-GG-03", gen: "gorilla", thc: 24.6, terp: 1.72, gPlanta: 68, ciclos: 4 },
  { madre: "M-GG-01", gen: "gorilla", thc: 22.1, terp: 1.38, gPlanta: 61, ciclos: 3 },
  { madre: "M-AH-01", gen: "amnesia", thc: 21.3, terp: 1.57, gPlanta: 59, ciclos: 3 },
  { madre: "M-NL-02", gen: "northern", thc: 18.4, terp: 1.45, gPlanta: 63, ciclos: 5 },
  { madre: "M-CR-02", gen: "critical", thc: 19.2, terp: 1.24, gPlanta: 70, ciclos: 4 },
  { madre: "M-CR-01", gen: "critical", thc: 17.6, terp: 1.08, gPlanta: 66, ciclos: 2 },
];

/** Valores que "extrae" la IA del PDF del laboratorio (simulado). */
export const PDF_EJEMPLO = {
  lote: "L-2611-AH2",
  laboratorio: "Laboratorio de ejemplo",
  thc: 20.6,
  cbd: 0.1,
  cbg: 0.5,
  cbn: 0.4,
  humedad: 11.8,
  micro: "Hongos y levaduras: 6.200 UFC/g (límite de ejemplo 10.000). Apto.",
  terpenos: Object.fromEntries(TERPENOS.map((t) => [t, +(GEN.amnesia.terpenos[t] * 0.93).toFixed(2)])) as Record<Terpeno, number>,
};

/** Historial de rendimiento (g por planta) en los últimos ciclos: la IA ajusta y mejora. */
export const APRENDIZAJE: { ciclo: string; gPlanta: number; ajuste: string }[] = [
  { ciclo: "Mar", gPlanta: 54, ajuste: "Ciclo base" },
  { ciclo: "May", gPlanta: 57, ajuste: "VPD 1,35 en semanas 5 a 7 de flora" },
  { ciclo: "Jul", gPlanta: 61, ajuste: "Race 4 una semana antes" },
  { ciclo: "Sep", gPlanta: 64, ajuste: "Riego por peso de maceta" },
  { ciclo: "Nov", gPlanta: 67, ajuste: "Luz a 900 µmol en flora" },
];

export const GENETICAS_CON_RECETA = GENETICAS.filter((g) => g.id !== "purple");
