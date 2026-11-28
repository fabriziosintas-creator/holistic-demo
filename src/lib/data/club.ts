// Datos y cálculos extra del área Club (socios, fidelización, salud, comunicación,
// asistente de WhatsApp y app del socio). Todo de ejemplo y determinista: nada usa el reloj ni Math.random.

import {
  GEN, GENETICAS, GENETICAS_DISPONIBLES, OBJETIVOS, TERPENOS, CUOTA_MENSUAL,
  type Genetica, type GeneticaId, type Nivel, type Objetivo, type Retiro, type Socio, type Terpeno,
} from "@/lib/data";
import { HOY, clamp, dias, fechaCorta, fechaDiaMes, seeded, sumarDias } from "@/lib/format";

/* =========================================================================
   Semáforo del socio
   ========================================================================= */

export type Luz = "ok" | "warn" | "crit";
export const LUZ_COLOR: Record<Luz, string> = { ok: "var(--ok)", warn: "var(--warn)", crit: "var(--crit)" };
export const LUZ_TEXTO: Record<Luz, string> = { ok: "Verde", warn: "Amarillo", crit: "Rojo" };
const PESO: Record<Luz, number> = { ok: 0, warn: 1, crit: 2 };

export interface ChequeoSemaforo {
  clave: "reprocann" | "cuota" | "cupo" | "documentacion";
  label: string;
  luz: Luz;
  texto: string;
}

export function semaforo(s: Socio): { luz: Luz; chequeos: ChequeoSemaforo[]; puedeRetirar: boolean; resumen: string } {
  const d = dias(s.vence);
  const resto = s.cupo - s.usado;
  const chequeos: ChequeoSemaforo[] = [
    {
      clave: "reprocann", label: "REPROCANN",
      luz: d < 0 ? "crit" : d <= 30 ? "warn" : "ok",
      texto: d < 0 ? `Vencido hace ${-d} días` : d <= 30 ? `Vence en ${d} días (${fechaCorta(s.vence)})` : `Vigente hasta ${fechaCorta(s.vence)}`,
    },
    {
      clave: "cuota", label: "Cuota",
      luz: s.cuota === "Debe 2 meses" ? "crit" : s.cuota === "Debe 1 mes" ? "warn" : "ok",
      texto: s.cuota === "Al día" ? "Al día" : s.cuota === "Debe 1 mes" ? "Debe 1 mes (puede retirar)" : "Debe 2 meses (regularizar)",
    },
    {
      clave: "cupo", label: "Cupo del mes",
      luz: resto <= 0 ? "crit" : s.usado / s.cupo >= 0.8 ? "warn" : "ok",
      texto: resto <= 0 ? `Agotado (${s.usado} de ${s.cupo} g)` : `Le quedan ${resto} g de ${s.cupo} g`,
    },
    {
      clave: "documentacion", label: "Documentación",
      luz: s.documentacionCompleta ? "ok" : "warn",
      texto: s.documentacionCompleta ? "Completa" : "Falta actualizar el DNI escaneado",
    },
  ];
  const luz = chequeos.reduce<Luz>((a, c) => (PESO[c.luz] > PESO[a] ? c.luz : a), "ok");
  const puedeRetirar = luz !== "crit";
  const nom = (c: ChequeoSemaforo) => (c.clave === "reprocann" ? "REPROCANN" : c.label.toLowerCase());
  const malos = chequeos.filter((c) => c.luz !== "ok").map(nom);
  const resumen = luz === "ok" ? "Puede retirar" : puedeRetirar ? `Puede retirar, revisar ${malos.join(" y ")}` : `No puede retirar: ${chequeos.filter((c) => c.luz === "crit").map(nom).join(" y ")}`;
  return { luz, chequeos, puedeRetirar, resumen };
}

/* =========================================================================
   Perfil de gustos que aprende solo (de los retiros)
   ========================================================================= */

export const retirosDe = (retiros: Retiro[], n: number) => retiros.filter((r) => r.socio === n && !r.anulado);

export interface PerfilGustos {
  total: number;
  nRetiros: number;
  porGen: { gen: GeneticaId; g: number; veces: number }[];
  familias: { label: string; pct: number }[];
  tipos: { label: string; pct: number }[];
  efectos: { label: string; pct: number }[];
  terpenos: Record<Terpeno, number>;
  formato: string;
  horario: string;
  frase: string;
}

export function perfilGustos(s: Socio, retiros: Retiro[]): PerfilGustos {
  const mios = retirosDe(retiros, s.n);
  const total = mios.reduce((a, r) => a + r.gramos, 0);
  const m = new Map<GeneticaId, { g: number; veces: number }>();
  for (const r of mios) {
    const x = m.get(r.gen) ?? { g: 0, veces: 0 };
    x.g += r.gramos;
    x.veces += 1;
    m.set(r.gen, x);
  }
  const porGen = [...m].map(([gen, v]) => ({ gen, ...v })).sort((a, b) => b.g - a.g);
  const acum = (f: (g: Genetica) => string[]) => {
    const o: Record<string, number> = {};
    for (const p of porGen) for (const k of f(GEN[p.gen])) o[k] = (o[k] ?? 0) + p.g;
    const t = Object.values(o).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(o).map(([label, v]) => ({ label, pct: Math.round((v / t) * 100) })).sort((a, b) => b.pct - a.pct);
  };
  const terpenos = Object.fromEntries(TERPENOS.map((t) => [t, 0])) as Record<Terpeno, number>;
  for (const p of porGen) for (const t of TERPENOS) terpenos[t] += (GEN[p.gen].terpenos[t] * p.g) / (total || 1);
  const cinco = mios.filter((r) => r.gramos <= 5).length;
  const formato = !mios.length ? "Sin datos todavía" : cinco / mios.length >= 0.5 ? "Frascos de 5 g, retiros seguidos" : "Frascos de 10 g, menos visitas";
  const horas = mios.map((r) => +r.hora.slice(0, 2));
  const prom = horas.length ? horas.reduce((a, b) => a + b, 0) / horas.length : 0;
  const horario = !horas.length ? "Sin datos todavía" : prom < 14 ? "Suele venir al mediodía" : prom < 16.5 ? "Suele venir a primera hora de la tarde" : "Suele venir a la tarde, después de las 16";
  const familias = acum((g) => [g.familia]);
  const tipos = acum((g) => [g.tipo]);
  const efectos = acum((g) => g.efectos);
  const frase = porGen.length
    ? `Prefiere sabores ${familias[0]?.label.toLowerCase()}s, genéticas ${tipos[0]?.label.toLowerCase()}s y busca ${efectos[0]?.label.toLowerCase()}.`
    : "Todavía no tiene retiros: el perfil se arma solo con el primero.";
  return { total, nRetiros: mios.length, porGen, familias, tipos, efectos, terpenos, formato, horario, frase };
}

