"use client";

// La góndola del growshop: los envases parados sobre estantes, con la sombra
// de contacto corta de algo apoyado, y el precio en la cenefa del estante como
// en cualquier local. La línea Race usa la foto real del bidón de 20 L; el
// resto son envases dibujados planos, con la ola de la etiqueta. Al agregar,
// el envase salta y el carrito cuenta. Precios y stock de ejemplo.

import Image, { type StaticImageData } from "next/image";
import { useId, useState, type CSSProperties } from "react";
import { CajaCambios, type Marcha } from "@/components/carrera";
import { Odometro } from "@/components/marca2/Instrumentos";
import { PROD } from "@/lib/data";
import { LINEA_INFO, skuId, tamTxt, type Sku } from "@/lib/data/marca";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { codigoSku } from "./codigos";
import bidonCeleste from "../../../public/marca/race-celeste-20l.webp";
import bidonRosa from "../../../public/marca/race-rosa-20l.webp";
import bidonVerde from "../../../public/marca/race-verde-20l.webp";
import g from "./growshop.module.css";

/* ---------- Qué va en cada estante ---------- */

const ESTANTES: { id: string; rotulo: string; sub: string; prods: string[] }[] = [
  { id: "race", rotulo: "Línea Race", sub: `${LINEA_INFO.Race.desc} · una parte por etapa, del 1 al 4`, prods: ["race-1", "race-2", "race-3a", "race-3b", "race-4"] },
  { id: "pro", rotulo: "Línea Pro", sub: LINEA_INFO.Pro.desc, prods: ["pro-enraizante", "pro-vegetativo", "pro-preflora", "pro-flora"] },
  { id: "elite", rotulo: "Elite y complementos", sub: `${LINEA_INFO.Elite.desc} · refuerzos para cualquier línea`, prods: ["elite-a", "elite-b", "bio", "cloner", "day0"] },
];

/** Las tres etiquetas que tenemos fotografiadas (bidón de 20 L real). */
const FOTO: Partial<Record<string, StaticImageData>> = { "race-1": bidonVerde, "race-2": bidonCeleste, "race-4": bidonRosa };
/** En qué PART del plan entra cada producto Race: la palanca en H de la etiqueta. */
const PART_RACE: Partial<Record<string, Marcha>> = { "race-1": 1, "race-2": 2, "race-3a": 3, "race-3b": 3, "race-4": 4 };
/** Luz de cada parte para la palanca chiquita (el número activo y la perilla). */
const COLOR_PART: Record<Marcha, string> = { 0: "#5e655e", 1: "#258a4e", 2: "#217fae", 3: "#7356d0", 4: "#c8447e" };

const TINTA = "#0b0d0c";
const PLASTICO = "#fbfbf9";
const BORDE = "#cfccc3";

/* ---------- Envases dibujados (no son fotos) ---------- */

/** Texto del dibujo con la voz de la marca: expandida, cursiva, negra. */
const display: CSSProperties = { fontFamily: "var(--f-display)", fontStyle: "italic", fontWeight: 900 };
const mono: CSSProperties = { fontFamily: "var(--f-mono)", fontWeight: 500, letterSpacing: ".08em" };

