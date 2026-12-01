"use client";

// Mapa de envíos: la Argentina dibujada a mano en SVG (silueta simplificada,
// Malvinas incluidas, y un punto por capital de provincia; sin mapas ni teselas
// de terceros). Cada envío es una curva del depósito al destino: lo recorrido
// en trazo lleno y lo que falta en trazos que avanzan, como la línea de carrera.
// Estados con banderas: en camino azul; demorado roja si tiene un reclamo
// abierto y amarilla si ya se le avisó al cliente; entregado a cuadros. AMBA,
// que en el mapa del país es un punto, va ampliado en una lupa.

import { useId } from "react";
import { Bandera, type TipoBandera } from "@/components/carrera";
import { PEDIDOS_HOY, esAmba, type EstadoPedido } from "@/lib/data/logistica";
import { HOY, fechaDiaMes, sumarDias } from "@/lib/format";
import s from "./logistica.module.css";

type LonLat = readonly [number, number];
type Pt = readonly [number, number];

/* ---------- Proyección: equirectangular corregida a la latitud media (unos 37° S) ---------- */
const proy = ([lon, lat]: LonLat): Pt => [(lon + 74) * 8, (-lat - 21) * 10];
const camino = (pts: LonLat[]) => pts.map((p, i) => { const [x, y] = proy(p); return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; }).join("") + "Z";

/* ---------- Silueta (lon, lat), en sentido horario desde el trifinio con Chile y Bolivia ---------- */
const CONTINENTE: LonLat[] = [
  [-67.18, -22.82], [-66.75, -22.4], [-66.3, -21.95], [-65.75, -22.1], [-65.0, -22.1], [-64.6, -22.25], [-64.3, -22.55], [-63.95, -22.05],
  [-62.8, -22.0], [-62.65, -22.25], [-61.5, -23.3], [-60.3, -24.0], [-59.2, -24.7], [-58.2, -25.1], [-57.6, -25.35], [-57.85, -26.0],
  [-58.2, -26.6], [-58.6, -27.3], [-57.3, -27.45], [-56.3, -27.45], [-55.9, -27.35], [-55.4, -26.95], [-54.8, -26.4], [-54.6, -25.6],
  [-54.0, -25.6], [-53.85, -25.95], [-53.65, -26.25], [-53.8, -27.1], [-54.8, -27.55], [-55.7, -28.2], [-56.3, -28.9], [-57.1, -29.75],
  [-57.6, -30.2], [-57.9, -30.9], [-58.05, -31.5], [-58.2, -32.4], [-58.35, -33.1], [-58.45, -33.9], [-58.55, -34.2], [-58.4, -34.55],
  [-58.1, -34.75], [-57.6, -35.05], [-57.25, -35.4], [-57.35, -35.8], [-56.75, -36.35], [-56.95, -37.3], [-57.55, -38.05], [-58.75, -38.6],
  [-60.5, -38.95], [-61.9, -39.0], [-62.3, -38.8], [-62.2, -39.4], [-62.4, -40.2], [-62.3, -40.65], [-63.3, -41.15], [-64.9, -40.75],
  [-65.1, -41.6], [-64.95, -42.6], [-64.2, -42.25], [-63.6, -42.3], [-63.75, -42.85], [-64.5, -42.95], [-65.0, -43.3], [-65.3, -44.1],
  [-65.6, -45.0], [-66.6, -45.2], [-67.5, -45.85], [-67.55, -46.45], [-66.6, -47.0], [-65.75, -47.2], [-65.9, -47.85], [-67.1, -48.6],
  [-67.7, -49.3], [-68.4, -50.1], [-69.0, -50.8], [-69.2, -51.6], [-68.35, -52.35], [-69.5, -52.2], [-71.0, -52.05], [-72.3, -51.7],
  [-72.4, -50.7], [-73.3, -50.0], [-73.4, -49.2], [-72.6, -48.4], [-72.3, -47.4], [-71.9, -46.8], [-71.7, -45.8], [-71.4, -45.0],
  [-71.8, -44.3], [-71.3, -43.6], [-71.9, -43.2], [-71.7, -42.1], [-71.9, -41.0], [-71.6, -40.0], [-71.4, -39.1], [-70.9, -38.3],
  [-71.1, -37.3], [-70.6, -36.3], [-70.35, -35.2], [-69.95, -34.2], [-70.1, -33.2], [-70.0, -32.4], [-70.3, -31.2], [-69.9, -30.2],
  [-69.7, -29.2], [-68.95, -28.1], [-68.6, -27.0], [-68.4, -26.1], [-68.55, -25.1], [-68.25, -24.4], [-67.6, -23.6],
];
const FUEGO: LonLat[] = [
  [-68.62, -52.65], [-68.25, -53.1], [-67.75, -53.8], [-67.0, -54.15], [-66.4, -54.45], [-65.15, -54.65], [-65.6, -54.9], [-66.5, -55.0],
  [-67.3, -54.92], [-68.3, -54.85], [-68.62, -54.9],
];
const GRAN_MALVINA: LonLat[] = [[-61.3, -51.25], [-60.2, -51.3], [-59.7, -51.6], [-60.3, -52.1], [-61.1, -51.95], [-61.45, -51.6]];
const SOLEDAD: LonLat[] = [[-59.3, -51.35], [-58.0, -51.3], [-57.7, -51.6], [-58.3, -51.9], [-58.9, -52.3], [-59.6, -52.1], [-59.4, -51.7]];
const SILUETA = [CONTINENTE, FUEGO, GRAN_MALVINA, SOLEDAD].map(camino).join("");