/* =========================================================================
   Sommelier de genéticas
   ========================================================================= */

export type Momento = "Mañana" | "Tarde" | "Noche";
export const MOMENTOS: Momento[] = ["Mañana", "Tarde", "Noche"];
export type Sabor = Genetica["familia"] | "Cualquiera";
export const SABORES: Sabor[] = ["Cualquiera", "Terrosa", "Cítrica", "Dulce", "Frutal", "Skunk"];

/** Qué porcentaje de los gramos retirados por socios con ese objetivo fue a cada genética. */
export function eligenMismoObjetivo(objetivo: Objetivo, socios: Socio[], retiros: Retiro[], excluir?: number): { gen: GeneticaId; pct: number; socios: number }[] {
  const obj = new Map(socios.map((s) => [s.n, s.objetivo]));
  const g: Record<string, number> = {};
  const quien: Record<string, Set<number>> = {};
  for (const r of retiros) {
    if (r.anulado || r.socio === excluir || obj.get(r.socio) !== objetivo) continue;
    g[r.gen] = (g[r.gen] ?? 0) + r.gramos;
    (quien[r.gen] ??= new Set()).add(r.socio);
  }
  const t = Object.values(g).reduce((a, b) => a + b, 0) || 1;
  return Object.entries(g)
    .map(([gen, v]) => ({ gen: gen as GeneticaId, pct: Math.round((v / t) * 100), socios: quien[gen].size }))
    .sort((a, b) => b.pct - a.pct);
}

export interface Recomendacion {
  gen: GeneticaId;
  pct: number;
  razones: string[];
  stock: number;
  nueva: boolean;
}

export function recomendar(o: {
  socio: Socio; objetivo: Objetivo; sabor: Sabor; momento: Momento;
  stock: Record<GeneticaId, number>; retiros: Retiro[]; socios: Socio[];
}): Recomendacion[] {
  const perfil = perfilGustos(o.socio, o.retiros);
  const comunidad = eligenMismoObjetivo(o.objetivo, o.socios, o.retiros, o.socio.n);
  const out = GENETICAS.filter((g) => g.disponible && (o.stock[g.id] ?? 0) > 0).map((g) => {
    const razones: string[] = [];
    let score = 0;
    if (g.objetivos.includes(o.objetivo)) {
      score += 40;
      razones.push(`Es de las más elegidas para "${o.objetivo.toLowerCase()}"`);
    }
    if (o.sabor !== "Cualquiera" && g.familia === o.sabor) {
      score += 20;
      razones.push(`Tiene el sabor ${o.sabor.toLowerCase()} que pediste (${g.terp.toLowerCase()})`);
    }
    const mom = o.momento === "Noche" ? { Índica: 15, Híbrida: 7, Sativa: 0 } : o.momento === "Mañana" ? { Sativa: 15, Híbrida: 8, Índica: 0 } : { Híbrida: 15, Sativa: 9, Índica: 4 };
    score += mom[g.tipo];
    if (mom[g.tipo] >= 15) razones.push(`${g.tipo}: la que más se elige para la ${o.momento.toLowerCase()}`);
    const mia = perfil.porGen.find((p) => p.gen === g.id);
    if (mia) {
      score += Math.min(15, (mia.g / (perfil.total || 1)) * 30);
      razones.push(`Ya la retiraste ${mia.veces} ${mia.veces === 1 ? "vez" : "veces"} (${mia.g} g)`);
    } else if (o.socio.fav.includes(g.id)) {
      score += 6;
    }
    if (o.socio.fav.includes(g.id)) {
      score += 5;
      if (!mia) razones.push("Está entre tus favoritas");
    }
    const c = comunidad.find((x) => x.gen === g.id);
    if (c && c.pct > 0) {
      score += Math.min(10, c.pct / 4);
      if (c.pct >= 15) razones.push(`El ${c.pct}% de los socios que buscan lo mismo la elige`);
    }
    const stock = o.stock[g.id] ?? 0;
    if (stock < 120) razones.push(`Quedan ${stock} g: conviene reservar`);
    else razones.push(`Hay ${stock} g en stock`);
    return { gen: g.id, score, razones, stock, nueva: !mia };
  });
  const max = Math.max(...out.map((x) => x.score), 1);
  return out
    .map((x) => ({ gen: x.gen, pct: Math.round(55 + (x.score / max) * 43), razones: x.razones, stock: x.stock, nueva: x.nueva }))
    .sort((a, b) => b.pct - a.pct);
}

/* =========================================================================
   Carnet con QR dinámico
   ========================================================================= */