function useClip(prefijo: string) {
  return `${prefijo}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

/** Bidón Race dibujado (para las partes que no tenemos fotografiadas): mitad oscura con la S, ola del color abajo. */
function BidonDibujado({ color, parte, nombre }: { color: string; parte: string; nombre: string }) {
  const clip = useClip("bd");
  return (
    <svg viewBox="0 0 75 100" role="img" aria-label={`${nombre}: bidón de la línea Race, dibujo`}>
      <defs><clipPath id={clip}><rect x="11" y="40" width="53" height="38" rx="3" /></clipPath></defs>
      <rect x="9" y="1.5" width="15" height="9.5" rx="1.6" fill="#f3f2ee" stroke={BORDE} strokeWidth=".7" />
      <path d="M11.5 3.5v5.5M14.5 3.5v5.5M17.5 3.5v5.5M20.5 3.5v5.5" stroke="#dcd9d0" strokeWidth=".6" />
      <path d="M5 16Q5 10 11 10H64Q70 10 70 16V93Q70 99 64 99H11Q5 99 5 93Z" fill={PLASTICO} stroke={BORDE} strokeWidth=".8" />
      <rect x="29" y="14" width="24" height="9" rx="4.5" fill="var(--panel)" stroke="#d9d6cd" strokeWidth=".7" />
      {/* El volumen del plástico: el borde derecho apenas más oscuro, sin degradé */}
      <path d="M67.6 18V92" stroke="rgba(20,25,20,.06)" strokeWidth="2.2" />
      <rect x="11" y="40" width="53" height="38" rx="3" fill="#fff" stroke="#e3e0d8" strokeWidth=".6" />
      <g clipPath={`url(#${clip})`}>
        <path d="M11 40H35C30 50 40 60 33 78H11Z" fill={TINTA} />
        <path d="M11 66C22 59 31 71 43 64S58 58 64 62V78H11Z" fill={color} />
      </g>
      <text x="22.5" y="47.5" fill="#fff" fontSize="3.4" textAnchor="middle" style={mono}>PART</text>
      <text x="22.5" y="59" fill="#fff" fontSize="12" textAnchor="middle" style={display}>{parte}</text>
      <text x="50" y="47" fill={TINTA} fontSize="3.9" textAnchor="middle" style={display}>HOLISTIC</text>
      <text x="50" y="56" fill={TINTA} fontSize="8.4" textAnchor="middle" style={display}>RACE</text>
    </svg>
  );
}

/** Pote de los sólidos Pro: tapa del color de la línea, etiqueta con la ola. */
function Pote({ color, nombre, corto }: { color: string; nombre: string; corto: string }) {
  const clip = useClip("pt");
  const largo = corto.length > 7;
  return (
    <svg viewBox="0 0 80 74" role="img" aria-label={`${nombre}: pote de sólido soluble, dibujo`}>
      <defs><clipPath id={clip}><rect x="11" y="25" width="58" height="37" rx="2.5" /></clipPath></defs>
      <rect x="9" y="3" width="62" height="13.5" rx="2.5" fill={color} />
      <path d="M15 5.5v9M21 5.5v9M27 5.5v9M33 5.5v9M39 5.5v9M45 5.5v9M51 5.5v9M57 5.5v9M63 5.5v9" stroke="rgba(255,255,255,.22)" strokeWidth=".9" />
      <path d="M7 19Q7 15.5 10.5 15.5H69.5Q73 15.5 73 19V67Q73 72 68 72H12Q7 72 7 67Z" fill={PLASTICO} stroke={BORDE} strokeWidth=".8" />
      <path d="M70.6 19V68" stroke="rgba(20,25,20,.06)" strokeWidth="2.2" />
      <rect x="11" y="25" width="58" height="37" rx="2.5" fill="#fff" stroke="#e3e0d8" strokeWidth=".6" />
      <g clipPath={`url(#${clip})`}>
        <path d="M11 25H33C28 35 38 45 31 62H11Z" fill={TINTA} />
        <path d="M11 53C22 47 32 58 46 52S62 47 69 51V62H11Z" fill={color} />
      </g>
      <text x="21.5" y="44" fill="#fff" fontSize="10" textAnchor="middle" style={display}>PRO</text>
      <text x="51" y="32.5" fill={TINTA} fontSize="3.8" textAnchor="middle" style={display}>HOLISTIC</text>
      <text x="51" y="42" fill={TINTA} fontSize={largo ? 5.2 : 6.6} textAnchor="middle" style={display} textLength={largo ? 31 : undefined} lengthAdjust="spacingAndGlyphs">{corto}</text>
    </svg>
  );
}