/** Capitales de provincia y CABA: un punto cada una. */
const CAPITALES: Pt[] = ([
  [-58.38, -34.6], [-57.95, -34.92], [-64.18, -31.42], [-60.7, -31.63], [-60.52, -31.73], [-58.83, -27.47], [-58.98, -27.45], [-55.9, -27.37],
  [-58.18, -26.18], [-65.41, -24.79], [-65.3, -24.19], [-65.2, -26.82], [-64.26, -27.8], [-65.78, -28.47], [-66.85, -29.41], [-68.53, -31.54],
  [-68.84, -32.89], [-66.34, -33.3], [-64.29, -36.62], [-68.06, -38.95], [-63.0, -40.81], [-65.1, -43.3], [-69.22, -51.62], [-68.3, -54.8],
] as LonLat[]).map((p) => proy(p));

/** Ciudades con envíos o depósitos. */
const LUGAR: Record<string, LonLat> = {
  "Buenos Aires": [-58.38, -34.6], Córdoba: [-64.18, -31.42], Rosario: [-60.64, -32.95], Mendoza: [-68.84, -32.89], Neuquén: [-68.06, -38.95],
  Salta: [-65.41, -24.79], "Bahía Blanca": [-62.27, -38.72], Ushuaia: [-68.3, -54.8], "San Juan": [-68.53, -31.54], "Mar del Plata": [-57.55, -38.0],
};

type Origen = "central" | "cordoba" | "rosario" | "mendoza";
const DEPOSITOS: Record<Origen, { lugar: string; rotulo: string }> = {
  central: { lugar: "Buenos Aires", rotulo: "CENTRAL" },
  cordoba: { lugar: "Córdoba", rotulo: "CBA" },
  rosario: { lugar: "Rosario", rotulo: "ROS" },
  mendoza: { lugar: "Mendoza", rotulo: "MZA" },
};

/* ---------- AMBA en la lupa: kilómetros desde el Obelisco (x este, y norte) ---------- */
const LUPA = { cx: 186, cy: 208, r: 44, k: 2.4, x0: -7, y0: 4 };
const enLupa = (x: number, y: number): Pt => [LUPA.cx + (x - LUPA.x0) * LUPA.k, LUPA.cy - (y - LUPA.y0) * LUPA.k];
const CENTRAL_KM = { x: -1, y: -4 };
const BARRIO_KM: Record<string, { x: number; y: number }> = {
  Recoleta: { x: -1.5, y: 2 }, Belgrano: { x: -5, y: 8.5 }, "Villa Urquiza": { x: -8, y: 7.5 }, Caballito: { x: -4.5, y: 0 }, Avellaneda: { x: 2.5, y: -5 },
  "Vicente López": { x: -7, y: 13 }, "San Telmo": { x: 0.5, y: -1.5 }, Flores: { x: -7.5, y: -1.5 }, Morón: { x: -19, y: -3 },
};
// El Río de la Plata del lado noreste de la costa
const RIO = [[-16, 30], [-14, 22], [-10, 17], [-6, 11.5], [-3, 6.5], [0, 2.5], [2, -0.5], [4, -3], [9, -10], [14, -15], [22, -22], [40, -22], [40, 30]]
  .map(([x, y], i) => { const [a, b] = enLupa(x, y); return `${i ? "L" : "M"}${a.toFixed(1)} ${b.toFixed(1)}`; }).join("") + "Z";

