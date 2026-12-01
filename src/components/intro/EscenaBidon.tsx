"use client";
/* eslint-disable react-hooks/immutability -- en React Three Fiber se mutan objetos de three.js (luces, materiales, mallas) dentro de useFrame, fuera del ciclo de render de React. */

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ALTO_BIDON, Bidon, RECORTE_MARCA, opacidadBidon } from "./Bidon";
import { Camara, LucesNeon } from "./comun";
import type { Estado } from "./estado";

/** Entorno de estudio para los reflejos del plástico, generado en el momento (sin HDRI). */
function Estudio() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const s = new THREE.Scene();
    const panel = (color: string, intensidad: number, pos: [number, number, number], escala: [number, number], mirar = true) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensidad), side: THREE.DoubleSide }));
      m.position.set(...pos);
      m.scale.set(escala[0], escala[1], 1);
      if (mirar) m.lookAt(0, 0, 0);
      s.add(m);
    };
    panel("#ffffff", 2.2, [0, 4, 3], [8, 1.2]);
    panel("#ffffff", 1.4, [-4, 0.5, 2], [1, 5]);
    panel("#5dff9c", 3, [0, 0, -3], [2.2, 3.8]);
    panel("#a6ffcb", 0.9, [4, -1, 1], [1, 4]);
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(s, 0.02);
    scene.environment = rt.texture;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
    };
  }, [gl, scene]);
  return null;
}

/** Rectángulo del bidón dentro del <img data-bidon-destino> (la foto tiene márgenes transparentes). */
function destino(el: Element | null) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 8 || r.height < 8) return null;
  const [u0, v0, u1, v1] = RECORTE_MARCA;
  const izq = r.left + u0 * r.width;
  const der = r.left + u1 * r.width;
  const arriba = r.top + (1 - v1) * r.height;
  const abajo = r.top + (1 - v0) * r.height;
  return { cx: (izq + der) / 2, cy: (arriba + abajo) / 2, alto: abajo - arriba };
}

export type FotosBidon = { verde: string; celeste: string; rosa: string };
export const FOTOS_MARCA: FotosBidon = {
  verde: "/marca/race-verde-20l.webp",
  celeste: "/marca/race-celeste-20l.webp",
  rosa: "/marca/race-rosa-20l.webp",
};

export default function EscenaBidon({ S, fotos = FOTOS_MARCA }: { S: Estado; fotos?: FotosBidon }) {
  const bidon = useRef<THREE.Group>(null);
  const izq = useRef<THREE.Group>(null);
  const der = useRef<THREE.Group>(null);
  const barrido = useRef<THREE.SpotLight>(null);
  const contra = useRef<THREE.PointLight>(null);
  const clave = useRef<THREE.DirectionalLight>(null);
  const { camera, size, gl } = useThree();
  const plano = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
  const meta = useMemo(() => ({ pos: new THREE.Vector3(), escala: 1, hay: false }), []);

  useEffect(() => {
    gl.localClippingEnabled = true;
  }, [gl]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const b = bidon.current;
    if (!b) return;
    // Mientras cruza el portal, lo que está detrás del plano z = 0 no se ve
    plano.constant = S.recorte > 0.5 ? 0 : 1000;

    // Dónde tiene que aterrizar: el bidón de la etiqueta del Inicio
    const cam = camera as THREE.PerspectiveCamera;
    const halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z;
    const halfW = halfH * (size.width / size.height);
    const d = destino(document.querySelector("[data-bidon-destino]"));
    if (d) {
      meta.pos.set(((d.cx / size.width) * 2 - 1) * halfW, (-(d.cy / size.height) * 2 + 1) * halfH, 0);
      meta.escala = ((d.alto / size.height) * halfH * 2) / ALTO_BIDON;
      meta.hay = true;
    } else {
      // Sin destino visible (otra pantalla o celular): vuela hacia la cámara y se desvanece
      meta.pos.set(0, -0.2, 3.5);
      meta.escala = 1.2;
      meta.hay = false;
    }

    const f = S.vuelo;
    const arco = Math.sin(f * Math.PI) * 0.35;
    b.position.set(
      THREE.MathUtils.lerp(S.bx, meta.pos.x, f),
      THREE.MathUtils.lerp(S.by, meta.pos.y, f) + arco + Math.sin(t * 1.1) * 0.045 * (1 - f),
      THREE.MathUtils.lerp(S.bz, meta.pos.z, f) + arco * 0.6,
    );
    // Termina exactamente de frente para empalmar con la foto del panel
    b.rotation.set(THREE.MathUtils.lerp(S.brx, 0, f), THREE.MathUtils.lerp(S.bry, Math.PI * 2, f), Math.sin(f * Math.PI) * -0.18);
    b.scale.setScalar(THREE.MathUtils.lerp(S.bscale, meta.escala, f));
    opacidadBidon(b, meta.hay ? S.alfaBidon : Math.min(S.alfaBidon, 1 - Math.max(0, f - 0.6) / 0.4));

    // La línea completa: los otros dos bidones salen de atrás del principal y quedan en fila
    const cz = cam.position.z - S.bz;
    const sep = Math.min(1.9, Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cz * (size.width / size.height) * 0.64);
    ([[izq.current, -1], [der.current, 1]] as [THREE.Group | null, number][]).forEach(([g, k]) => {
      if (!g) return;
      g.visible = S.fila > 0.002 && f < 0.01;
      g.position.set(S.bx + k * sep * S.fila, S.by + Math.sin(t * 1.1 + k) * 0.03 * S.fila, S.bz - 0.45 * (1 - S.fila) - 0.2 * S.fila);
      g.rotation.set(S.brx, S.bry - k * 0.28 * S.fila + k * S.giroFila, 0);
      g.scale.setScalar(S.bscale * (0.92 + 0.08 * S.fila));
    });

    if (barrido.current) {
      barrido.current.position.set(S.barrido * 4.2, 1.2, 3.4);
      barrido.current.intensity = Math.max(0, 1 - Math.abs(S.barrido)) * 28 + S.fusion * 20;
      barrido.current.target = b;
    }
    if (contra.current) contra.current.intensity = S.neon * (1 - S.apertura) * 22;
    if (clave.current) clave.current.intensity = 1.2 * Math.max(Math.min(1, S.vortice * 2), f);
  });

  return (
    <>
      <Camara S={S} />
      <Estudio />
      <directionalLight ref={clave} position={[-2.5, 3, 4]} intensity={0} color="#f4fff7" />
      <pointLight ref={contra} position={[0, 0.4, -1.2]} color="#4dff92" distance={8} decay={1.4} />
      <spotLight ref={barrido} angle={0.45} penumbra={1} color="#ffffff" distance={12} decay={1.2} />
      <LucesNeon S={S} />
      <Bidon ref={bidon} foto={fotos.verde} planoRecorte={plano} />
      <Bidon ref={izq} foto={fotos.celeste} />
      <Bidon ref={der} foto={fotos.rosa} />
    </>
  );
}