export function tokenQR(n: number, tick: number): string {
  const r = seeded(n * 7919 + tick * 104729 + 13);
  let h = "";
  for (let i = 0; i < 10; i++) h += Math.floor(r() * 16).toString(16);
  return h.toUpperCase();
}

export const valorCarnet = (n: number, tick: number) => `HOLISTIC-CARNET|socio:${n}|v:${tick}|k:${tokenQR(n, tick)}`;

/* =========================================================================
   REPROCANN acompañado
   ========================================================================= */

export interface AvisoReprocann {
  antes: 60 | 30 | 7;
  fecha: string;
  estado: "Enviado" | "Programado";
  texto: string;
}

export function avisosReprocann(s: Socio): AvisoReprocann[] {
  const textos: Record<60 | 30 | 7, string> = {
    60: "Aviso por WhatsApp con el paso a paso para renovar y botón para pedir turno con un médico de la red",
    30: "Recordatorio con checklist: certificado médico, DNI y constancia de domicilio",
    7: "Último aviso y llamada del equipo si todavía no inició el trámite",
  };
  return ([60, 30, 7] as const).map((k) => {
    const fecha = sumarDias(s.vence, -k);
    return { antes: k, fecha, estado: dias(fecha) <= 0 ? "Enviado" : "Programado", texto: textos[k] };
  });
}

export const PASOS_RENOVACION = [
  "Pedí turno con un médico de la red (desde la app, un toque)",
  "El médico carga la indicación en el sistema REPROCANN",
  "Recibís la nueva constancia por mail y la subís con una foto",
  "El club la valida y actualiza tu carnet al instante",
];

/* =========================================================================
   Lista de espera inteligente
   ========================================================================= */

/** Cupo máximo de socios definido por la comisión directiva (ejemplo). */
export const CUPO_SOCIOS = 85;

export interface Aspirante {
  id: string;
  nombre: string;
  desde: string;
  objetivo: Objetivo;
  reprocann: "Vigente" | "En trámite";
  padrino?: number;
}

export const LISTA_ESPERA: Aspirante[] = [
  { id: "E1", nombre: "Carolina V.", desde: "2026-10-02", objetivo: "Dolor crónico", reprocann: "Vigente", padrino: 1090 },
  { id: "E2", nombre: "Ignacio P.", desde: "2026-10-09", objetivo: "Dormir mejor", reprocann: "Vigente" },
  { id: "E3", nombre: "Marina T.", desde: "2026-10-21", objetivo: "Ansiedad", reprocann: "En trámite" },
  { id: "E4", nombre: "Esteban L.", desde: "2026-11-03", objetivo: "Apetito", reprocann: "Vigente", padrino: 1138 },
  { id: "E5", nombre: "Noelia R.", desde: "2026-11-15", objetivo: "Ánimo", reprocann: "Vigente" },
  { id: "E6", nombre: "Julián S.", desde: "2026-11-24", objetivo: "Creatividad", reprocann: "En trámite" },
];

/** Orden inteligente: primero REPROCANN vigente, después con padrino, después por antigüedad del pedido. */
export function ordenarEspera(lista: Aspirante[]): (Aspirante & { puntaje: number; motivo: string })[] {
  return lista
    .map((a) => {
      const puntaje = (a.reprocann === "Vigente" ? 100 : 0) + (a.padrino ? 40 : 0) - dias(a.desde) * 0.5;
      const motivo = [a.reprocann === "Vigente" ? "REPROCANN vigente" : "REPROCANN en trámite", a.padrino ? `avalado por #${a.padrino}` : null, `espera ${-dias(a.desde)} días`].filter(Boolean).join(" · ");
      return { ...a, puntaje, motivo };
    })
    .sort((a, b) => b.puntaje - a.puntaje);
}

/* =========================================================================
   Niveles, puntos, pasaporte y resumen anual
   ========================================================================= */

export const NIVELES: { id: Nivel; requisito: string; beneficios: string[]; color: string }[] = [
  { id: "Semilla", requisito: "Desde el alta", beneficios: ["Carnet digital", "Puntos en todos los canales", "Regalo de cumpleaños"], color: "var(--verde)" },
  { id: "Planta", requisito: "1 año en el club", beneficios: ["5% en el growshop", "Prioridad en talleres", "Pre-reserva de lotes nuevos"], color: "var(--celeste)" },
  { id: "Cosecha", requisito: "2 años y 500 puntos", beneficios: ["10% en el growshop", "Cata de cada cosecha", "Turno preferencial"], color: "var(--violeta)" },
];

export function proximoNivel(s: Socio): { siguiente: Nivel | null; falta: string; avance: number } {
  const anios = (Date.parse(HOY) - Date.parse(s.alta)) / (365 * 864e5);
  if (s.nivel === "Cosecha") return { siguiente: null, falta: "Llegó al nivel más alto", avance: 100 };
  if (s.nivel === "Semilla") return { siguiente: "Planta", falta: `Le faltan ${Math.max(1, Math.ceil((1 - anios) * 12))} meses en el club`, avance: clamp(anios * 100, 5, 95) };
  const pPuntos = Math.min(1, s.puntos / 500);
  const pAnios = Math.min(1, anios / 2);
  return {
    siguiente: "Cosecha",
    falta: s.puntos < 500 ? `Le faltan ${500 - s.puntos} puntos${anios < 2 ? " y cumplir 2 años" : ""}` : `Le falta cumplir 2 años (${Math.ceil((2 - anios) * 12)} meses)`,
    avance: Math.round(((pPuntos + pAnios) / 2) * 100),
  };
}

