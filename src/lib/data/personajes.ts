// Personajes por tipo de planta (de "Personajes-tipos-Holistic.html"). Cogollos con actitud stoner, estética de calco
// de growshop. Las imágenes están en public/marca/personajes (PNG transparente).

import type { Genetica } from "@/lib/data";

export type TipoPlanta = "sativa" | "indica" | "ruderalis" | "hibrida";

export interface Personaje {
  id: TipoPlanta;
  nombre: string;
  /** Color de acento de la tarjeta */
  color: string;
  etiqueta: string;
  planta: string;
  efecto: string;
  personaje: string;
  /** Tipo de las genéticas del club que le corresponden (Ruderalis no tiene) */
  tipoGenetica: Genetica["tipo"] | null;
  imagen: string;
}

export const PERSONAJES: Personaje[] = [
  {
    id: "sativa", nombre: "Sativa", color: "#5cc8f0", etiqueta: "Cerebral",
    planta: "Planta alta y flaca, cogollos largos tipo cola de zorro, hoja fina.",
    efecto: "Subida de cabeza: euforia, ideas aceleradas, charla, creatividad. De día.",
    personaje: "El acelerado. Ojos abiertos de más con pupilas chiquitas, una ceja disparada y sonrisa torcida con los dientes al aire. No para de pensar.",
    tipoGenetica: "Sativa", imagen: "/marca/personajes/sativa.png",
  },
  {
    id: "indica", nombre: "Indica", color: "#9b7bff", etiqueta: "Corporal",
    planta: "Planta baja y compacta, cogollos gordos y densos, a veces con tonos violetas.",
    efecto: "Pesadez en el cuerpo, relajación muscular, sueño. De noche.",
    personaje: "El planchado. Párpados que se caen solos, mirada perdida hacia abajo, boca floja entreabierta con un hilo de baba. Ya no se levanta del sillón.",
    tipoGenetica: "Índica", imagen: "/marca/personajes/indica.png",
  },
  {
    id: "ruderalis", nombre: "Ruderalis", color: "#f0b93a", etiqueta: "Autofloreciente",
    planta: "Planta chica y salvaje de climas duros. Florece sola, sin depender de la luz. Base de las autoflorecientes.",
    efecto: "Poco THC por sí sola; aporta resistencia y ciclos cortos a los cruces.",
    personaje: "El rústico. Desprolijo, chueco, un ojo grande y uno chico, sonrisa de costado con un diente que falta. Se crió solo en la intemperie y lo sabe.",
    tipoGenetica: null, imagen: "/marca/personajes/ruderalis.png",
  },
  {
    id: "hibrida", nombre: "Híbrida", color: "#ff6fae", etiqueta: "Equilibrio",
    planta: "Cruce de sativa e indica. Tamaño y forma intermedios; según la genética tira más para un lado o para el otro.",
    efecto: "Mezcla de subida de cabeza y relajo corporal, en distintas proporciones.",
    personaje: "El de dos caras. Un ojo bien despierto y el otro cayéndose, una ceja arriba y otra abajo, media sonrisa canchera. Está arriba y tirado al mismo tiempo.",
    tipoGenetica: "Híbrida", imagen: "/marca/personajes/hibrida.png",
  },
];

/** El personaje de una genética del club según su tipo. */
export const personajeDeTipo = (tipo: Genetica["tipo"]) => PERSONAJES.find((p) => p.tipoGenetica === tipo) ?? PERSONAJES[3];
