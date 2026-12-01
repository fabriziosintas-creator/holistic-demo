"use client";

// Lienzo del bidón 3D de /fertilizantes: la etiqueta y el nivel siguen a la
// PART de la palanca. HDRI de estudio y sombra de contacto corta (verde
// etiqueta, no gris). Se carga solo en el cliente (next/dynamic, ssr: false).

import { ContactShadows, Environment } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { BidonModelo } from "./BidonModelo";
import type { Parte } from "./partes";

const HDRI = "/marca/hdri/estudio_1k.hdr";

export default function BidonParte3D({ parte, nivel, quieto, activo, onListo }: {
  parte: Parte;
  nivel: number;
  quieto: boolean;
  /** false cuando el lienzo está fuera de pantalla: deja de dibujar. */
  activo: boolean;
  onListo?: () => void;
}) {
  return (
    <Canvas
      dpr={[1, 1.6]}
      camera={{ position: [0, 0.32, 5.7], fov: 34 }}
      gl={{ antialias: true, alpha: true }}
      frameloop={!activo ? "never" : quieto ? "demand" : "always"}
    >
      <ambientLight intensity={0.3} />
      <directionalLight position={[3, 4, 3]} intensity={1.5} />
      <directionalLight position={[-3, 2, -2]} intensity={0.45} color="#cfe6d5" />
      <Suspense fallback={null}>
        <Environment files={HDRI} environmentIntensity={0.85} />
        <BidonModelo parte={parte} nivel={nivel} quieto={quieto} onListo={onListo} />
      </Suspense>
      <ContactShadows position={[0, -1.02, 0]} opacity={0.5} scale={4} blur={1.8} far={1.8} resolution={512} color="#0f2a1a" />
    </Canvas>
  );
}
