"use client";

// Logo 3D de Holistic, pasado del archivo "Logo-3D-Holistic-5-variantes.html".
// El wordmark HOLISTIC en Archivo expandida itálica 900, extruido en 16 capas que
// siguen al mouse. Es SVG con CSS (sin WebGL): pesa poco y se ve nítido a 40 px.
// Con "reducir movimiento" queda quieto y completo. Hasta que carga la fuente
// se muestra el logo plano (PNG), así nunca queda el hueco vacío.

import Image from "next/image";
import { useEffect, useId, useMemo, useRef, useState } from "react";

export type VarianteLogo = "resina" | "tricoma" | "etapas" | "brote" | "bidon" | "grafito" | "menta";

interface Variante { id: VarianteLogo; nombre: string; face: [string, string, string] | null; ex: [string, string] | null; edge: string; gloss: number }

const VARIANTES: Record<VarianteLogo, Variante> = {
  resina: { id: "resina", nombre: "Resina", face: ["#a6f0c4", "#5fd38d", "#2c9a5c"], ex: ["#1f7a47", "#07180f"], edge: "#eafff1", gloss: 0.28 },
  tricoma: { id: "tricoma", nombre: "Tricoma", face: ["#e4f7ec", "#9fe3bb", "#3fae6f"], ex: ["#1c6a40", "#06150d"], edge: "#ffffff", gloss: 0.18 },
  etapas: { id: "etapas", nombre: "Cuatro etapas", face: ["#ffffff", "#e3e8e5", "#aab5af"], ex: null, edge: "#ffffff", gloss: 0.35 },
  brote: { id: "brote", nombre: "Brote", face: ["#c7f5d9", "#7fdca4", "#3aa868"], ex: ["#1d6e42", "#07170e"], edge: "#eafff1", gloss: 0.22 },
  bidon: { id: "bidon", nombre: "Bidón", face: null, ex: ["#18382a", "#050c08"], edge: "#7fe0a8", gloss: 0.2 },
  // Sobrias (01/12): cara plateada con canto grafito como la carcasa del Controlador H y filo menta,
  // o el verde llevado a la menta del panel. Sin gotas.
  grafito: { id: "grafito", nombre: "Grafito y menta", face: ["#ffffff", "#dfe4e2", "#a9b2ae"], ex: ["#3a3f44", "#121417"], edge: "#96e4c0", gloss: 0.32 },
  menta: { id: "menta", nombre: "Menta sobria", face: ["#d4f6e6", "#96e4c0", "#5aa889"], ex: ["#1d4a38", "#07120d"], edge: "#eafff1", gloss: 0.22 },
};

interface Geo { x: number; w: number; ch: { x: number; w: number }[]; top: number; slant: number }

const NS = "http://www.w3.org/2000/svg";
const CAPAS = 16;

/** Mide el wordmark con la fuente ya cargada (posición de cada letra, alto de mayúscula). */
function medir(fam: string): Geo {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("style", "position:absolute;left:-9999px;top:0;width:1200px;height:200px");
  s.innerHTML = '<text class="hl3d-lt" x="0" y="100">HOLISTIC</text>';
  document.body.appendChild(s);
  const t = s.firstChild as SVGTextElement;
  const bb = t.getBBox();
  const ch: Geo["ch"] = [];
  for (let i = 0; i < 8; i++) {
    const e = t.getExtentOfChar(i);
    ch.push({ x: e.x, w: e.width });
  }
  s.remove();
  const c = document.createElement("canvas").getContext("2d");
  let cap = 72;
  if (c) {
    c.font = `italic 900 100px ${fam}`;
    try { (c as CanvasRenderingContext2D & { fontStretch: string }).fontStretch = "expanded"; } catch { /* navegador viejo */ }
    cap = c.measureText("H").actualBoundingBoxAscent || 72;
  }
  const top = 100 - cap;
  return { x: bb.x, w: bb.width, ch, top, slant: cap * Math.tan((12 * Math.PI) / 180) };
}

