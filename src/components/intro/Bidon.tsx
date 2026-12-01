"use client";

import { forwardRef, useMemo } from "react";
import * as THREE from "three";
import { CONTORNO_RACE, type Contorno } from "./contornoRace";

/** Alto del bidón a escala 1 (unidades de la escena). */
export const ALTO_BIDON = 1.75;
/** Zona que ocupa el bidón dentro de las fotos de /marca (u0, v0, u1, v1; v desde abajo). */
export const RECORTE_MARCA: [number, number, number, number] = [0.0617, 0.0856, 0.9374, 0.9351];

/**
 * Bidón Race 20 L hecho a partir de la foto oficial: la silueta recortada se extruye
 * con bisel redondeado, la foto va en la cara frontal, los costados son plástico
 * blanco y la tapa es un cilindro estriado. Las tres variantes comparten silueta.
 */
export const Bidon = forwardRef<THREE.Group, {
  foto?: string;
  recorte?: [number, number, number, number];
  contorno?: Contorno;
  planoRecorte?: THREE.Plane;
}>(function Bidon({ foto = "/marca/race-verde-20l.webp", recorte = RECORTE_MARCA, contorno = CONTORNO_RACE, planoRecorte }, ref) {
  const p = useMemo(() => {
    const H = ALTO_BIDON;
    const W = H * contorno.aspect;
    const D = W * 0.5;
    const BEV = W * 0.07;
    const aXY = ([u, v]: number[]) => new THREE.Vector2((u - 0.5) * W, (v - 0.5) * H);

    const forma = new THREE.Shape(contorno.outer.map(aXY));
    for (const h of contorno.holes) forma.holes.push(new THREE.Path(h.map(aXY)));

    const geo = new THREE.ExtrudeGeometry(forma, {
      depth: D, bevelEnabled: true, bevelThickness: BEV, bevelSize: BEV * 0.55, bevelSegments: 8, curveSegments: 4,
    });
    geo.translate(0, 0, -D / 2);
    // UV con proyección frontal: la foto cae exacta sobre la cara
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const [u0, v0, u1, v1] = recorte;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / W + 0.5;
      const v = pos.getY(i) / H + 0.5;
      uv.setXY(i, u0 + u * (u1 - u0), v0 + v * (v1 - v0));
    }
    // cara trasera blanca, frontal con foto, costados de plástico
    const tapas = geo.groups[0];
    const mitad = tapas.count / 2;
    geo.clearGroups();
    geo.addGroup(0, mitad, 2);
    geo.addGroup(mitad, mitad, 0);
    geo.addGroup(tapas.count, Infinity, 1);
    geo.computeVertexNormals();

    const clip = planoRecorte ? [planoRecorte] : [];
    const tex = new THREE.TextureLoader().load(foto);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 16;
    const frente = new THREE.MeshPhysicalMaterial({
      map: tex, emissiveMap: tex, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.32,
      roughness: 0.38, clearcoat: 0.55, clearcoatRoughness: 0.22, clippingPlanes: clip, transparent: true,
    });
    const plastico = new THREE.MeshPhysicalMaterial({
      color: "#eeefeb", roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3,
      sheen: 0.5, sheenColor: new THREE.Color("#bfffd6"), clippingPlanes: clip, transparent: true,
    });

    const c = contorno.cap;
    const radio = c.r * W;
    const alto = (1 - c.vBase) * H;
    const tapa = new THREE.CylinderGeometry(radio, radio * 1.03, alto, 96, 1);
    const tp = tapa.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i);
      const z = tp.getZ(i);
      const k = 1 + Math.sin(Math.atan2(z, x) * 40) * 0.025;
      tp.setX(i, x * k);
      tp.setZ(i, z * k);
    }
    tapa.computeVertexNormals();
    const posTapa: [number, number, number] = [(c.u - 0.5) * W, (c.vBase - 0.5) * H + alto / 2, 0];
    return { geo, mats: [frente, plastico, plastico], tapa, posTapa, plastico };
  }, [foto, recorte, contorno, planoRecorte]);

  return (
    <group ref={ref}>
      <mesh geometry={p.geo} material={p.mats} />
      <mesh geometry={p.tapa} material={p.plastico} position={p.posTapa} />
    </group>
  );
});

/** Ajusta la opacidad de todos los materiales del bidón (para el fundido final). */
export function opacidadBidon(g: THREE.Group, a: number) {
  g.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    if (!m) return;
    for (const mat of Array.isArray(m) ? m : [m]) mat.opacity = a;
  });
}
