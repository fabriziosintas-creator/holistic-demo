// Las cuatro "PART" de la Línea Race, como la caja de cambios impresa en la
// etiqueta del bidón: cada parte es una etapa del cultivo, un color de línea,
// un producto y una foto. Las semanas y dosis salen de planNutricion (datos de
// ejemplo de src/lib/data.ts), no se inventan acá.

import { planNutricion, type DosisSemana, type TipoCultivo } from "@/lib/data";
import { FOTOS, type Foto } from "@/lib/fotos";

export type Parte = 1 | 2 | 3 | 4;
export const LISTA_PARTES: Parte[] = [1, 2, 3, 4];

export type LineaParte = "verde" | "celeste" | "violeta" | "rosa";

export interface InfoParte {
  parte: Parte;
  linea: LineaParte;
  /** Color de la línea como variable CSS (cambia en las pantallas oscuras). */
  color: string;
  /** Color del líquido en el visor del bidón 3D. */
  liquido: string;
  nombre: string;
  /** Productos que definen la parte (los demás de la semana acompañan). */
  productos: string[];
  etapa: string;
  /** Foto de fondo y por qué: raíz, planta bajo LED, flor, tricomas de cerca. */
  foto: Foto;
  enfoque: string;
  zoom: number;
  /** Foto del bidón de 20 L de esa parte (la violeta sale de la rosa, ver etiquetasRace). */
  bidon: string;
}

export const PARTES: Record<Parte, InfoParte> = {
  1: {
    parte: 1, linea: "verde", color: "var(--verde)", liquido: "#4cb565", nombre: "Race 1", productos: ["race-1"], etapa: "Raíz y vegetativo",
    foto: FOTOS.raices, enfoque: "50% 55%", zoom: 1, bidon: "/marca/race-verde-20l.webp",
  },
  2: {
    parte: 2, linea: "celeste", color: "var(--celeste)", liquido: "#3aa7d8", nombre: "Race 2", productos: ["race-2"], etapa: "Vegetativo y preflora",
    foto: FOTOS.salaLed, enfoque: "50% 45%", zoom: 1, bidon: "/marca/race-celeste-20l.webp",
  },
  3: {
    parte: 3, linea: "violeta", color: "var(--violeta)", liquido: "#8a6ee0", nombre: "Race 3A + 3B", productos: ["race-3a", "race-3b"], etapa: "Floración",
    foto: FOTOS.tricomas, enfoque: "36% 30%", zoom: 1, bidon: "/marca/race-rosa-20l.webp",
  },
  4: {
    parte: 4, linea: "rosa", color: "var(--rosa)", liquido: "#e0609a", nombre: "Race 4", productos: ["race-4"], etapa: "Engorde final",
    // Misma flor, más cerca: en el engorde final lo que importa son los tricomas.
    foto: FOTOS.tricomas, enfoque: "38% 26%", zoom: 1.6, bidon: "/marca/race-rosa-20l.webp",
  },
};

/** En qué PART cae cada semana del plan Race. */
export function parteDeSemana(s: DosisSemana): Parte {
  if (s.etapa === "Enraizamiento" || s.etapa === "Vegetativo") return 1;
  if (s.etapa === "Preflora") return 2;
  if (s.etapa === "Floración") return s.productos.some((p) => p.id === "race-4") ? 4 : 3;
  return 4; // Final: Day 0 cierra el engorde
}

export interface DosisParte {
  id: string;
  min: number;
  max: number;
}

export interface ResumenParte {
  desde: number;
  hasta: number;
  /** Fracción del ciclo cumplida al terminar la parte (nivel del bidón). */
  avance: number;
  dosis: DosisParte[];
}

export interface PlanPorPartes {
  semanas: { semana: number; parte: Parte; etapa: string }[];
  total: number;
  partes: Record<Parte, ResumenParte>;
}

/** Plan Race semana a semana agrupado por PART, con el rango de dosis por litro de cada producto. */
export function planPorPartes(tipo: TipoCultivo): PlanPorPartes {
  const plan = planNutricion("Race", tipo);
  const total = plan.length;
  const semanas = plan.map((s) => ({ semana: s.semana, parte: parteDeSemana(s), etapa: s.etapa }));
  const partes = {} as Record<Parte, ResumenParte>;
  for (const p of LISTA_PARTES) {
    const delaParte = plan.filter((s) => parteDeSemana(s) === p);
    const rangos = new Map<string, DosisParte>();
    for (const s of delaParte) {
      for (const x of s.productos) {
        const r = rangos.get(x.id);
        if (r) {
          r.min = Math.min(r.min, x.dosis);
          r.max = Math.max(r.max, x.dosis);
        } else rangos.set(x.id, { id: x.id, min: x.dosis, max: x.dosis });
      }
    }
    const principales = PARTES[p].productos;
    const dosis = [...rangos.values()].sort((a, b) => Number(principales.includes(b.id)) - Number(principales.includes(a.id)));
    const desde = delaParte[0]?.semana ?? 1;
    const hasta = delaParte[delaParte.length - 1]?.semana ?? desde;
    partes[p] = { desde, hasta, avance: total ? hasta / total : 0, dosis };
  }
  return { semanas, total, partes };
}