const mezclar = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
  const A = p(a);
  const B = p(b);
  return "#" + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, "0")).join("");
};

function hoja() {
  const L: [number, number][] = [[0, 1], [32, 0.82], [-32, 0.82], [64, 0.6], [-64, 0.6], [100, 0.32], [-100, 0.32]];
  return L.map(([a, s]) => {
    const l = 66 * s;
    const w = 11 * s;
    return `<path transform="rotate(${a})" d="M0 0C${w} ${-l * 0.3} ${w * 0.7} ${-l * 0.8} 0 ${-l}C${-w * 0.7} ${-l * 0.8} ${-w} ${-l * 0.3} 0 0Z"/>`;
  }).join("") + '<path d="M0 0L0 9" stroke-width="2.2" stroke-linecap="round"/>';
}

/** Márgenes del viewBox: arriba solo hace falta lugar para la hoja; abajo, para las gotas. */
function viewBox(v: Variante, m: Geo) {
  const cap = 100 - m.top;
  const arriba = v.id === "brote" ? 44 : 10;
  const abajo = v.id === "resina" ? 40 : 22;
  return [m.x - 14, m.top - arriba, m.w + 44, cap + arriba + abajo].map((n) => n.toFixed(1)).join(" ");
}

/** El SVG de cada variante, igual que en el archivo de propuestas. */
function construir(v: Variante, u: string, m: Geo): string {
  let semilla = 42;
  const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const gy = `gradientUnits="userSpaceOnUse" x1="0" y1="${m.top}" x2="0" y2="100"`;
  let d = `<text id="${u}t" class="hl3d-lt" x="0" y="100">HOLISTIC</text><clipPath id="${u}c"><text class="hl3d-lt" x="0" y="100">HOLISTIC</text></clipPath>`;
  if (v.face) d += `<linearGradient id="${u}f" ${gy}><stop offset="0" stop-color="${v.face[0]}"/><stop offset=".45" stop-color="${v.face[1]}"/><stop offset="1" stop-color="${v.face[2]}"/></linearGradient>`;
  d += `<filter id="${u}s" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>`;
  d += `<linearGradient id="${u}g" ${gy}><stop offset="0" stop-color="#fff" stop-opacity="${v.gloss}"/><stop offset=".38" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  const etapas = '<stop offset="0" stop-color="#5fd38d"/><stop offset=".25" stop-color="#4fb8e6"/><stop offset=".5" stop-color="#8f78ea"/><stop offset=".75" stop-color="#e06aa0"/><stop offset="1" stop-color="#5fd38d"/>';
  if (v.id === "etapas") d += `<linearGradient id="${u}r" gradientUnits="userSpaceOnUse" x1="${m.x}" y1="0" x2="${m.x + m.w * 0.9}" y2="0" spreadMethod="repeat">${etapas}<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="${(m.w * 0.9).toFixed(1)} 0" dur="9s" repeatCount="indefinite"/></linearGradient>`;
  if (v.id === "tricoma") d += `<filter id="${u}n"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="3"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .5"/></feComponentTransfer></filter><linearGradient id="${u}w" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  if (v.id === "brote") d += `<linearGradient id="${u}l" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#2c9a5c"/><stop offset="1" stop-color="#a6f0c4"/></linearGradient>`;

  // Sombra de contacto y extrusión (capas de atrás hacia adelante)
  let b = `<use href="#${u}t" fill="#000" opacity=".55" filter="url(#${u}s)" class="hl3d-sh"/>`;
  for (let k = CAPAS; k >= 1; k--) {
    const t = (k - 1) / (CAPAS - 1);
    const dentro = v.id === "etapas" || !v.ex
      ? `<use href="#${u}t" fill="#050706"/><use href="#${u}t" fill="url(#${u}r)" opacity="${(1 - t * 0.75).toFixed(2)}"/>`
      : `<use href="#${u}t" fill="${mezclar(v.ex[0], v.ex[1], t)}"/>`;
    b += `<g data-k="${k}">${dentro}</g>`;
  }
  if (v.id === "resina") {
    const D: [number, number, number, number][] = [[0, 0.3, 30, 10], [2, 0.62, 20, 9], [4, 0.44, 14, 8], [6, 0.52, 36, 10], [7, 0.46, 22, 9]];
    D.forEach(([i, f, L, w], j) => {
      const c = m.ch[i];
      const x = c.x + c.w * f - m.slant / 2 + 2;
      const del = `style="animation-delay:${-j * 1.7}s"`;
      const dp = `M${-w / 2} 0H${w / 2}V${L - w / 2}A${w / 2} ${w / 2} 0 0 1 ${-w / 2} ${L - w / 2}Z`;
      b += `<g transform="translate(${x.toFixed(1)} 93)"><path class="hl3d-drip" ${del} fill="#0f3a22" transform="translate(3 2)" d="${dp}"/><path class="hl3d-drip" ${del} fill="url(#${u}f)" d="${dp}"/><circle class="hl3d-drop" ${del} cx="0" cy="${L + 4}" r="${w * 0.42}" fill="#7fdca4"/><path d="M${-w / 2 + 1.6} 2V${L - w}" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round" class="hl3d-drip" ${del}/></g>`;
    });
  }
  // Cara de la letra
  if (v.id === "bidon") {
    let ola = `M${m.x - 260} 0`;
    for (let x = m.x - 260; x < m.x + m.w + 260; x += 60) ola += ` q30 ${Math.round((x - m.x) / 60) % 2 ? 9 : -9} 60 0`;
    ola += ` V160 H${m.x - 260}Z`;
    let burbujas = "";
    for (let i = 0; i < 22; i++) {
      const x = m.x + rnd() * m.w;
      const r = 0.8 + rnd() * 1.8;
      burbujas += `<circle class="hl3d-bub" cx="${x.toFixed(1)}" cy="${(96 - rnd() * 8).toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" style="animation-delay:${(-rnd() * 4).toFixed(2)}s"/>`;
    }
    b += `<use href="#${u}t" fill="#0c1511"/><g clip-path="url(#${u}c)"><g class="hl3d-level"><g class="hl3d-wave"><path d="${ola}" fill="#5fd38d" opacity=".95"><animate attributeName="fill" values="#5fd38d;#4fb8e6;#8f78ea;#e06aa0;#5fd38d" dur="20s" repeatCount="indefinite"/></path><path d="${ola}" transform="translate(30 3)" fill="#000" opacity=".18"/></g></g>${burbujas}<rect x="${m.x - 20}" y="${m.top - 10}" width="${m.w + 40}" height="120" fill="url(#${u}g)"/></g>`;
    b += `<use href="#${u}t" fill="none" stroke="${v.edge}" stroke-width="1.6" opacity=".9"/>`;
  } else {
    b += `<use href="#${u}t" fill="url(#${u}f)" stroke="${v.edge}" stroke-width="2.2" stroke-opacity=".85" paint-order="stroke"/>`;
    b += `<g clip-path="url(#${u}c)"><rect x="${m.x - 20}" y="${m.top - 10}" width="${m.w + 40}" height="120" fill="url(#${u}g)"/>`;
    if (v.id === "tricoma") {
      b += `<rect x="${m.x - 20}" y="${m.top - 10}" width="${m.w + 40}" height="120" filter="url(#${u}n)" opacity=".55"/>`;
      for (let i = 0; i < 70; i++) {
        const x = m.x + rnd() * m.w;
        const y = m.top + rnd() * (100 - m.top);
        const r = 0.5 + rnd() * 1.3;
        b += `<circle class="hl3d-tw" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" style="animation-delay:${(-rnd() * 3.2).toFixed(2)}s;animation-duration:${(2.4 + rnd() * 2).toFixed(2)}s"/>`;
      }
      b += `<rect class="hl3d-sweep" x="${m.x}" y="${m.top - 20}" width="70" height="140" fill="url(#${u}w)" transform="skewX(-15)"/>`;
    }
    if (v.id === "etapas") b += `<rect class="hl3d-sweep" x="${m.x}" y="${m.top - 20}" width="50" height="140" fill="#fff" opacity=".35" style="animation-duration:7s"/>`;
    b += "</g>";
  }
  if (v.id === "brote") {
    const c = m.ch[3];
    const x = c.x + c.w / 2 + m.slant / 2 + 1;
    b += `<g transform="translate(${x.toFixed(1)} ${(m.top - 4).toFixed(1)}) rotate(12)"><g class="hl3d-leaf"><g transform="translate(2.5 2.5)" fill="#07170e" stroke="#07170e">${hoja()}</g><g fill="url(#${u}l)" stroke="#5fd38d">${hoja()}</g></g></g>`;
  }
  b += `<text x="${m.x + m.w + 6}" y="${m.top + 10}" font-size="15" font-weight="600" fill="#dfe5e1" style="font-family:var(--f-mono)">®</text>`;
  return `<defs>${d}</defs>${b}`;
}