/* ---------- Envíos ---------- */

export interface EnvioMapa {
  id: string;
  destino: string;
  correo: string;
  estado: EstadoPedido;
  origen: Origen;
  /** Interior: ciudad de LUGAR. AMBA: barrio de BARRIO_KM. */
  amba: boolean;
  /** Parte del recorrido hecha (0 a 1). */
  avance: number;
  /** Pedido de días anteriores que sigue en viaje. */
  previo?: boolean;
  /** Llegada estimada o entrega, para la lista. */
  eta?: string;
}

const ORIGEN_REGION: Partial<Record<string, Origen>> = { Córdoba: "cordoba", Rosario: "rosario", Mendoza: "mendoza" };
const avanceDe = (id: string, estado: EstadoPedido) => {
  const n = Number(id.slice(-2));
  if (estado === "Entregado") return 1;
  if (estado === "Despachado") return 0.18;
  if (estado === "Demorado") return 0.5;
  if (estado === "En camino") return 0.5 + (n % 4) * 0.07;
  return 0;
};

/** Los pedidos de hoy, como envíos del mapa. */
export const ENVIOS_HOY: EnvioMapa[] = PEDIDOS_HOY.map((p) => ({
  id: p.id, destino: p.destino, correo: p.correo, estado: p.estado, amba: esAmba(p.region),
  origen: ORIGEN_REGION[p.region] ?? "central", avance: avanceDe(p.id, p.estado),
}));

/** De ejemplo: pedidos de días anteriores que todavía están en viaje (no suman a los de hoy). */
export const EN_VIAJE: EnvioMapa[] = [
  { id: "W-58197", destino: "Ushuaia", correo: "Correo Argentino", estado: "En camino", origen: "central", amba: false, avance: 0.74, previo: true, eta: `llega el ${fechaDiaMes(sumarDias(HOY, 2))}` },
  { id: "W-58205", destino: "Salta", correo: "Andreani", estado: "En camino", origen: "central", amba: false, avance: 0.62, previo: true, eta: "llega mañana" },
  { id: "W-58209", destino: "Bahía Blanca", correo: "OCA", estado: "En camino", origen: "central", amba: false, avance: 0.55, previo: true, eta: "llega hoy" },
  { id: "W-58220", destino: "San Juan", correo: "Andreani", estado: "En camino", origen: "mendoza", amba: false, avance: 0.42, previo: true, eta: "llega hoy" },
  { id: "W-58214", destino: "Mar del Plata", correo: "OCA", estado: "Entregado", origen: "central", amba: false, avance: 1, previo: true, eta: "entregado hoy 10:48" },
];

/** Bandera de cada estado. Pendiente y preparando siguen en boxes: sin bandera. */
export function banderaDe(estado: EstadoPedido, reclamoAbierto: boolean): TipoBandera | null {
  if (estado === "Entregado") return "cuadros";
  if (estado === "En camino" || estado === "Despachado") return "azul";
  if (estado === "Demorado") return reclamoAbierto ? "roja" : "amarilla";
  return null;
}

/* ---------- Geometría de las curvas ---------- */

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const f1 = (n: number) => n.toFixed(1);

/** Curva cuadrática de A a B que se arquea hacia el oeste (tierra adentro). */
function control(a: Pt, b: Pt, curva = 0.16): Pt {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const largo = Math.hypot(dx, dy) || 1;
  let nx = -dy / largo;
  let ny = dx / largo;
  if (nx > 0) { nx = -nx; ny = -ny; }
  return [(a[0] + b[0]) / 2 + nx * largo * curva, (a[1] + b[1]) / 2 + ny * largo * curva];
}

/** Parte la curva en el avance: tramo hecho, tramo que falta y el punto del vehículo. */
function partir(a: Pt, c: Pt, b: Pt, t: number) {
  const p01 = lerp(a, c, t);
  const p12 = lerp(c, b, t);
  const m = lerp(p01, p12, t);
  return {
    hecho: `M${f1(a[0])} ${f1(a[1])}Q${f1(p01[0])} ${f1(p01[1])} ${f1(m[0])} ${f1(m[1])}`,
    falta: `M${f1(m[0])} ${f1(m[1])}Q${f1(p12[0])} ${f1(p12[1])} ${f1(b[0])} ${f1(b[1])}`,
    m,
  };
}

