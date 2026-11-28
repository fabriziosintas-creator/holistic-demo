// Formatos en castellano rioplatense. Todo determinista (sin Date.now en render).

export const HOY = "2026-11-28";
export const HOY_LARGO = "sábado 28 de noviembre de 2026";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MESES_CORTO = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export const fmt = (n: number, dec = 0) =>
  n.toLocaleString("es-AR", { minimumFractionDigits: dec, maximumFractionDigits: dec });

export const money = (n: number) => "$ " + Math.round(n).toLocaleString("es-AR");

export const pct = (n: number, dec = 0) => fmt(n, dec) + "%";

/** Días desde HOY hasta la fecha (negativo si ya pasó). */
export function dias(fecha: string): number {
  return Math.round((Date.parse(fecha + "T12:00:00") - Date.parse(HOY + "T12:00:00")) / 864e5);
}

/** Suma días a una fecha ISO (AAAA-MM-DD). */
export function sumarDias(fecha: string, n: number): string {
  const d = new Date(Date.parse(fecha + "T12:00:00") + n * 864e5);
  return d.toISOString().slice(0, 10);
}

/** 28/11/2026 */
export function fechaCorta(fecha: string): string {
  const [a, m, d] = fecha.split("-");
  return `${d}/${m}/${a}`;
}

/** 28 nov */
export function fechaDiaMes(fecha: string): string {
  const [, m, d] = fecha.split("-");
  return `${+d} ${MESES_CORTO[+m - 1]}`;
}

/** 28 de noviembre */
export function fechaLarga(fecha: string): string {
  const [, m, d] = fecha.split("-");
  return `${+d} de ${MESES[+m - 1]}`;
}

export function mesNombre(m: number): string {
  return MESES[m - 1];
}

/** Hora actual HH:MM. Usar solo en handlers o efectos, nunca durante el render. */
export function horaAhora(): string {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

/** Generador pseudoaleatorio con semilla: mismos datos en servidor y cliente. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