export function LogoHolistic3D({ variante = "resina", className }: { variante?: VarianteLogo; className?: string }) {
  const [geo, setGeo] = useState<Geo | null>(null);
  const uid = "hl" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const svg = useRef<SVGSVGElement>(null);
  const v = VARIANTES[variante];

  // Espera la fuente (Archivo itálica) y mide el wordmark
  useEffect(() => {
    let vivo = true;
    const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo-it").trim() || "Archivo";
    const primera = fam.split(",")[0].trim();
    Promise.race([document.fonts.load(`italic 900 100px ${primera}`), new Promise((r) => setTimeout(r, 2500))])
      .catch(() => undefined)
      .then(() => { if (vivo) setGeo(medir(fam)); });
    return () => { vivo = false; };
  }, []);

  const html = useMemo(() => (geo ? construir(v, uid, geo) : ""), [geo, v, uid]);

  // Las capas de la extrusión siguen al mouse (y giran solas, despacio)
  useEffect(() => {
    const el = svg.current;
    if (!el || !html) return;
    const capas = [...el.querySelectorAll<SVGGElement>("[data-k]")];
    const sombra = el.querySelector<SVGElement>(".hl3d-sh");
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)");
    let px = 0, py = 0, tx = 0, ty = 0, raf = 0;
    const mover = (e: PointerEvent) => {
      tx = (e.clientX / innerWidth - 0.5) * 2;
      ty = (e.clientY / innerHeight - 0.5) * 2;
    };
    const cuadro = (t: number) => {
      px += (tx - px) * 0.06;
      py += (ty - py) * 0.06;
      const ang = quieto.matches ? 0.95 : 0.95 + Math.sin(t * 0.0005) * 0.28 - px * 0.45 + py * 0.15;
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      for (const g of capas) {
        const k = Number(g.dataset.k);
        g.setAttribute("transform", `translate(${(dx * k * 1.1).toFixed(2)} ${(dy * k * 1.1).toFixed(2)})`);
      }
      sombra?.setAttribute("transform", `translate(${(dx * 22).toFixed(1)} ${(dy * 22 + 6).toFixed(1)})`);
      if (!quieto.matches) raf = requestAnimationFrame(cuadro);
    };
    addEventListener("pointermove", mover);
    raf = requestAnimationFrame(cuadro);
    return () => {
      removeEventListener("pointermove", mover);
      cancelAnimationFrame(raf);
    };
  }, [html]);

  if (!geo) {
    return <Image src="/marca/holistic-logo-blanco.png" alt="Holistic" width={206} height={42} preload className={className} />;
  }
  return (
    <svg
      ref={svg}
      className={`hl3d ${className ?? ""}`}
      viewBox={viewBox(v, geo)}
      role="img"
      aria-label={`Holistic, logo ${v.nombre}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