export interface MovimientoPuntos {
  canal: "Sede" | "Growshop web" | "MercadoLibre" | "WhatsApp" | "Taller" | "App";
  detalle: string;
  puntos: number;
  fecha: string;
  identificado: string;
}

export function movimientosPuntos(s: Socio): MovimientoPuntos[] {
  const r = seeded(s.n * 13 + 5);
  const base: MovimientoPuntos[] = [
    { canal: "Sede", detalle: "Retiro en la sede", puntos: 10, fecha: s.ultimoRetiro, identificado: "carnet QR" },
    { canal: "Growshop web", detalle: "Compra de Línea Pro en la web", puntos: 20 + Math.floor(r() * 30), fecha: sumarDias(HOY, -3 - Math.floor(r() * 5)), identificado: "DNI" },
    { canal: "MercadoLibre", detalle: "Compra de Race 3A y 3B", puntos: 15 + Math.floor(r() * 25), fecha: sumarDias(HOY, -9 - Math.floor(r() * 5)), identificado: "teléfono" },
    { canal: "WhatsApp", detalle: "Respondió la encuesta de su retiro", puntos: 5, fecha: sumarDias(HOY, -12), identificado: "teléfono" },
    { canal: "Taller", detalle: "Taller de secado y curado", puntos: 50, fecha: sumarDias(HOY, -20), identificado: "carnet QR" },
  ];
  return base.sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export const INSIGNIAS: { familia: Genetica["familia"]; nombre: string }[] = [
  { familia: "Terrosa", nombre: "Raíz terrosa" },
  { familia: "Cítrica", nombre: "Explorador cítrico" },
  { familia: "Dulce", nombre: "Paladar dulce" },
  { familia: "Frutal", nombre: "Huerta frutal" },
  { familia: "Skunk", nombre: "Clásico skunk" },
];

export function pasaporte(s: Socio, retiros: Retiro[]) {
  const probadas = new Set(retirosDe(retiros, s.n).map((r) => r.gen));
  const sellos = GENETICAS.map((g) => ({ gen: g.id, probada: probadas.has(g.id) }));
  const insignias = INSIGNIAS.map((i) => {
    const deFamilia = GENETICAS.filter((g) => g.familia === i.familia && g.disponible);
    const ok = deFamilia.filter((g) => probadas.has(g.id)).length;
    return { ...i, total: deFamilia.length, ok, completa: ok >= deFamilia.length && deFamilia.length > 0 };
  });
  return { sellos, insignias, probadas: probadas.size };
}

export function resumenAnual(s: Socio, retiros: Retiro[]) {
  const p = perfilGustos(s, retiros);
  const r = seeded(s.n * 3 + 1);
  const meses = new Set(retirosDe(retiros, s.n).map((x) => x.fecha.slice(0, 7))).size;
  return {
    gramos: p.total,
    retiros: p.nRetiros,
    favorita: p.porGen[0]?.gen,
    familias: p.familias.length,
    talleres: 1 + Math.floor(r() * 3),
    meses,
    horario: p.horario,
    socioDesde: s.alta.slice(0, 4),
    frase: p.porGen[0] ? `Tu año tuvo gusto a ${GEN[p.porGen[0].gen].terp.toLowerCase()}` : "Tu primer año recién empieza",
  };
}

/* =========================================================================
   Votación de la próxima genética
   ========================================================================= */

export const VOTACION_ANTERIOR = {
  cierre: "2026-10-31",
  total: 76,
  resultados: [
    { nombre: "Purple Punch", votos: 41, color: GEN.purple.color },
    { nombre: "Lemon Haze", votos: 21, color: "#e8e05e" },
    { nombre: "Mango Kush", votos: 14, color: "#f2a35e" },
  ],
};

export interface Candidata {
  id: string;
  nombre: string;
  tipo: Genetica["tipo"];
  familia: Genetica["familia"];
  para: string;
  color: string;
  base: number;
}

export const VOTACION_CIERRE = "2026-12-15";
export const CANDIDATAS: Candidata[] = [
  { id: "lemon", nombre: "Lemon Haze", tipo: "Sativa", familia: "Cítrica", para: "Ánimo y foco de día", color: "#e8e05e", base: 18 },
  { id: "wedding", nombre: "Wedding Cake", tipo: "Híbrida", familia: "Dulce", para: "Calma y descanso", color: "#f28ab8", base: 22 },
  { id: "mango", nombre: "Mango Kush", tipo: "Índica", familia: "Frutal", para: "Dolor y apetito", color: "#f2a35e", base: 13 },
  { id: "cbd", nombre: "Una CBD 1:1", tipo: "Híbrida", familia: "Terrosa", para: "Dolor con poco efecto psicoactivo", color: "#5ec8e8", base: 17 },
];

/* =========================================================================
   Comunidad, aliados y talleres
   ========================================================================= */

export const ALIADOS = [
  { id: "kine", nombre: "Consultorio de kinesiología", rubro: "Salud", beneficio: "15% en sesiones", usos: 12, color: "var(--celeste)" },
  { id: "yoga", nombre: "Estudio de yoga del barrio", rubro: "Bienestar", beneficio: "Primera clase sin cargo", usos: 21, color: "var(--violeta)" },
  { id: "almacen", nombre: "Almacén natural", rubro: "Gastronomía", beneficio: "10% los martes", usos: 34, color: "var(--warn)" },
  { id: "grow", nombre: "Growshop Holistic", rubro: "Cultivo", beneficio: "Puntos x2 en Línea Pro", usos: 58, color: "var(--verde)" },
  { id: "masajes", nombre: "Espacio de masajes", rubro: "Terapias", beneficio: "2x1 los jueves", usos: 9, color: "var(--rosa)" },
];

export interface Post {
  id: string;
  socio: number;
  tipo: "Cultivo casero" | "Receta" | "Experiencia";
  texto: string;
  likes: number;
  estado: "Publicado" | "Pendiente";
  color: string;
  alerta?: string;
}

export const MURO: Post[] = [
  { id: "P1", socio: 1090, tipo: "Cultivo casero", texto: "Mi primera Northern en el balcón con Línea Pro. Semana 5 de flora y ya huele a dulce.", likes: 24, estado: "Publicado", color: GEN.northern.color },
  { id: "P2", socio: 1117, tipo: "Receta", texto: "Infusión de manzanilla, cedrón y miel para después de cenar. Simple y rica.", likes: 17, estado: "Publicado", color: "var(--warn)" },
  { id: "P3", socio: 1110, tipo: "Experiencia", texto: "El taller de secado me cambió el curado: frascos al 62% y paciencia.", likes: 31, estado: "Publicado", color: GEN.bluedream.color },
  { id: "P4", socio: 1078, tipo: "Cultivo casero", texto: "Dos plantas en maceta de 20 L con Race. ¿Les parece que ya está para cambiar a flora?", likes: 0, estado: "Pendiente", color: GEN.amnesia.color },
  { id: "P5", socio: 1144, tipo: "Experiencia", texto: "Tengo esquejes de sobra, si alguien quiere le vendo.", likes: 0, estado: "Pendiente", color: "var(--crit)", alerta: "Ofrece vender: el reglamento no lo permite" },
];

export const TALLERES = [
  { fecha: "2026-12-05", titulo: "Cultivo en casa con Línea Pro", cupos: 20, anotados: 14 },
  { fecha: "2026-12-12", titulo: "Charla: secado y curado", cupos: 30, anotados: 22 },
  { fecha: "2026-12-19", titulo: "Cata de fin de año para socios", cupos: 40, anotados: 31 },
];

/* =========================================================================
   Salud: diario de bienestar, estadísticas anónimas, médicos aliados
   ========================================================================= */

export interface EntradaDiario {
  id: string;
  socio: number;
  fecha: string;
  gen: GeneticaId;
  /** ¿Cómo le fue con su objetivo? 1 a 5 */
  objetivo: number;
  /** Descanso 1 a 5 */
  descanso: number;
  /** Dolor 0 a 10 */
  dolor: number;
  /** Ánimo 1 a 5 */
  animo: number;
  nota?: string;
}

const NOTAS = ["Dormí de corrido", "Me desperté una vez", "Mejor que la semana pasada", "Tarde tranquila", "Algo de sequedad de boca", "Pude trabajar sin dolor", "Me costó arrancar a la mañana", ""];

export function diarioBase(s: Socio): EntradaDiario[] {
  const r = seeded(s.n * 31 + 7);
  const k = s.destacado ? 10 : 4 + Math.floor(r() * 5);
  const out: EntradaDiario[] = [];
  for (let i = 0; i < k; i++) {
    const gen = s.fav[i % s.fav.length];
    const match = GEN[gen].objetivos.includes(s.objetivo);
    const tendencia = (k - i) * 0.04;
    const v = clamp(Math.round(2.9 + (match ? 0.9 : 0) + tendencia + (r() - 0.5) * 1.6), 1, 5);
    out.push({
      id: `D${s.n}-${i}`,
      socio: s.n,
      fecha: sumarDias(HOY, -1 - i * 3 - Math.floor(r() * 2)),
      gen,
      objetivo: v,
      descanso: clamp(Math.round(s.objetivo === "Dormir mejor" ? v : 3 + (r() - 0.5) * 2), 1, 5),
      dolor: clamp(Math.round(s.objetivo === "Dolor crónico" ? 8 - v * 1.2 + (r() - 0.5) * 2 : 1 + r() * 3), 0, 10),
      animo: clamp(Math.round(s.objetivo === "Ánimo" || s.objetivo === "Ansiedad" ? v : 3 + (r() - 0.3) * 2), 1, 5),
      nota: NOTAS[Math.floor(r() * NOTAS.length)] || undefined,
    });
  }
  return out;
}

/** Estadísticas anónimas agregadas por objetivo y genética (solo con consentimiento). */
export function estadisticasBienestar(): { objetivo: Objetivo; gen: GeneticaId; n: number; mejora: number }[] {
  const r = seeded(4242);
  const out: { objetivo: Objetivo; gen: GeneticaId; n: number; mejora: number }[] = [];
  for (const o of OBJETIVOS) {
    for (const g of GENETICAS_DISPONIBLES) {
      const match = g.objetivos.includes(o);
      const n = match ? 18 + Math.floor(r() * 42) : Math.floor(r() * 14);
      const mejora = +(match ? 3.6 + r() * 0.9 : 2.3 + r() * 1.0).toFixed(1);
      out.push({ objetivo: o, gen: g.id, n, mejora });
    }
  }
  return out;
}

/** Mínimo de registros para mostrar un grupo (anonimato). */
export const K_ANONIMATO = 5;

export const MEDICOS = [
  { id: "m1", nombre: "Dra. Inés C.", especialidad: "Clínica médica y cannabis medicinal", modalidad: "Teleconsulta", proximo: "Lun 30/11 · 10:30", zona: "CABA", socios: 23 },
  { id: "m2", nombre: "Dr. Ramiro T.", especialidad: "Medicina del dolor", modalidad: "Presencial", proximo: "Mar 1/12 · 17:00", zona: "Zona norte", socios: 17 },
  { id: "m3", nombre: "Dra. Silvina O.", especialidad: "Salud mental", modalidad: "Teleconsulta", proximo: "Jue 3/12 · 09:00", zona: "Online", socios: 11 },
  { id: "m4", nombre: "Dr. Hugo B.", especialidad: "Geriatría", modalidad: "Presencial y domicilio", proximo: "Vie 4/12 · 11:00", zona: "Zona oeste", socios: 8 },
];

export const MEDICACIONES = [
  { id: "sedantes", nombre: "Ansiolíticos o sedantes", aviso: "Pueden sumar somnolencia. Consultá con tu médico antes de combinarlos." },
  { id: "anticoag", nombre: "Anticoagulantes", aviso: "Es una combinación que conviene revisar con tu médico." },
  { id: "antidep", nombre: "Antidepresivos", aviso: "Conviene que tu médico sepa que usás cannabis para ajustar el seguimiento." },
  { id: "antiepi", nombre: "Antiepilépticos", aviso: "Consultá con tu médico: puede querer revisar las dosis." },
  { id: "presion", nombre: "Medicación para la presión", aviso: "Puede haber cambios de presión. Consultalo con tu médico." },
  { id: "analg", nombre: "Analgésicos comunes", aviso: "" },
];

export const PASOS_PRINCIPIANTE = [
  { t: "Hablá con tu médico", d: "Él define qué y cuánto. El club registra y acompaña." },
  { t: "Empezá de a poco", d: "Una sola genética por vez, en un momento tranquilo y en casa." },
  { t: "Esperá y observá", d: "Anotá en el diario cómo te sentiste. No repitas enseguida." },
  { t: "Revisá tu diario", d: "A las dos semanas vas a ver qué te funciona mejor." },
  { t: "Consultá cuando dudes", d: "El equipo te responde y te deriva a la red de médicos." },
];

/* =========================================================================
   Reservas con turno (app del socio)
   ========================================================================= */

export const DIAS_RESERVA = [
  { id: "hoy", label: "Hoy", sub: "sáb 28/11", fecha: HOY },
  { id: "lun", label: "Lunes", sub: "lun 30/11", fecha: "2026-11-30" },
];

export function franjas(dia: string): { id: string; label: string; cupo: number; ocupados: number }[] {
  const horas = dia === HOY ? [17, 18, 19] : [11, 12, 15, 16, 17, 18, 19];
  const r = seeded(dia === HOY ? 28 : 30);
  return horas.map((h, i) => {
    const cupo = 8;
    const ocupados = dia === HOY && i === 0 ? 8 : Math.floor(r() * 8);
    return { id: `${dia}-${h}`, label: `${h}:00 a ${h + 1}:00`, cupo, ocupados };
  });
}

/* =========================================================================
   Comunicación
   ========================================================================= */

export type Canal = "WhatsApp" | "Instagram" | "Mail";

export interface Mensaje {
  de: "socio" | "equipo" | "asistente";
  texto: string;
  hora: string;
  audio?: string;
}

export interface Conversacion {
  id: string;
  canal: Canal;
  socio: number;
  tema: "reprocann" | "stock" | "cuota" | "cuidador" | "cupo" | "derivada";
  estado: "Nueva" | "Derivada" | "Respondida";
  mensajes: Mensaje[];
}

export const BANDEJA_INICIAL: Conversacion[] = [
  { id: "C1", canal: "WhatsApp", socio: 1041, tema: "reprocann", estado: "Nueva", mensajes: [{ de: "socio", texto: "Hola! Me vence el REPROCANN en unos días, ¿qué tengo que hacer?", hora: "16:58" }] },
  { id: "C2", canal: "Instagram", socio: 1057, tema: "stock", estado: "Nueva", mensajes: [{ de: "socio", texto: "¿Siguen teniendo Blue Dream? La última vez me encantó", hora: "16:31" }] },
  { id: "C3", canal: "WhatsApp", socio: 1123, tema: "cuidador", estado: "Nueva", mensajes: [{ de: "socio", texto: "Mensaje de voz", hora: "15:47", audio: "0:24" }] },
  { id: "C4", canal: "Mail", socio: 1084, tema: "cuota", estado: "Nueva", mensajes: [{ de: "socio", texto: "Buenas tardes. Quiero regularizar la cuota, ¿puedo pagar los dos meses en partes?", hora: "14:12" }] },
  { id: "C5", canal: "WhatsApp", socio: 1062, tema: "cupo", estado: "Respondida", mensajes: [{ de: "socio", texto: "¿Puedo retirar 5 g más este mes?", hora: "11:20" }, { de: "asistente", texto: "Hola Diego, tu cupo de noviembre ya está completo (40 de 40 g). Se renueva el 1 de diciembre y ese día te aviso.", hora: "11:20" }] },
];

export const TRANSCRIPCION_ROSA = "Hola, soy Rosa. El viernes no voy a poder ir porque tengo kinesiología. ¿Puede ir mi hijo Pablo a retirar lo mío?";

export const PLANTILLAS_URGENCIA = [
  "Hoy la sede cierra a las 18 por un corte de luz programado. Las reservas de 18 a 20 pasan al lunes.",
  "Mañana no hay atención por el feriado. Reabrimos el lunes a las 11.",
  "Cambió el horario de los sábados: de 12 a 19.",
];

export const OPCIONES_ENCUESTA = [
  { id: "muy", label: "Muy bien", emoji: "😊" },
  { id: "bien", label: "Bien", emoji: "🙂" },
  { id: "mas", label: "Más o menos", emoji: "😐" },
  { id: "no", label: "No me sirvió", emoji: "🙁" },
] as const;

export function resultadosEncuesta(): Record<GeneticaId, Record<(typeof OPCIONES_ENCUESTA)[number]["id"], number>> {
  const r = seeded(9090);
  const out = {} as Record<GeneticaId, Record<(typeof OPCIONES_ENCUESTA)[number]["id"], number>>;
  for (const g of GENETICAS_DISPONIBLES) {
    out[g.id] = { muy: 18 + Math.floor(r() * 20), bien: 9 + Math.floor(r() * 10), mas: 2 + Math.floor(r() * 5), no: Math.floor(r() * 3) };
  }
  out.purple = { muy: 0, bien: 0, mas: 0, no: 0 };
  return out;
}

/* =========================================================================
   Notificaciones de la app del socio
   ========================================================================= */

export function notificacionesDe(s: Socio, stock: Record<GeneticaId, number>): { id: string; titulo: string; texto: string; cuando: string; tono: "ok" | "warn" | "crit" | "info" | "violeta" }[] {
  const out: { id: string; titulo: string; texto: string; cuando: string; tono: "ok" | "warn" | "crit" | "info" | "violeta" }[] = [];
  const d = dias(s.vence);
  if (s.cumple === HOY.slice(5)) out.push({ id: "cumple", titulo: "¡Feliz cumpleaños!", texto: "Te regalamos 100 Holistic Points y 10% en el growshop toda la semana.", cuando: "Hoy", tono: "violeta" });
  if (s.cuota !== "Al día") out.push({ id: "cuota", titulo: "Tenés la cuota pendiente", texto: `${s.cuota}. Pagala en un toque con MercadoPago.`, cuando: "Hoy", tono: s.cuota === "Debe 2 meses" ? "crit" : "warn" });
  if (d <= 60) out.push({ id: "reprocann", titulo: d < 0 ? "Tu REPROCANN venció" : `Tu REPROCANN vence en ${d} días`, texto: "Te dejamos el paso a paso y un médico de la red para renovar.", cuando: "Ayer", tono: d <= 7 ? "crit" : "warn" });
  const llego = s.fav.find((g) => g === "bluedream") ?? (stock.bluedream > 0 ? "bluedream" : undefined);
  if (llego) out.push({ id: "llego", titulo: `Llegó ${GEN[llego].nombre}`, texto: "Lote nuevo L-2611-BD, envasado el 24/11. Reservá antes de que se termine.", cuando: "24 nov", tono: "ok" });
  out.push({ id: "voto", titulo: "Votación abierta", texto: `Elegí la próxima genética del club. Cierra el ${fechaDiaMes(VOTACION_CIERRE)}.`, cuando: "22 nov", tono: "info" });
  out.push({ id: "purple", titulo: "Purple Punch entra en febrero", texto: "Ganó la votación anterior. Te avisamos cuando esté lista.", cuando: "2 nov", tono: "violeta" });
  out.push({ id: "taller", titulo: "Taller: cultivo en casa con Línea Pro", texto: `Sábado ${fechaDiaMes(TALLERES[0].fecha)} en la sede. Quedan ${TALLERES[0].cupos - TALLERES[0].anotados} lugares.`, cuando: "20 nov", tono: "info" });
  return out;
}

/* =========================================================================
   Varios
   ========================================================================= */

export const cuotaAdeudada = (s: Socio) => (s.cuota === "Debe 2 meses" ? 2 : s.cuota === "Debe 1 mes" ? 1 : 0) * CUOTA_MENSUAL;

/** Hash corto determinista para "firmas digitales" de ejemplo. */
export function firma(texto: string): string {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, "0");
}

