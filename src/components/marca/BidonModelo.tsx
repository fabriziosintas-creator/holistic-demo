"use client";

// Bidón Race de 20 L controlado por la PART elegida (variante de
// marca2/Bidon3D, que gira solo y no se toca): mismo cuerpo de HDPE blanco
// mate, manija, tapa y etiqueta real recortada de la foto. Cuando cambia la
// PART, el bidón da una vuelta ("cambio de marcha"), la etiqueta cambia cuando
// queda de espaldas y el visor de nivel se llena como líquido con el color de
// la línea. Con `generico` lleva una etiqueta gris sin marca (comparador).

import { RoundedBox, useTexture } from "@react-three/drei";
import { useFrame, useThree, type ThreeElements } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RECORTE, GIRO_VIOLETA, PARCHE, dibujarParche, girarTono } from "./etiquetaRace";
import { PARTES, type Parte } from "./partes";

// Las tres fotos que existen (verde, celeste, rosa). La violeta se arma con la rosa.
const FOTOS_BIDON = ["/marca/race-verde-20l.webp", "/marca/race-celeste-20l.webp", "/marca/race-rosa-20l.webp"];
const ANCHO_ETQ = 1.24;
const ALTO_ETQ = (ANCHO_ETQ * RECORTE.h) / RECORTE.w;
const PLASTICO = "#f3f3ef";
const LIQ_GENERICO = "#b9a97a";
const GIRO = 0.95; // segundos de la vuelta al cambiar de PART

const suave = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const TEMP = new THREE.Color();

function recortar(t: THREE.Texture) {
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(RECORTE.w / RECORTE.W, RECORTE.h / RECORTE.H);
  t.offset.set(RECORTE.x / RECORTE.W, 1 - (RECORTE.y + RECORTE.h) / RECORTE.H);
  t.anisotropy = 8;
  t.needsUpdate = true;
}

/** Etiqueta de la PART 3: la rosa con el tono girado al violeta y el 3 marcado en la caja de cambios. */
function etiquetaVioleta(img: CanvasImageSource): THREE.CanvasTexture | null {
  const c = document.createElement("canvas");
  c.width = RECORTE.w;
  c.height = RECORTE.h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, -RECORTE.x, -RECORTE.y, RECORTE.W, RECORTE.H);
  const datos = ctx.getImageData(0, 0, RECORTE.w, RECORTE.h);
  girarTono(datos.data, GIRO_VIOLETA);
  ctx.putImageData(datos, 0, 0);
  // El blanco real de la etiqueta, al lado del 4, para tapar el círculo sin que se note.
  const [r, g, b] = ctx.getImageData(PARCHE.cuatro.x + 24 - RECORTE.x, PARCHE.cuatro.y - RECORTE.y, 1, 1).data;
  dibujarParche(ctx, RECORTE.x, RECORTE.y, `rgb(${r}, ${g}, ${b})`);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Etiqueta gris sin marca para el bidón genérico del comparador. */
