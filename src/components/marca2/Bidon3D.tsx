"use client";

// Bidón Race de 20 L en 3D: cuerpo de plástico HDPE blanco mate, manija, tapa
// y la etiqueta real (recortada de la foto del bidón). Cada 4 s da un giro y,
// cuando queda de espaldas, cambia la etiqueta a la siguiente línea; el visor
// de nivel del costado se llena con el color de esa línea.
// Se carga solo en el cliente (next/dynamic con ssr: false).

import { ContactShadows, Environment, RoundedBox, useTexture } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

export const LINEAS_BIDON = [
  { src: "/marca/race-verde-20l.webp", color: "#4cb565" },
  { src: "/marca/race-celeste-20l.webp", color: "#3aa7d8" },
  { src: "/marca/race-rosa-20l.webp", color: "#e0609a" },
] as const;

const CICLO = 4; // segundos por etiqueta
const GIRO = 1.1; // segundos que dura el giro

// Recorte de la etiqueta dentro de la foto de 1086 x 1448 px (con un margen de plástico blanco).
const RECORTE = { x: 197, y: 507, w: 693, h: 561, W: 1086, H: 1448 };
const ANCHO_ETQ = 1.24;
const ALTO_ETQ = (ANCHO_ETQ * RECORTE.h) / RECORTE.w;

const suave = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

function Bidon({ quieto, onCambio }: { quieto: boolean; onCambio: (i: number) => void }) {
  // Al cargar: recorte de la etiqueta dentro de la foto y espacio de color.
  const texturas = useTexture(LINEAS_BIDON.map((l) => l.src), (cargadas) => {
    for (const t of [cargadas].flat()) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.repeat.set(RECORTE.w / RECORTE.W, RECORTE.h / RECORTE.H);
      t.offset.set(RECORTE.x / RECORTE.W, 1 - (RECORTE.y + RECORTE.h) / RECORTE.H);
      t.anisotropy = 8;
      t.needsUpdate = true;
    }
  });
  const grupo = useRef<THREE.Group>(null);
  const etiqueta = useRef<THREE.MeshStandardMaterial>(null);
  const liquido = useRef<THREE.Mesh>(null);
  const liquidoMat = useRef<THREE.MeshStandardMaterial>(null);
  const actual = useRef(0);

  useFrame(({ clock }) => {
    if (!grupo.current || !etiqueta.current || !liquido.current || !liquidoMat.current) return;
    const t = quieto ? 0 : clock.getElapsedTime();
    const fase = t % CICLO;
    // Giro completo al principio de cada ciclo; después, un vaivén lento.
    const giro = fase < GIRO ? suave(fase / GIRO) * Math.PI * 2 : 0;
    const vaiven = fase < GIRO ? 0 : Math.sin(((fase - GIRO) / (CICLO - GIRO)) * Math.PI * 2) * 0.32;
    grupo.current.rotation.y = -0.38 + giro + vaiven;
    grupo.current.position.y = Math.sin(t * 1.3) * 0.03;
    // La etiqueta cambia a mitad del giro, cuando el bidón está de espaldas.
    const i = quieto ? 0 : Math.floor((t + CICLO - GIRO / 2) / CICLO) % LINEAS_BIDON.length;
    if (i !== actual.current) {
      actual.current = i;
      etiqueta.current.map = texturas[i];
      etiqueta.current.needsUpdate = true;
      liquidoMat.current.color.set(LINEAS_BIDON[i].color);
      onCambio(i);
    }
    // El nivel sube después del giro, como si se llenara.
    const nivel = quieto ? 0.7 : fase < GIRO ? 0.18 : 0.18 + 0.62 * (1 - Math.pow(1 - Math.min(1, (fase - GIRO) / 2.2), 3));
    liquido.current.scale.y = nivel;
    liquido.current.position.y = -0.74 + (1.48 * nivel) / 2;
  });

  return (
    <group ref={grupo} rotation={[0, -0.38, 0]}>
      {/* Cuerpo: plástico blanco mate con un brillo bajo */}
      <RoundedBox args={[1.62, 1.92, 1.06]} radius={0.2} smoothness={6}>
        <meshPhysicalMaterial color="#f3f3ef" roughness={0.55} sheen={0.2} sheenRoughness={0.8} sheenColor="#ffffff" clearcoat={0.06} />
      </RoundedBox>
      {/* Etiqueta pegada, laminada (un poco más brillante que el plástico) */}
      <mesh position={[0, -0.1, 0.532]}>
        <planeGeometry args={[ANCHO_ETQ, ALTO_ETQ]} />
        <meshStandardMaterial ref={etiqueta} map={texturas[0]} roughness={0.32} />
      </mesh>
      {/* Visor de nivel en el costado: franja translúcida con el líquido adentro */}
      <mesh ref={liquido} position={[0.812, -0.3, 0.3]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.08, 1.48]} />
        <meshStandardMaterial ref={liquidoMat} color={LINEAS_BIDON[0].color} roughness={0.25} transparent opacity={0.85} />
      </mesh>
      <mesh position={[0.814, 0, 0.3]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.11, 1.56]} />
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.35} roughness={0.2} />
      </mesh>
      {/* Manija: arco sobre el lomo */}
      <mesh position={[0.14, 0.94, 0]}>
        <torusGeometry args={[0.32, 0.085, 16, 40, Math.PI]} />
        <meshPhysicalMaterial color="#f3f3ef" roughness={0.55} />
      </mesh>
      {/* Pico y tapa a rosca */}
      <mesh position={[-0.5, 1.02, 0]}>
        <cylinderGeometry args={[0.19, 0.22, 0.14, 32]} />
        <meshPhysicalMaterial color="#f3f3ef" roughness={0.55} />
      </mesh>
      <mesh position={[-0.5, 1.18, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.22, 36]} />
        <meshPhysicalMaterial color="#fbfbf8" roughness={0.45} />
      </mesh>
    </group>
  );
}

export default function Bidon3D({ quieto = false, hdri, onCambio }: { quieto?: boolean; hdri?: string; onCambio: (i: number) => void }) {
  return (
    <Canvas dpr={[1, 1.6]} camera={{ position: [0, 0.3, 5.9], fov: 34 }} gl={{ antialias: true, alpha: true }} frameloop={quieto ? "demand" : "always"}>
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 3]} intensity={1.6} />
      <directionalLight position={[-3, 2, -2]} intensity={0.5} color="#cfe6d5" />
      {hdri && <Environment files={hdri} environmentIntensity={0.85} />}
      <Bidon quieto={quieto} onCambio={onCambio} />
      <ContactShadows position={[0, -1.02, 0]} opacity={0.55} scale={4.2} blur={2.4} far={2} resolution={512} color="#000000" />
    </Canvas>
  );
}