const COLOR_RUTA: Record<TipoBandera, string> = { azul: "var(--azul)", roja: "var(--roja)", amarilla: "#b88300", cuadros: "var(--fg)", verde: "var(--verde)" };

/** Bandera de carrera parada con el mástil en el punto. */
function BanderaEn({ p, tipo, size }: { p: Pt; tipo: TipoBandera; size: number }) {
  const k = size / 18;
  return (
    <g transform={`translate(${f1(p[0] - 3.2 * k)} ${f1(p[1] - 17 * k)})`} className={s.mapaBandera}>
      <Bandera tipo={tipo} size={size} />
    </g>
  );
}

function Ruta({ e, a, b, tipo, sel, atenuada, flag, curva }: { e: EnvioMapa; a: Pt; b: Pt; tipo: TipoBandera | null; sel: boolean; atenuada: boolean; flag: number; curva?: number }) {
  const c = control(a, b, curva);
  const { hecho, falta, m } = partir(a, c, b, Math.max(0.001, Math.min(0.999, e.avance)));
  const color = tipo ? COLOR_RUTA[tipo] : "var(--muted)";
  const ancho = sel ? 1.9 : 1.2;
  return (
    <g className={`${s.ruta} ${atenuada ? s.rutaAtenuada : ""}`}>
      {tipo === "cuadros" ? (
        <path d={`M${f1(a[0])} ${f1(a[1])}Q${f1(c[0])} ${f1(c[1])} ${f1(b[0])} ${f1(b[1])}`} fill="none" stroke={color} strokeWidth={ancho * 0.8} strokeOpacity=".7" />
      ) : (
        <>
          <path d={hecho} fill="none" stroke={color} strokeWidth={ancho} strokeLinecap="round" />
          <path d={falta} fill="none" stroke={color} strokeWidth={ancho} strokeDasharray="3 2.4" className={tipo === "azul" ? s.rutaViva : undefined} />
          <circle cx={f1(m[0])} cy={f1(m[1])} r={sel ? 2.4 : 1.9} fill={color} stroke="var(--panel)" strokeWidth=".8" />
        </>
      )}
      <circle cx={f1(b[0])} cy={f1(b[1])} r="1.6" fill="var(--panel)" stroke={color} strokeWidth="1" />
      {tipo && <BanderaEn p={tipo === "cuadros" ? b : m} tipo={tipo} size={flag} />}
    </g>
  );
}

/** Reparto local de un depósito regional: el destino está en la misma ciudad, la ruta es una vuelta. */
function Vuelta({ p, tipo, atenuada }: { p: Pt; tipo: TipoBandera | null; atenuada: boolean }) {
  const color = tipo ? COLOR_RUTA[tipo] : "var(--muted)";
  return (
    <g className={`${s.ruta} ${atenuada ? s.rutaAtenuada : ""}`}>
      <circle cx={f1(p[0])} cy={f1(p[1])} r="5.2" fill="none" stroke={color} strokeWidth="1.1" strokeDasharray="2.4 1.8" className={tipo === "azul" ? s.rutaViva : undefined} />
      {tipo && <BanderaEn p={[p[0] + 4.4, p[1] - 2.6]} tipo={tipo} size={10} />}
    </g>
  );
}