/** Botella: Elite (cuerpo oscuro, tapa dorada) y complementos (blanca, tapa negra). */
function Botella({ cuerpo, tapa, acento, nombre, arriba, grande }: { cuerpo: string; tapa: string; acento: string; nombre: string; arriba: string; grande: string }) {
  const clip = useClip("bt");
  const claro = cuerpo === PLASTICO;
  return (
    <svg viewBox="0 0 40 100" role="img" aria-label={`${nombre}: botella, dibujo`}>
      <defs><clipPath id={clip}><rect x="8.5" y="38" width="23" height="45" rx="1.5" /></clipPath></defs>
      <rect x="13" y="1.5" width="14" height="10.5" rx="1.6" fill={tapa} />
      <path d="M15 12H25V17.5Q34 21.5 34 30V93Q34 98.5 29 98.5H11Q6 98.5 6 93V30Q6 21.5 15 17.5Z" fill={cuerpo} stroke={claro ? BORDE : "rgba(0,0,0,.4)"} strokeWidth=".8" />
      <path d="M31.6 30V92" stroke={claro ? "rgba(20,25,20,.06)" : "rgba(255,255,255,.08)"} strokeWidth="2" />
      <rect x="8.5" y="38" width="23" height="45" rx="1.5" fill="#fff" />
      <g clipPath={`url(#${clip})`}>
        <path d="M8.5 38H31.5V50C25 55 16 46 8.5 52Z" fill={acento} />
      </g>
      <text x="20" y="62" fill={TINTA} fontSize="4.2" textAnchor="middle" style={display}>{arriba}</text>
      <text x="20" y="76" fill={TINTA} fontSize={grande.length > 3 ? 6.4 : 11} textAnchor="middle" style={display} textLength={grande.length > 4 ? 20 : undefined} lengthAdjust="spacingAndGlyphs">{grande}</text>
    </svg>
  );
}

/** Altura del envase en la góndola (px) y ancho de su base para la sombra, según el tamaño elegido. */
function medidas(prodId: string, tam: number) {
  const p = PROD[prodId];
  const max = Math.max(...p.presentaciones.map((x) => x.tam));
  const escala = 0.66 + 0.34 * Math.sqrt(tam / max);
  if (FOTO[prodId]) return { alto: 140, base: 72 };
  if (p.linea === "Race") return { alto: Math.round(136 * escala), base: Math.round(136 * escala * 0.68) };
  if (p.linea === "Pro") return { alto: Math.round(92 * escala), base: Math.round(92 * escala * 0.92) };
  const alto = Math.round((prodId === "cloner" ? 100 : 132) * escala);
  return { alto, base: Math.round(alto * 0.3) };
}

function Envase({ prodId }: { prodId: string }) {
  const p = PROD[prodId];
  const foto = FOTO[prodId];
  if (foto) {
    return (
      <span className={g.foto}>
        <Image src={foto} alt={`${p.nombre}: bidón Holistic Race de 20 litros`} fill sizes="130px" placeholder="blur" style={{ objectFit: "contain", objectPosition: "50% 100%" }} />
      </span>
    );
  }
  if (p.linea === "Race") return <BidonDibujado color={p.color} parte={prodId === "race-3a" ? "3A" : "3B"} nombre={p.nombre} />;
  if (p.linea === "Pro") return <Pote color={p.color} nombre={p.nombre} corto={p.nombre.replace("Pro ", "").toUpperCase()} />;
  if (p.linea === "Elite") return <Botella cuerpo="#1b1e1c" tapa="var(--elite)" acento="var(--elite)" nombre={p.nombre} arriba="ELITE" grande={prodId === "elite-a" ? "A" : "B"} />;
  const grande = prodId === "day0" ? "DAY 0" : prodId === "bio" ? "BIO" : "CLONER";
  return <Botella cuerpo={PLASTICO} tapa="#2a2e2b" acento={p.color} nombre={p.nombre} arriba="HOLISTIC" grande={grande} />;
}

/* ---------- Un producto en el estante ---------- */

