// Personajes por tipo de planta (de "Personajes-tipos-Holistic.html" y
// "PROMPT-personajes-cepas.md"). Cogollos con actitud stoner, estética de calco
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

/** Análisis de la referencia y prompt reutilizable para sumar más cepas con el mismo estilo. */
export const PROMPT_PERSONAJES = "# Prompt: personajes de cogollo con actitud (Holistic)\n\n## 1. Qué tiene la referencia (\"SATIVA\")\n\n**Concepto.** No es una mascota simpática: es un cogollo que está muy fumado y no le importa nada. Es un personaje \"stoner\" de estética street, de calco o de remera de growshop. La gracia está en la actitud y en el detalle, no en la ternura.\n\n**Silueta.**\n- Un cogollo cónico, como una llama, con la punta arriba y el cuerpo más ancho abajo. No es un círculo ni un óvalo prolijo.\n- El borde es irregular y abollado, armado por los mismos grumos del cogollo.\n- Le salen hojitas de azúcar finas y puntiagudas por arriba y por los costados, como pinches.\n- No tiene brazos, piernas ni accesorios. Es una cabeza-cogollo y nada más.\n\n**Textura (lo más importante).**\n- Toda la superficie está hecha de cientos de grumos chicos e irregulares, como brócoli o musgo, con forma de \"nube\" y no de círculos perfectos.\n- Cada grumo tiene tres tonos: verde oscuro en la base, verde medio y un brillo lima arriba a la izquierda. Entre los grumos hay grietas casi negras que le dan profundidad.\n- La luz viene de arriba a la izquierda y la sombra cae fuerte abajo a la derecha.\n- Hay pelitos (pistilos) naranjas sueltos y puntitos blancos de resina (tricomas).\n\n**Cara.**\n- La cara no es un sticker pegado encima: está tallada en la textura. Los párpados y las cejas son grumos del mismo cogollo.\n- **Ojos:** almendrados, amarillo-naranja (no blancos), con pupilas chiquitas y oscuras. El párpado superior es pesado y tapa entre el 30 y el 70% del ojo. Tienen ojeras marcadas y venitas rojas.\n- **Asimetría:** los dos ojos tienen distinto tamaño, altura e inclinación, y la mirada se pierde para un costado.\n- **Boca:** torcida, abierta para un solo lado, con mueca de \"jeje\" fumado o de desgano. El interior es violeta oscuro y tiene pocos dientes amarillentos, desparejos y chuecos (puede faltar alguno).\n- No tiene mejillas rosadas, ni brillitos en los ojos, ni sonrisa amplia. Nada de \"kawaii\".\n\n**Contorno.**\n- Tiene doble contorno: una línea interna casi negra y violácea (#1d0a26) y un aro grueso violeta (#7a2f93) alrededor de toda la figura, como un sticker troquelado.\n- El violeta es el único color fuerte fuera del verde y del amarillo de los ojos.\n\n**Lettering.**\n- La palabra (SATIVA) está armada con la misma textura de cogollo: las letras están rellenas de grumos verdes.\n- Las letras son gruesas, con bordes orgánicos y abollados. Tienen el mismo contorno oscuro, el aro violeta y una extrusión 3D oscura hacia abajo.\n- Alrededor hay \"migas\" de cogollo sueltas, como si se estuviera desarmando.\n- El cogollo se apoya detrás de las letras y la parte de abajo queda tapada por la palabra.\n\n**Paleta.** Verdes del #16300a al #e2fb9a, ojos del #ffe46b al #d9741a, pistilos #ff9a2e, boca #4a1257 y violetas #1d0a26, #7a2f93 y #b45cc9.\n\n## 2. Reglas para adaptar a cada tipo\n\n1. Siempre se mantienen la textura, el doble contorno violeta, los ojos amarillos con párpado pesado, la boca torcida con dientes feos y el lettering de cogollo.\n2. Cambian la **silueta** (según cómo es la planta real), el **matiz del verde** y la **expresión** (según el efecto).\n3. Cada personaje es una versión distinta, no un calco de la referencia: cambian la proporción, la posición de los ojos, el tipo de mueca y las hojas.\n\n| Tipo | Silueta | Verde | Expresión |\n|---|---|---|---|\n| Sativa | Alta, flaca, cola de zorro, punta larga | Lima brillante | Acelerado: ojos abiertos de más, pupilas chiquitas mirando a lados distintos, venitas, sonrisa torcida enorme |\n| Indica | Baja, rechoncha, densa, hojas violetas | Verde oscuro con violeta | Planchado: párpados al 70-75%, mirada hacia abajo, boca floja entreabierta, hilo de baba |\n| Ruderalis | Chica, salvaje, chueca, despeinada | Verde amarillento, pistilos marrones | Rústico pícaro: un ojo chico entrecerrado y el otro grande, sonrisa de costado con diente faltante |\n| Híbrida | Intermedia, cónica | Verde medio | Dos caras: un ojo despierto (sativa) y el otro caído (indica), media sonrisa canchera |\n\n## 3. Prompt para generador de imágenes (en inglés, rinde mejor)\n\n```\nCartoon mascot illustration of a single cannabis bud character, stoner attitude, NOT cute.\nThe bud is a tall flame-shaped cone made of hundreds of small irregular broccoli-like nugs,\neach nug shaded dark green / mid green / lime highlight, deep near-black crevices between nugs,\norange pistil hairs and tiny white trichome dots, thin spiky sugar leaves poking out of the\nsilhouette. Face carved into the bud texture: heavy drooping eyelids made of bud nugs,\nalmond-shaped yellow-orange eyes with tiny dark pupils, red veins and eye bags, asymmetric eyes,\ncrooked half-open mouth with dark purple inside and a few uneven yellowish teeth, lazy stoned smirk.\nNo arms, no props, no blush, no sparkles. Thick double outline: dark purple-black inner line and a\nfat violet (#7a2f93) sticker outline around the whole figure. Below, the word \"{WORD}\" in chunky\nbubbly letters filled with the same green bud texture, dark 3D extrusion, violet outline, small bud\ncrumbs flying around the letters, bud overlapping behind the lettering.\nVector streetwear sticker style, clean cel shading, light from top-left, flat pale background,\ncentered composition, high detail. {TYPE_LINE}\n```\n\n**Negativo:** `cute, kawaii, chibi, blush, sparkles in eyes, white eyes, big smile, arms, hands, gloves, sunglasses, crown, joint, smoke, 3D render, photo, realistic, gradient background, text errors, watermark`\n\n**{TYPE_LINE} para cada tipo:**\n- **Sativa:** `Tall skinny foxtail bud, bright lime green, wide-open bloodshot eyes with pinpoint pupils looking in different directions, big crooked manic grin.` · WORD = SATIVA\n- **Indica:** `Short fat dense round bud, dark green with purple sugar leaves, eyelids 75% closed, gaze down, slack open mouth with a drool string, couch-locked.` · WORD = INDICA\n- **Ruderalis:** `Small scrappy wild bud, yellowish green, messy leaves, one small squinting eye and one big eye, sly side smirk with a missing tooth.` · WORD = RUDERALIS\n- **Híbrida:** `Medium cone bud, mid green, one eye wide awake and the other eye drooping half closed, cocky half smile.` · WORD = HIBRIDA\n\n## 4. Cómo usarlo\n- **Midjourney:** prompt + `--ar 4:5 --style raw --no cute, kawaii, blush, arms` (el negativo va en `--no`).\n- **Ideogram / ChatGPT / Firefly:** pegá el prompt y el negativo. Ideogram es el que mejor respeta el texto de la palabra.\n- Para sumar una cepa puntual (Amnesia, OG Kush, etc.), dejá la base igual y cambiá solo `{TYPE_LINE}` (silueta, verde y expresión según su efecto) y `{WORD}`.\n";