export const primerNombre = (nombre: string) => nombre.split(" ")[0];

/* =========================================================================
   Asistente de WhatsApp 24 h (respuestas con datos reales del sistema)
   ========================================================================= */

export interface RespuestaAsistente {
  texto: string;
  intencion: string;
  datos?: string;
  derivar?: boolean;
}

const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const ALIAS_GEN: [RegExp, GeneticaId][] = [
  [/gorilla|glue/, "gorilla"],
  [/amnesia|haze/, "amnesia"],
  [/northern|lights/, "northern"],
  [/blue|dream/, "bluedream"],
  [/critical/, "critical"],
  [/purple|punch/, "purple"],
];

export function responderAsistente(entrada: string, s: Socio, stock: Record<GeneticaId, number>): RespuestaAsistente {
  const t = sinTildes(entrada);
  const nombre = primerNombre(s.nombre);
  const resto = Math.max(0, s.cupo - s.usado);
  const d = dias(s.vence);
  const hora = t.match(/\b(1[1-9])(?!\s*(g\b|gr|gramo|dias|de ))/);
  const pideHora = /(turno|reserv|a las|para las|\d\s*hs?\b)/.test(t) || /^\s*(a las )?\d{2}\s*(hs?)?\s*$/.test(t);

  if (/(hablar con|una persona|humano|queja|reclamo|problema|no me (anda|funciona)|urgente|me cobraron)/.test(t)) {
    return { texto: `Te entiendo, ${nombre}. Te paso con Iván T. del equipo, que ya tiene tu historial a la vista. Te responde en minutos dentro del horario de atención (hoy hasta las 20).`, intencion: "Derivado a una persona", datos: "Historial del socio", derivar: true };
  }
  if (/(dosis|cuanto (tengo que |deberia |puedo )?(fumo|fumar|tomo|tomar|uso|usar|consumo|consumir)|medicacion|medicamento|pastilla|efecto secundario|me hace mal|me cae mal|embaraz|interacc)/.test(t)) {
    return { texto: `Sobre dosis y salud lo mejor es que lo veas con tu médico: yo no puedo darte indicaciones. Si querés, te saco turno con un médico de la red (próximo: lun 30/11 10:30, teleconsulta).`, intencion: "Salud: deriva al médico", datos: "Red de médicos aliados" };
  }
  if (/(hijo|hija|cuidador|en mi lugar|puede ir|puede retirar|retirar por mi)/.test(t)) {
    return s.cuidador
      ? { texto: `Sí, ${nombre}: ${s.cuidador} está autorizado como tu cuidador y puede retirar dentro de tu cupo (te quedan ${resto} g). Que muestre su credencial en el celular.`, intencion: "Cuidador", datos: "Vínculo de cuidador" }
      : { texto: `Todavía no tenés un cuidador vinculado. Lo podés sumar desde la app en "Mis datos": recibe su propia credencial con permisos limitados.`, intencion: "Cuidador", datos: "Vínculo de cuidador" };
  }
  const gen = ALIAS_GEN.find(([re]) => re.test(t))?.[1];
  if (gen) {
    const g = GEN[gen];
    if (!g.disponible) return { texto: `${g.nombre} todavía no está: ${g.proxima} Si querés te aviso cuando llegue.`, intencion: "Stock", datos: "Genéticas próximas" };
    const st = stock[gen] ?? 0;
    return st > 0
      ? { texto: `Sí, hay ${st} g de ${g.nombre} (${g.tipo.toLowerCase()}, ${g.terp.toLowerCase()}). A vos te quedan ${resto} g de cupo este mes. ¿Te reservo para hoy? Decime un horario, por ejemplo «18».`, intencion: "Stock", datos: `Stock en vivo: ${st} g` }
      : { texto: `Ahora no hay ${g.nombre}. Te aviso apenas entre el próximo lote.`, intencion: "Stock", datos: "Stock en vivo" };
  }
  if (hora && pideHora) {
    const h = +hora[1];
    if (resto <= 0) return { texto: `Ya usaste todo tu cupo de noviembre, ${nombre}. Se renueva el 1 de diciembre y ese día te aviso.`, intencion: "Turno", datos: "Cupo del mes" };
    return { texto: `Listo, ${nombre}: te reservé el turno de ${h}:00 a ${h + 1}:00 ${h >= 17 ? "de hoy" : "del lunes 30/11"}. El QR quedó en tu app; mostralo en la sede y retirás en segundos.`, intencion: "Turno reservado", datos: "Agenda de turnos" };
  }
  if (/(cupo|me queda|quedan|cuanto puedo|cuantos gramos|gramos)/.test(t)) {
    return resto > 0
      ? { texto: `Te quedan ${resto} g de tu cupo de noviembre: usaste ${s.usado} de ${s.cupo} g. Se renueva el 1 de diciembre.`, intencion: "Cupo", datos: `Cupo: ${s.usado}/${s.cupo} g` }
      : { texto: `Este mes ya usaste tu cupo completo (${s.cupo} g). Se renueva el 1 de diciembre.`, intencion: "Cupo", datos: `Cupo: ${s.usado}/${s.cupo} g` };
  }
  if (/(reprocann|venc|renov|autorizacion)/.test(t)) {
    return { texto: d < 0 ? `Tu REPROCANN venció hace ${-d} días. Te mando el paso a paso para renovarlo y te saco turno con un médico de la red.` : `Tu REPROCANN vence el ${fechaCorta(s.vence)}, en ${d} días.${d <= 60 ? " Ya te mandé el paso a paso para renovarlo; si querés te saco turno con un médico de la red." : " Te aviso a los 60, 30 y 7 días."}`, intencion: "REPROCANN", datos: `Vence ${fechaCorta(s.vence)}` };
  }
  if (/(cuota|pag|debo|deuda|mercadopago|abono)/.test(t)) {
    return s.cuota === "Al día"
      ? { texto: `Estás al día con la cuota, ${nombre}. El próximo débito automático es el 10/12.`, intencion: "Cuota", datos: "Estado de cuota" }
      : { texto: `Tenés ${s.cuota.toLowerCase()} (${"$ " + cuotaAdeudada(s).toLocaleString("es-AR")}, precio de ejemplo). Te mando ahora el link de MercadoPago para pagar en un toque; apenas se acredita, quedás al día.`, intencion: "Cuota", datos: "Estado de cuota" };
  }
  if (/(turno|reserv|horario|abren|atienden|cierran|cuando puedo)/.test(t)) {
    const libres = franjas(HOY).filter((f) => f.cupo > f.ocupados).map((f) => f.label.split(" a ")[0]);
    return { texto: `La sede abre de lunes a sábado de 11 a 20. Hoy quedan turnos a las ${libres.join(", ")}. ¿Cuál te reservo?`, intencion: "Turnos", datos: "Agenda de turnos" };
  }
  if (/(stock|hay|tienen|disponible|genetica|flor|variedad)/.test(t)) {
    const lista = GENETICAS.filter((g) => g.disponible && (stock[g.id] ?? 0) > 0).map((g) => `${g.nombre} (${stock[g.id]} g)`).join(", ");
    return { texto: `Hoy hay: ${lista}. Purple Punch llega en febrero.`, intencion: "Stock", datos: "Stock en vivo" };
  }
  if (/(punto|nivel|beneficio)/.test(t)) {
    return { texto: `Tenés ${s.puntos.toLocaleString("es-AR")} Holistic Points y estás en nivel ${s.nivel}. Se suman solos con tus retiros y compras.`, intencion: "Puntos", datos: "Holistic Points" };
  }
  if (/^(hola|buen|que tal|hey)/.test(t)) {
    return { texto: `¡Hola ${nombre}! Soy el asistente del club. Preguntame por tu cupo, tu REPROCANN, la cuota, qué genéticas hay o pedime un turno.`, intencion: "Saludo" };
  }
  return { texto: `No estoy seguro de haberte entendido, ${nombre}. Para no hacerte perder tiempo, le paso tu mensaje a una persona del equipo.`, intencion: "No entendió: deriva", derivar: true };
}
