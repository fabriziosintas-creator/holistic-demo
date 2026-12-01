// Controlador H: la plaqueta que va en cada sala (pantalla IPS de 3,5", perilla
// con anillo de luz y estación de tomas aparte). Datos de ejemplo.

import { enRango, vpd, type Dispositivo, type Sala } from "@/lib/data";

export interface EquipoH {
  sala: string;
  codigo: string;
  firmware: string;
  /** Señal Wi-Fi en dBm */
  wifi: number;
  ultimaLectura: string;
}

export const EQUIPOS_H: EquipoH[] = [
  { sala: "s1", codigo: "H-0142", firmware: "1.4.2", wifi: -54, ultimaLectura: "hace 3 s" },
  { sala: "s2", codigo: "H-0143", firmware: "1.4.2", wifi: -49, ultimaLectura: "hace 2 s" },
  { sala: "s3", codigo: "H-0151", firmware: "1.4.2", wifi: -61, ultimaLectura: "hace 4 s" },
  { sala: "s4", codigo: "H-0158", firmware: "1.4.1", wifi: -72, ultimaLectura: "hace 5 s" },
];

export const equipoDe = (salaId: string) => EQUIPOS_H.find((e) => e.sala === salaId) ?? EQUIPOS_H[0];

export function senal(dbm: number): { txt: string; barras: number } {
  if (dbm >= -55) return { txt: "Muy buena", barras: 4 };
  if (dbm >= -65) return { txt: "Buena", barras: 3 };
  if (dbm >= -75) return { txt: "Regular", barras: 2 };
  return { txt: "Baja", barras: 1 };
}

/** Estación de potencia (210 × 90 mm): 6 relés de 10–16 A con una toma de 220 V cada uno y 4 salidas
 *  de 12 V para las válvulas de riego (una por zona). Se une al controlador por un solo cable
 *  (12 V + RS-485). Según la lámina del 01/12/2026; el diseño final lo define el ingeniero. */
export type DevToma = Dispositivo | "intractor";
export interface TomaEstacion { n: number; nombre: string; dev: DevToma }

export function tomasDe(sala: Sala): TomaEstacion[] {
  const madres = sala.etapa === "Madres";
  return [
    { n: 1, nombre: "Luz", dev: "luces" },
    { n: 2, nombre: "Riego · bomba", dev: "riego" },
    { n: 3, nombre: "Extractor", dev: "extractor" },
    { n: 4, nombre: "Intractor", dev: "intractor" },
    { n: 5, nombre: madres ? "Humedad · humidificador" : "Humedad · deshumidificador", dev: madres ? "humidificador" : "deshum" },
    { n: 6, nombre: "Aux · CO₂", dev: "co2" },
  ];
}

/** El intractor (entrada de aire) no está en el modelo de equipos del club: se maneja acá. */
export const WATTS_INTRACTOR = 150;
export const INTRACTOR_INICIAL: Record<string, boolean> = { s1: true, s2: true, s3: false, s4: true };

export interface ZonaRiego {
  n: number;
  sustrato: number;
  /** Segundos de riego que faltan; 0 = apagada */
  resta: number;
}

/** Cuatro zonas por sala, cada una con su sensor de sustrato. */
export function zonasIniciales(sala: Sala): ZonaRiego[] {
  if (sala.etapa === "Secado") return [];
  const base = sala.sustrato;
  const desvio = [-17, 0, -19, 4];
  // Sala 2 arranca como en el video: zonas 1 y 3 regando
  const regando = sala.dev.riego ? [296, 0, 298, 0] : [0, 0, 0, 0];
  return desvio.map((d, i) => ({ n: i + 1, sustrato: Math.max(18, Math.min(70, base + d)), resta: regando[i] }));
}

export const DURACION_RIEGO = 300;

export function chipEtapa(sala: Sala): string {
  if (sala.etapa === "Madres") return "Madres · esquejes";
  if (sala.etapa === "Secado") return `Secado · semana ${sala.semana}`;
  return `${sala.etapa} · semana ${sala.semana}`;
}

export function fotoperiodo(sala: Sala): string {
  if (sala.etapa === "Secado") return "Apagada · secado";
  const ciclo = sala.etapa === "Floración" ? "12/12" : "18/6";
  return `${sala.dev.luces ? "Encendida" : "Apagada"} · ${ciclo}`;
}

export function proximoRiego(sala: Sala): string {
  if (sala.etapa === "Secado") return "Sin riego · secado";
  return { s1: "12:00 · zona 2", s2: "06:00 · zona 1", s3: "08:30 · zona 4" }[sala.id] ?? "06:00 · zona 1";
}

export function textoVpd(sala: Sala): string {
  const v = vpd(sala.t, sala.h);
  if (enRango(v, sala.obj.vpd)) return "VPD · ideal para esta etapa";
  return v < sala.obj.vpd[0] ? "VPD · bajo para esta etapa" : "VPD · alto para esta etapa";
}

/** Objetivo único (lo que muestra el equipo): el centro del rango. La
 *  temperatura va de a 0,5°; la humedad, en números enteros. */
export const objetivo = (r: [number, number], campo: "t" | "h" = "t") => {
  const m = (r[0] + r[1]) / 2;
  return campo === "h" ? Math.round(m) : Math.round(m * 2) / 2;
};

/** Límites de la perilla para cada objetivo. */
export const LIMITES = {
  t: { min: 16, max: 32, paso: 0.5, unidad: "°", nombre: "Temperatura objetivo", ahora: "Ahora" },
  h: { min: 30, max: 85, paso: 1, unidad: "%", nombre: "Humedad objetivo", ahora: "Ahora" },
} as const;