export function MapaEnvios({ envios, sel, reclamoAbierto, resumen }: {
  envios: EnvioMapa[];
  sel: string | null;
  reclamoAbierto: (id: string) => boolean;
  /** Texto para lectores de pantalla. */
  resumen: string;
}) {
  const interior = envios.filter((e) => !e.amba);
  const amba = envios.filter((e) => e.amba);
  const elegido = envios.find((e) => e.id === sel);
  const caba = proy(LUGAR["Buenos Aires"]);
  const haciaLupa = (() => {
    const dx = caba[0] - LUPA.cx;
    const dy = caba[1] - LUPA.cy;
    const d = Math.hypot(dx, dy);
    return [LUPA.cx + (dx / d) * LUPA.r, LUPA.cy + (dy / d) * LUPA.r] as const;
  })();
  const central = enLupa(CENTRAL_KM.x, CENTRAL_KM.y);
  const clip = `lupa-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg viewBox="0 0 232 348" className={s.mapaPais} role="img" aria-label={resumen}>
      <defs>
        <clipPath id={clip}><circle cx={LUPA.cx} cy={LUPA.cy} r={LUPA.r} /></clipPath>
      </defs>

      {/* El país */}
      <path d={SILUETA} fill="var(--panel-2)" stroke="var(--line-2)" strokeWidth=".9" strokeLinejoin="round" />
      {CAPITALES.map(([x, y], i) => <circle key={i} cx={f1(x)} cy={f1(y)} r="1.1" fill="var(--line-2)" />)}

      {/* Rutas troncales: el central repone los tres depósitos regionales */}
      {(["cordoba", "rosario", "mendoza"] as const).map((d) => {
        const a = caba;
        const b = proy(LUGAR[DEPOSITOS[d].lugar]);
        const c = control(a, b, 0.08);
        return <path key={d} d={`M${f1(a[0])} ${f1(a[1])}Q${f1(c[0])} ${f1(c[1])} ${f1(b[0])} ${f1(b[1])}`} fill="none" stroke="var(--etiqueta)" strokeOpacity=".22" strokeWidth="2.6" strokeLinecap="round" />;
      })}

      {/* Envíos al interior */}
      {interior.map((e) => {
        const tipo = banderaDe(e.estado, reclamoAbierto(e.id));
        const a = proy(LUGAR[DEPOSITOS[e.origen].lugar]);
        const b = proy(LUGAR[e.destino] ?? LUGAR["Buenos Aires"]);
        const atenuada = !!sel && sel !== e.id;
        if (e.origen !== "central" && DEPOSITOS[e.origen].lugar === e.destino) {
          // Pendiente o preparando en el depósito regional: queda en boxes, sin vuelta
          return tipo ? <Vuelta key={e.id} p={b} tipo={tipo} atenuada={atenuada} /> : null;
        }
        if (!tipo) return null;
        return <Ruta key={e.id} e={e} a={a} b={b} tipo={tipo} sel={sel === e.id} atenuada={atenuada} flag={sel === e.id ? 13 : 10} />;
      })}

      {/* Depósitos: cuadrados negros con la letra chica */}
      {(Object.keys(DEPOSITOS) as Origen[]).map((d) => {
        const [x, y] = proy(LUGAR[DEPOSITOS[d].lugar]);
        const enBoxes = interior.filter((e) => e.origen === d && !banderaDe(e.estado, false)).length;
        return (
          <g key={d}>
            <rect x={f1(x - 2.6)} y={f1(y - 2.6)} width="5.2" height="5.2" fill="var(--fg)" />
            {d !== "central" && (
              <text x={f1(d === "mendoza" ? x - 4.5 : x + 4.5)} y={f1(y + 2.2)} textAnchor={d === "mendoza" ? "end" : "start"} className={s.mapaRot}>
                {DEPOSITOS[d].rotulo}{enBoxes ? ` · ${enBoxes} en boxes` : ""}
              </text>
            )}
          </g>
        );
      })}

      {/* Nombres de los destinos del interior */}
      {interior.filter((e) => LUGAR[e.destino] && !(e.origen !== "central" && DEPOSITOS[e.origen].lugar === e.destino)).map((e) => {
        const [x, y] = proy(LUGAR[e.destino]);
        const izq = x < 60;
        return (
          <text key={`t-${e.id}`} x={f1(izq ? x + 4 : x - 4)} y={f1(y + 7.5)} textAnchor={izq ? "start" : "end"} className={`${s.mapaRot} ${sel && sel !== e.id ? s.rutaAtenuada : ""}`}>
            {sel === e.id ? `${e.id} · ` : ""}{e.destino}
          </text>
        );
      })}

      {/* La lupa de AMBA */}
      <circle cx={f1(caba[0])} cy={f1(caba[1])} r="4" fill="none" stroke="var(--fg)" strokeWidth=".7" />
      <line x1={f1(caba[0] + 2.8)} y1={f1(caba[1] + 2.8)} x2={f1(haciaLupa[0])} y2={f1(haciaLupa[1])} stroke="var(--fg)" strokeWidth=".6" strokeDasharray="1.6 1.4" />
      <g>
        <circle cx={LUPA.cx} cy={LUPA.cy} r={LUPA.r} fill="var(--panel-2)" />
        <g clipPath={`url(#${clip})`}>
          <path d={RIO} fill="var(--panel)" stroke="var(--line-2)" strokeWidth=".8" />
          {amba.map((e) => {
            const tipo = banderaDe(e.estado, reclamoAbierto(e.id));
            const km = BARRIO_KM[e.destino];
            if (!km) return null;
            const b = enLupa(km.x, km.y);
            const atenuada = !!sel && sel !== e.id;
            if (!tipo) {
              return <circle key={e.id} cx={f1(b[0])} cy={f1(b[1])} r="1.7" fill="var(--panel)" stroke="var(--muted)" strokeWidth=".9" className={atenuada ? s.rutaAtenuada : undefined} />;
            }
            return <Ruta key={e.id} e={e} a={central} b={b} tipo={tipo} sel={sel === e.id} atenuada={atenuada} flag={sel === e.id ? 10 : 8} curva={0.22} />;
          })}
          <rect x={f1(central[0] - 2.4)} y={f1(central[1] - 2.4)} width="4.8" height="4.8" fill="var(--fg)" />
        </g>
        <circle cx={LUPA.cx} cy={LUPA.cy} r={LUPA.r} fill="none" stroke="var(--fg)" strokeWidth="1.1" />
        <text x={LUPA.cx} y={LUPA.cy - LUPA.r - 3} textAnchor="middle" className={s.mapaRot}>AMBA · {amba.length} pedidos</text>
        {elegido?.amba && BARRIO_KM[elegido.destino] && (() => {
          const [x, y] = enLupa(BARRIO_KM[elegido.destino].x, BARRIO_KM[elegido.destino].y);
          return <text x={f1(x)} y={f1(y + 7)} textAnchor="middle" className={s.mapaRot}>{elegido.destino}</text>;
        })()}
        <text x={f1(central[0] + 4)} y={f1(central[1] + 6.5)} className={s.mapaRotChico}>Depósito</text>
      </g>
    </svg>
  );
}