function etiquetaGenerica(): THREE.CanvasTexture | null {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = Math.round((512 * RECORTE.h) / RECORTE.w);
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = PLASTICO;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#cfcdc4";
  ctx.beginPath();
  ctx.roundRect(12, 12, c.width - 24, c.height - 24, 18);
  ctx.fill();
  ctx.fillStyle = "#4b4c47";
  ctx.textAlign = "center";
  ctx.font = "800 italic 58px Archivo, Arial, sans-serif";
  ctx.fillText("GENÉRICO", c.width / 2, c.height / 2 + 4);
  ctx.font = "500 22px 'IBM Plex Mono', monospace";
  ctx.fillText("FERTILIZANTE · 20 L", c.width / 2, c.height / 2 + 48);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Props = Omit<ThreeElements["group"], "ref"> & {
  parte?: Parte;
  generico?: boolean;
  /** Nivel del visor, de 0 a 1. */
  nivel?: number;
  /** prefers-reduced-motion: sin vuelta ni vaivén, el cambio es directo. */
  quieto?: boolean;
  /** Vaivén lento cuando no hay cambio. */
  vaiven?: boolean;
  /** Giro de reposo sobre el eje vertical (radianes). */
  giroBase?: number;
  /** Se llama en el primer cuadro dibujado (para sacar la foto de abajo). */
  onListo?: () => void;
};

export function BidonModelo({ parte = 1, generico = false, nivel = 0.7, quieto = false, vaiven = true, giroBase = -0.38, onListo, ...grupo }: Props) {
  const violeta = useRef<THREE.Texture | null>(null);
  const texturas = useTexture(FOTOS_BIDON, (cargadas) => {
    const lista = [cargadas].flat();
    for (const t of lista) recortar(t);
    if (!generico && !violeta.current && lista[2]?.image) violeta.current = etiquetaVioleta(lista[2].image as CanvasImageSource);
  });
  const generica = useMemo(() => (generico ? etiquetaGenerica() : null), [generico]);
  useEffect(() => () => generica?.dispose(), [generica]);
  useEffect(() => () => {
    violeta.current?.dispose();
    violeta.current = null;
  }, []);

  // Con frameloop "demand" (movimiento reducido) hay que pedir un cuadro en cada cambio.
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
  }, [parte, nivel, invalidate]);

  const giro = useRef<THREE.Group>(null);
  const etiqueta = useRef<THREE.MeshStandardMaterial>(null);
  const liquido = useRef<THREE.Mesh>(null);
  const liquidoMat = useRef<THREE.MeshStandardMaterial>(null);
  const estado = useRef({ mostrada: 0 as 0 | Parte, hacia: 1 as Parte, inicio: -1, nivel: 0, color: PARTES[1].liquido, listo: false });

  useFrame(({ clock, invalidate: pedir }, dt) => {
    const g = giro.current;
    const m = etiqueta.current;
    const l = liquido.current;
    const lm = liquidoMat.current;
    if (!g || !m || !l || !lm) return;
    const e = estado.current;
    const t = clock.getElapsedTime();
    const mapaDe = (p: Parte): THREE.Texture => (generica ? generica : p === 3 ? violeta.current ?? texturas[2] : texturas[p === 1 ? 0 : p === 2 ? 1 : 2]);
    const colorDe = (p: Parte) => (generico ? LIQ_GENERICO : PARTES[p].liquido);

    // Primer cuadro: etiqueta y color sin vuelta.
    if (e.mostrada === 0) {
      e.mostrada = parte;
      e.hacia = parte;
      m.map = mapaDe(parte);
      m.needsUpdate = true;
      e.color = colorDe(parte);
      lm.color.set(e.color);
      e.nivel = quieto ? nivel : 0.08;
    } else if (e.inicio < 0 && e.mostrada !== parte) {
      e.inicio = t;
      e.hacia = parte;
    }

    // Cambio de marcha: vuelta completa; la etiqueta cambia de espaldas y aterriza con un rebote corto.
    let vuelta = 0;
    let salto = 0;
    if (e.inicio >= 0) {
      const k = quieto ? 1 : Math.min(1, (t - e.inicio) / GIRO);
      if (k >= 0.5 && e.mostrada !== e.hacia) {
        e.mostrada = e.hacia;
        m.map = mapaDe(e.hacia);
        m.needsUpdate = true;
        e.color = colorDe(e.hacia);
      }
      vuelta = suave(k) * Math.PI * 2;
      salto = Math.sin(k * Math.PI) * 0.09;
      if (k >= 1) e.inicio = -1;
    }
    g.rotation.y = giroBase + vuelta + (vaiven && !quieto ? Math.sin(t * 0.55) * 0.2 : 0);
    g.position.y = salto;

    // El visor se llena como líquido: el nivel y el color llegan suaves.
    const f = quieto ? 1 : 1 - Math.exp(-dt * 3);
    e.nivel += (nivel - e.nivel) * f;
    lm.color.lerp(TEMP.set(e.color), quieto ? 1 : 1 - Math.exp(-dt * 6));
    const n = Math.max(0.02, Math.min(1, e.nivel));
    l.scale.y = n;
    l.position.y = -0.74 + (1.48 * n) / 2;

    if (!e.listo) {
      e.listo = true;
      onListo?.();
    }
    // En modo "demand" se sigue pidiendo cuadros hasta que el líquido se asienta.
    if (quieto && Math.abs(nivel - e.nivel) > 0.001) pedir();
  });

  return (
    <group {...grupo}>
      <group ref={giro} rotation={[0, giroBase, 0]}>
        {/* Cuerpo: plástico blanco mate con un brillo bajo */}
        <RoundedBox args={[1.62, 1.92, 1.06]} radius={0.2} smoothness={6}>
          <meshPhysicalMaterial color={PLASTICO} roughness={0.55} sheen={0.2} sheenRoughness={0.8} sheenColor="#ffffff" clearcoat={0.06} />
        </RoundedBox>
        {/* Etiqueta pegada, laminada (un poco más brillante que el plástico) */}
        <mesh position={[0, -0.1, 0.532]}>
          <planeGeometry args={[ANCHO_ETQ, ALTO_ETQ]} />
          <meshStandardMaterial ref={etiqueta} map={generica ?? texturas[0]} roughness={0.32} />
        </mesh>
        {/* Visor de nivel en el costado: franja translúcida con el líquido adentro */}
        <mesh ref={liquido} position={[0.812, -0.3, 0.3]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.08, 1.48]} />
          <meshStandardMaterial ref={liquidoMat} color={PARTES[1].liquido} roughness={0.25} transparent opacity={0.88} />
        </mesh>
        <mesh position={[0.814, 0, 0.3]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.11, 1.56]} />
          <meshPhysicalMaterial color="#ffffff" transparent opacity={0.35} roughness={0.2} />
        </mesh>
        {/* Manija: arco sobre el lomo */}
        <mesh position={[0.14, 0.94, 0]}>
          <torusGeometry args={[0.32, 0.085, 16, 40, Math.PI]} />
          <meshPhysicalMaterial color={PLASTICO} roughness={0.55} />
        </mesh>
        {/* Pico y tapa a rosca */}
        <mesh position={[-0.5, 1.02, 0]}>
          <cylinderGeometry args={[0.19, 0.22, 0.14, 32]} />
          <meshPhysicalMaterial color={PLASTICO} roughness={0.55} />
        </mesh>
        <mesh position={[-0.5, 1.18, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 0.22, 36]} />
          <meshPhysicalMaterial color="#fbfbf8" roughness={0.45} />
        </mesh>
      </group>
    </group>
  );
}
