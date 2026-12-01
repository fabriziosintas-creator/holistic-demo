"use client";
/* eslint-disable react-hooks/immutability -- en React Three Fiber se mutan objetos de three.js (luces, materiales, mallas) dentro de useFrame, fuera del ciclo de render de React. */

import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Estado } from "./estado";

export const PORTAL = { hw: 1.1, hh: 1.9 };
export const FOV = 35;

/** Distancia de cámara ajustada al formato (en celular se aleja para que entre el portal). */
export const distanciaCamara = (S: Estado, aspect: number) => S.camZ * Math.max(1, 0.72 / aspect);

/** Cámara compartida: los dos canvas leen el mismo estado → encuadre idéntico. */
export function Camara({ S }: { S: Estado }) {
  const { camera, size } = useThree();
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const pulso = 1 - S.vuelo;
    camera.position.set(
      S.camX + Math.sin(t * 0.7) * 0.025 * pulso,
      S.camY + Math.sin(t * 0.9 + 1.3) * 0.02 * pulso,
      distanciaCamara(S, size.width / size.height),
    );
    camera.lookAt(S.camX * 0.3, S.camY * 0.3, 0);
  });
  return null;
}

/** Tamaño actual del portal: late antes de abrirse y después se expande más allá de la pantalla. */
export function tamanoPortal(S: Estado, camera: THREE.Camera, aspect: number) {
  const cam = camera as THREE.PerspectiveCamera;
  const halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z;
  const halfW = halfH * aspect;
  const lleno = Math.max(halfW / PORTAL.hw, halfH / PORTAL.hh) * 1.25;
  const f = (1 + S.latido * 0.035) * (1 + (lleno - 1) * S.apertura);
  return { hw: PORTAL.hw * f, hh: PORTAL.hh * f };
}

/** Luz verde del neón sobre el bidón. */
export function LucesNeon({ S }: { S: Estado }) {
  const luces = useMemo(
    () => ({
      frente: new THREE.RectAreaLight("#5dff9c", 0, PORTAL.hw * 2, PORTAL.hh * 2),
      atras: new THREE.RectAreaLight("#5dff9c", 0, PORTAL.hw * 2, PORTAL.hh * 2),
      clave: new THREE.DirectionalLight("#d8ffe4", 0),
    }),
    [],
  );
  useFrame(() => {
    const k = S.neon * (1 - S.apertura);
    luces.frente.intensity = k * 4;
    luces.atras.intensity = k * 3;
    luces.clave.intensity = 0;
  });
  return (
    <>
      <primitive object={luces.frente} position={[0, 0, 0.05]} rotation={[0, Math.PI, 0]} />
      <primitive object={luces.atras} position={[0, 0, -0.05]} />
      <primitive object={luces.clave} position={[-3, 4, 3]} />
      <ambientLight intensity={0.04} />
    </>
  );
}