function Producto({ prodId, skus, onAgregar }: { prodId: string; skus: Sku[]; onAgregar: (texto: string) => void }) {
  const { carrito, agregarAlCarrito } = useStore();
  const p = PROD[prodId];
  const [tam, setTam] = useState(p.presentaciones[Math.min(1, p.presentaciones.length - 1)].tam);
  const [veces, setVeces] = useState(0);
  const pres = p.presentaciones.find((x) => x.tam === tam) ?? p.presentaciones[0];
  const stock = skus.find((x) => x.id === skuId(prodId, tam))?.stock ?? 0;
  const enCarrito = carrito.filter((i) => i.prodId === prodId && i.tam === tam).reduce((a, i) => a + i.unidades, 0);
  const parte = PART_RACE[prodId];
  const { alto, base } = medidas(prodId, tam);

  const agregar = () => {
    agregarAlCarrito([{ prodId, tam, precio: pres.precio, unidades: 1 }]);
    setVeces((v) => v + 1);
    onAgregar(`${p.nombre} ${tamTxt(prodId, tam)} al carrito: ya llevás ${enCarrito + 1}.`);
  };

  return (
    <article className={g.prod} aria-label={`${p.nombre} ${tamTxt(prodId, tam)}`}>
      <div className={g.prodLugar}>
        <span className={`${g.envase} ${veces ? (veces % 2 ? g.salta1 : g.salta2) : ""}`} style={{ height: alto }}>
          <Envase prodId={prodId} />
        </span>
        {veces > 0 && <span key={veces} className={g.mas1} aria-hidden="true">+1</span>}
      </div>
      <div className={g.tabla} aria-hidden="true">
        <span className={g.sombra} style={{ "--sombra": `${base}px` } as CSSProperties} />
      </div>
      <div className={g.cenefa} aria-hidden="true" />
      <div className={g.precio}>
        <div className={g.precioNom}>
          {p.nombre}
          <span className={g.precioDesc}>{p.descripcion}</span>
        </div>
        <div className={g.tams} role="group" aria-label={`Presentación de ${p.nombre}`}>
          {p.presentaciones.map((x) => (
            <button key={x.tam} type="button" className={`${g.tam} ${x.tam === tam ? g.tamOn : ""}`} aria-pressed={x.tam === tam} onClick={() => setTam(x.tam)}>
              {tamTxt(prodId, x.tam)}
            </button>
          ))}
        </div>
        <div className={g.precioMonto}>
          <b>{money(pres.precio)}</b>
          {/* La palanca de la etiqueta Race: en qué PART del plan entra */}
          {parte && (
            <span className={g.prodPart} style={{ "--verde": COLOR_PART[parte] } as CSSProperties}>
              <CajaCambios marcha={parte} size={30} />
            </span>
          )}
        </div>
        <div className={g.precioPie}>
          <span>{codigoSku(prodId, tam)}</span>
          <span className={stock <= 3 ? g.poco : undefined}>{stock ? `${stock} u.` : "sin stock"}</span>
        </div>
        <button type="button" className="btn green sm" disabled={stock <= 0} onClick={agregar}>Agregar</button>
        {enCarrito > 0 && <span className={g.enCarrito}>{enCarrito} en el carrito</span>}
      </div>
    </article>
  );
}

/* ---------- La góndola ---------- */

export function Gondola({ skus }: { skus: Sku[] }) {
  const { carrito } = useStore();
  const [aviso, setAviso] = useState("");
  const unidades = carrito.reduce((a, i) => a + i.unidades, 0);
  const total = carrito.reduce((a, i) => a + i.precio * i.unidades, 0);

  return (
    <section className={`etq ${g.gondola}`} aria-labelledby="gondola-titulo">
      <div className={g.gondolaHead}>
        <div>
          <span className="rotulo">Growshop · góndola</span>
          <h2 id="gondola-titulo">Lo que hay en el local</h2>
        </div>
        <a href="#carrito" className={g.resumen} aria-label={`Ir al carrito: ${unidades} ${unidades === 1 ? "envase" : "envases"}, ${money(total)}`}>
          Carrito
          <i aria-hidden="true" />
          <Odometro valor={unidades} className="numero" />
          <span aria-hidden="true">{unidades === 1 ? "envase" : "envases"}</span>
          <i aria-hidden="true" />
          <span aria-hidden="true">{money(total)}</span>
        </a>
      </div>
      <p className={g.oculto} aria-live="polite">{aviso}</p>
      {ESTANTES.map((e) => (
        <div key={e.id} className={g.estante}>
          <div className={g.estanteRot}>
            <h3>{e.rotulo}</h3>
            <span>{e.sub}</span>
          </div>
          <div className={g.fila}>
            {e.prods.map((id) => <Producto key={id} prodId={id} skus={skus} onAgregar={setAviso} />)}
          </div>
        </div>
      ))}
      <div className={g.gondolaPie}>
        <span>Precios y stock de ejemplo · el stock es el mismo en la web, MercadoLibre, el local y WhatsApp.</span>
        <span>Race 1, 2 y 4: foto del bidón real de 20 L. El resto, envases dibujados.</span>
      </div>
    </section>
  );
}