/** Qué dice cada bandera en logística (el nombre genérico de la bandera azul no habla de envíos). */
const NOMBRE_ENVIO: Record<TipoBandera, string> = {
  azul: "Bandera azul: en camino",
  roja: "Bandera roja: demorado, con reclamo abierto",
  amarilla: "Bandera amarilla: demorado, el cliente ya está avisado",
  cuadros: "Bandera a cuadros: entregado",
  verde: "Bandera verde: en orden",
};

/** Bandera con el nombre de su estado de envío. */
export function BanderaEnvio({ tipo, size }: { tipo: TipoBandera; size: number }) {
  return (
    <span role="img" aria-label={NOMBRE_ENVIO[tipo]} style={{ display: "inline-flex", lineHeight: 0 }}>
      <Bandera tipo={tipo} size={size} />
    </span>
  );
}

/** Leyenda del mapa con las banderas. */
export function LeyendaMapa() {
  const items: { tipo: TipoBandera | null; texto: string }[] = [
    { tipo: "azul", texto: "En camino" },
    { tipo: "roja", texto: "Demorado con reclamo" },
    { tipo: "amarilla", texto: "Demorado, ya avisado" },
    { tipo: "cuadros", texto: "Entregado" },
    { tipo: null, texto: "En boxes: pendiente o preparando" },
  ];
  return (
    <div className={s.leyendaMapa}>
      {items.map((x) => (
        <span key={x.texto}>
          {x.tipo ? <span aria-hidden="true" style={{ display: "inline-flex", lineHeight: 0 }}><Bandera tipo={x.tipo} size={14} /></span> : <i className={s.boxes} aria-hidden="true" />}
          {x.texto}
        </span>
      ))}
      <span><i className={s.troncal} aria-hidden="true" />Reposición a depósitos</span>
    </div>
  );
}

/** Bandera o "en boxes" para la lista de envíos, con nombre accesible. */
export function EstadoEnvio({ estado, reclamoAbierto }: { estado: EstadoPedido; reclamoAbierto: boolean }) {
  const tipo = banderaDe(estado, reclamoAbierto);
  return (
    <span className={s.estado}>
      {tipo ? <BanderaEnvio tipo={tipo} size={16} /> : <i className={s.boxes} role="img" aria-label="En boxes: todavía no salió" />}
      <span>{estado}</span>
    </span>
  );
}
