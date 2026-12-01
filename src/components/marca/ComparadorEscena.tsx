"use client";

// Escena 3D del comparador (React Three Fiber). Las plantas son las mismas del
// comparador original (hojas de 7 foliolos, flores con tricomas, raíces con
// Trichoderma) y se arman una sola vez con three.js; en cada cuadro se
// actualizan según el día del reloj compartido con la interfaz, sin pasar por
// el render de React. Lo nuevo es la materia del bidón: macetas de HDPE blanco
// mate con un visor translúcido al frente (como el visor de nivel del bidón)
// para ver las raíces, los dos bidones al costado (Race con la etiqueta de la
// PART que toca, genérico sin marca), HDRI de estudio y sombras de contacto.

import { ContactShadows, Environment, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { BidonModelo } from "./BidonModelo";
import type { Parte } from "./partes";

export type Valores = { dG: number; dH: number; hG: number; hH: number; yG: number; yH: number; tG: number; tH: number; rG: number; rH: number };
export type Vista = "general" | "flores" | "raices";
/** Reloj compartido con la interfaz: el día avanza afuera de React. */
export interface Reloj {
  dia: number;
  play: boolean;
  vel: number;
}

const HDRI = "/marca/hdri/estudio_1k.hdr";
const TINTA = "#0b0d0c";
const PISO_Y = -0.785;
const HEIGHT_MAX = 2.5;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => x * x * (3 - 2 * x);

/* =========================================================================
   Plantas procedurales (portadas del comparador original)
   ========================================================================= */

type Opciones = { seed: number; x: number; nodes: number; reach: number; leaf: number; stem: number; bud: number; rootColor: number; nRoots: number; fungus: boolean; nTrich: number; trichSize: number; budSize: number; leafS: number };

function crearPlantas() {
  // Punto redondo con borde suave (antialias) para tricomas y Trichoderma: no es un brillo.
  const dotTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.62, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  // semilla para que la planta sea siempre igual
  const rng = (seed: number) => {
    let s0 = seed;
    return () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  };

  // hoja de cannabis: 7 foliolos aserrados
  const leafletGeo = (len: number, w: number) => {
    const sh = new THREE.Shape();
    const n = 14;
    const L: number[][] = [];
    const R: number[][] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const ww = Math.sin(Math.PI * Math.pow(t, 0.8)) * w * (1 - t * 0.25);
      const z = i % 2 ? 1 : 0.8;
      L.push([-ww * z, t * len]);
      R.push([ww * z, t * len]);
    }
    sh.moveTo(0, 0);
    L.forEach((p) => sh.lineTo(p[0], p[1]));
    R.reverse().forEach((p) => sh.lineTo(p[0], p[1]));
    return new THREE.ShapeGeometry(sh);
  };
  const LEAFLETS = ([[1, 0], [0.82, 0.42], [0.82, -0.42], [0.6, 0.85], [0.6, -0.85], [0.34, 1.3], [0.34, -1.3]] as const).map(([l, a]) => ({ g: leafletGeo(0.42 * l, 0.055 * l), a }));
  const makeLeaf = (mat: THREE.Material) => {
    const g = new THREE.Group();
    LEAFLETS.forEach(({ g: geo, a }) => {
      const m = new THREE.Mesh(geo, mat);
      m.rotation.z = a;
      m.rotation.x = Math.abs(a) * 0.25;
      g.add(m);
    });
    return g;
  };

  const budGeo = new THREE.IcosahedronGeometry(1, 1);
  const makeBud = (mat: THREE.Material, pistilMat: THREE.Material, trichMat: THREE.Material, rand: () => number, nTrich: number, size: number) => {
    const g = new THREE.Group();
    const pts: number[] = [];
    const pist: number[] = [];
    const k = 9;
    for (let i = 0; i < k; i++) {
      const t = i / (k - 1);
      const r = (0.055 + 0.03 * Math.sin(t * Math.PI)) * size;
      const m = new THREE.Mesh(budGeo, mat);
      const ang = rand() * 6.28;
      const off = 0.022 * size;
      m.position.set(Math.cos(ang) * off, t * 0.26 * size, Math.sin(ang) * off);
      m.scale.setScalar(r);
      g.add(m);
      for (let j = 0; j < nTrich / k; j++) {
        const v = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(r * 1.04);
        pts.push(v.x + m.position.x, v.y + m.position.y, v.z + m.position.z);
      }
      for (let j = 0; j < 4; j++) {
        const v = new THREE.Vector3(rand() - 0.5, rand() - 0.3, rand() - 0.5).normalize();
        const a = v.clone().multiplyScalar(r).add(m.position);
        const b = v.clone().multiplyScalar(r * 1.7).add(m.position);
        pist.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const tg = new THREE.BufferGeometry();
    tg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    g.add(new THREE.Points(tg, trichMat));
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.Float32BufferAttribute(pist, 3));
    g.add(new THREE.LineSegments(pg, pistilMat));
    return g;
  };

  // Macetas: HDPE blanco mate (el plástico del bidón) con un visor translúcido de 120° al frente.
  const VENTANA = (2 * Math.PI) / 3;
  const plastico = new THREE.MeshPhysicalMaterial({ color: 0xefeee8, roughness: 0.55, sheen: 0.2, sheenRoughness: 0.8, sheenColor: 0xffffff, clearcoat: 0.06 });
  const interior = new THREE.MeshStandardMaterial({ color: 0x241c15, roughness: 1, side: THREE.BackSide });
  const visor = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.55, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const tierra = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 1 });
  const paredGeo = new THREE.CylinderGeometry(0.55, 0.42, 0.74, 48, 1, true, VENTANA / 2, Math.PI * 2 - VENTANA);
  const visorGeo = new THREE.CylinderGeometry(0.55, 0.42, 0.74, 24, 1, true, -VENTANA / 2, VENTANA);
  const bordeGeo = new THREE.TorusGeometry(0.55, 0.02, 10, 64);
  const cantos = [-VENTANA / 2, VENTANA / 2].map((th) => new THREE.TubeGeometry(
    new THREE.LineCurve3(new THREE.Vector3(0.55 * Math.sin(th), 0.37, 0.55 * Math.cos(th)), new THREE.Vector3(0.42 * Math.sin(th), -0.37, 0.42 * Math.cos(th))), 1, 0.014, 6, false,
  ));

  const makePlant = (o: Opciones) => {
    const rand = rng(o.seed);
    const root = new THREE.Group();
    root.position.x = o.x;
    const maceta = new THREE.Group();
    maceta.position.y = -0.4;
    // El visor mira a la cámara de la vista general.
    maceta.rotation.y = -Math.atan2(o.x, 6.8);
    maceta.add(new THREE.Mesh(paredGeo, plastico), new THREE.Mesh(paredGeo, interior), new THREE.Mesh(visorGeo, visor));
    cantos.forEach((g) => maceta.add(new THREE.Mesh(g, plastico)));
    const borde = new THREE.Mesh(bordeGeo, plastico);
    borde.rotation.x = Math.PI / 2;
    borde.position.y = 0.37;
    maceta.add(borde);
    root.add(maceta);
    const base = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), tierra);
    base.rotation.x = -Math.PI / 2;
    base.position.y = -0.769;
    root.add(base);
    const soil = new THREE.Mesh(new THREE.CircleGeometry(0.54, 40), tierra);
    soil.rotation.x = -Math.PI / 2;
    soil.position.y = -0.05;
    root.add(soil);
    const name = o.x < 0 ? "G" : "H";

    // raíces
    const roots: { m: THREE.Mesh; n: number; start: number }[] = [];
    const rootMat = new THREE.MeshStandardMaterial({ color: o.rootColor, roughness: 0.6, emissive: o.rootColor, emissiveIntensity: 0.15 });
    const fungusPts: number[] = [];
    for (let i = 0; i < o.nRoots; i++) {
      const p: THREE.Vector3[] = [];
      const a0 = rand() * 6.28;
      let x = 0;
      let y = -0.06;
      let z = 0;
      const spread = 0.15 + rand() * 0.35;
      for (let st = 0; st < 10; st++) {
        p.push(new THREE.Vector3(x, y, z));
        const t = st / 9;
        const rr = Math.min(0.4, spread * (t + 0.2) * 1.3);
        x = Math.cos(a0 + t * (rand() - 0.5) * 2) * rr;
        z = Math.sin(a0 + t * (rand() - 0.5) * 2) * rr;
        y -= 0.065 + rand() * 0.02;
      }
      const curve = new THREE.CatmullRomCurve3(p);
      const geo = new THREE.TubeGeometry(curve, 40, 0.006 + rand() * 0.006, 5, false);
      const m = new THREE.Mesh(geo, rootMat);
      root.add(m);
      roots.push({ m, n: geo.index!.count, start: rand() * 0.25 });
      if (o.fungus) for (let j = 0; j < 45; j++) {
        const q = curve.getPoint(rand());
        fungusPts.push(q.x + (rand() - 0.5) * 0.07, q.y + (rand() - 0.5) * 0.07, q.z + (rand() - 0.5) * 0.07);
      }
    }
    let fungus: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> | null = null;
    if (o.fungus) {
      const fg = new THREE.BufferGeometry();
      fg.setAttribute("position", new THREE.Float32BufferAttribute(fungusPts, 3));
      fungus = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0x7fe0a0, size: 0.045, map: dotTex, fog: false, transparent: true, opacity: 0, depthWrite: false }));
      root.add(fungus);
    }

    // tallo, nudos, ramas, hojas y flores
    const plant = new THREE.Group();
    root.add(plant);
    const leafMat = new THREE.MeshStandardMaterial({ color: o.leaf, roughness: 0.55, side: THREE.DoubleSide });
    const stemMat = new THREE.MeshStandardMaterial({ color: o.stem, roughness: 0.7 });
    const budMat = new THREE.MeshStandardMaterial({ color: o.bud, roughness: 0.5, emissive: o.bud, emissiveIntensity: 0.08 });
    const pistilMat = new THREE.LineBasicMaterial({ color: 0xf0f0e0, transparent: true });
    const trichMat = new THREE.PointsMaterial({ color: 0xffffff, size: o.trichSize, map: dotTex, transparent: true, opacity: 0, depthWrite: false });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.05, 1, 10).translate(0, 0.5, 0), stemMat);
    plant.add(stem);
    const nodes: { f: number; holder: THREE.Group; br: THREE.Group; bs: THREE.Mesh; tip: THREE.Group; leaf: THREE.Group; leaf2: THREE.Group; leaf3: THREE.Group; bud: THREE.Group; len: number; i: number }[] = [];
    for (let i = 0; i < o.nodes; i++) {
      const f = (i + 1) / (o.nodes + 1);
      for (let side = 0; side < 2; side++) {
        const holder = new THREE.Group();
        plant.add(holder);
        holder.rotation.y = i * 1.57 + side * Math.PI + (rand() - 0.5) * 0.3;
        const br = new THREE.Group();
        holder.add(br);
        br.rotation.z = -0.85 - (1 - f) * 0.25;
        const len = (0.22 + (1 - f) * 0.75) * o.reach;
        const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 1, 6).translate(0, 0.5, 0), stemMat);
        br.add(bs);
        const tip = new THREE.Group();
        br.add(tip);
        const leaf = makeLeaf(leafMat);
        tip.add(leaf);
        leaf.rotation.set(-0.9, 0, -0.4);
        const leaf3 = makeLeaf(leafMat);
        br.add(leaf3);
        leaf3.rotation.set(-1.2, 0, 0.5);
        const leaf2 = makeLeaf(leafMat);
        holder.add(leaf2);
        leaf2.rotation.set(-1.1, 0, 0);
        leaf2.position.y = 0.02;
        const bud = makeBud(budMat, pistilMat, trichMat, rand, o.nTrich, o.budSize * (0.6 + (1 - f) * 0.2 + f * 0.3));
        tip.add(bud);
        bud.rotation.z = 0.85 + (1 - f) * 0.25;
        nodes.push({ f, holder, br, bs, tip, leaf, leaf2, leaf3, bud, len, i });
      }
    }
    const top = makeBud(budMat, pistilMat, trichMat, rand, o.nTrich * 2.2, o.budSize * 1.7);
    plant.add(top);
    const topLeaf = makeLeaf(leafMat);
    plant.add(topLeaf);
    topLeaf.rotation.x = -0.5;
    return { o, root, plant, stem, nodes, top, topLeaf, roots, fungus, leafMat, budMat, pistilMat, trichMat, name };
  };

  const G = makePlant({ seed: 7, x: -1.7, nodes: 6, reach: 0.62, leaf: 0x8a9548, stem: 0x6f7a44, bud: 0x9da86a, rootColor: 0xb8ad8c, nRoots: 9, fungus: false, nTrich: 20, trichSize: 0.022, budSize: 0.6, leafS: 0.9 });
  const H = makePlant({ seed: 11, x: 1.7, nodes: 10, reach: 1, leaf: 0x2f9e55, stem: 0x3f8a4f, bud: 0xa9d987, rootColor: 0xf1ead6, nRoots: 26, fungus: true, nTrich: 130, trichSize: 0.036, budSize: 1.3, leafS: 1.4 });

  const dispose = () => {
    for (const P of [G, H]) {
      P.root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
    }
    LEAFLETS.forEach((l) => l.g.dispose());
    budGeo.dispose();
    dotTex.dispose();
  };
  return { G, H, dispose };
}

type Planta = ReturnType<typeof crearPlantas>["G"];
const GEN_HOJA = new THREE.Color(0x8a9548);
const GEN_SECA = new THREE.Color(0xb9a24a);

function actualizar(P: Planta, p: number, hFrac: number, t: number) {
  const veg = clamp(p / 0.45);
  const flo = clamp((p - 0.45) / 0.5);
  const ripe = clamp((p - 0.9) / 0.1);
  const H0 = HEIGHT_MAX * hFrac * (0.12 + 0.88 * ease(clamp(p / 0.75)));
  P.stem.scale.set(0.4 + 0.6 * ease(clamp(p / 0.6)), H0, 0.4 + 0.6 * ease(clamp(p / 0.6)));
  const N = P.nodes.length / 2;
  P.nodes.forEach((n) => {
    const sc = ease(clamp((veg * (N + 1.2) - n.i) / 1.4));
    n.holder.position.y = n.f * H0;
    n.holder.visible = sc > 0.001;
    n.bs.scale.set(1, n.len * sc, 1);
    n.tip.position.y = n.len * sc;
    const L = P.o.leafS;
    n.leaf.scale.setScalar((0.35 + 0.65 * sc) * L);
    n.leaf2.scale.setScalar((0.3 + 0.7 * sc) * L);
    n.leaf3.scale.setScalar(0.8 * sc * L);
    n.leaf3.position.y = n.len * sc * 0.5;
    n.bud.visible = flo > 0;
    n.bud.scale.setScalar(0.05 + ease(flo) * 0.95);
    n.leaf.rotation.y = Math.sin(t * 0.8 + n.i) * 0.05;
  });
  P.top.position.y = H0;
  P.topLeaf.position.y = H0 * 0.97;
  P.topLeaf.scale.setScalar((0.5 + 0.5 * veg) * P.o.leafS);
  P.top.visible = flo > 0;
  P.top.scale.setScalar(0.05 + ease(flo) * 0.95);
  P.trichMat.opacity = clamp((flo - 0.25) / 0.6) * (P.name === "H" ? 0.95 : 0.55);
  P.trichMat.size = P.o.trichSize * (1 + (P.name === "H" ? 0.25 * Math.sin(t * 3) : 0));
  P.pistilMat.color.setHSL(0.13 - ripe * 0.07, 0.55 + ripe * 0.3, 0.9 - ripe * 0.45);
  if (P.name === "G") P.leafMat.color.copy(GEN_HOJA).lerp(GEN_SECA, ripe * 0.6);
  const rp = clamp(p / 0.55);
  P.roots.forEach((r) => {
    r.m.geometry.setDrawRange(0, Math.floor((clamp((rp - r.start) / (1 - r.start)) * r.n) / 30) * 30);
  });
  if (P.fungus) P.fungus.material.opacity = clamp((p - 0.08) / 0.3) * (0.6 + 0.25 * Math.sin(t * 2));
  P.plant.rotation.y = Math.sin(t * 0.3) * 0.04;
}

function Plantas({ V, reloj, quieto }: { V: Valores; reloj: RefObject<Reloj>; quieto: boolean }) {
  const mundo = useMemo(() => crearPlantas(), []);
  useEffect(() => () => mundo.dispose(), [mundo]);
  useFrame(({ clock }) => {
    const t = quieto ? 0 : clock.getElapsedTime();
    const dia = reloj.current.dia;
    const hMax = Math.max(V.hG, V.hH);
    actualizar(mundo.G, clamp(dia / V.dG), V.hG / hMax, t);
    actualizar(mundo.H, clamp(dia / V.dH), V.hH / hMax, t);
  });
  return (
    <>
      <primitive object={mundo.G.root} />
      <primitive object={mundo.H.root} />
    </>
  );
}

/* =========================================================================
   Cámara: vistas con transición, y más lejos en pantallas angostas
   ========================================================================= */

const VISTAS: Record<Vista, [[number, number, number], [number, number, number]]> = {
  general: [[0, 1.3, 6.8], [0, 0.75, 0]],
  flores: [[0, 2, 4.8], [0, 1.4, 0]],
  raices: [[0, -0.25, 4.4], [0, -0.4, 0]],
};

/** Cuánto se aleja la cámara según el ancho del lienzo (en el celular entra todo). */
const lejania = (w: number, h: number) => Math.max(1, 1.3 / (w / Math.max(1, h)));

function Camara({ vista, quieto }: { vista: Vista; quieto: boolean }) {
  const aplicado = useRef({ vista: "" as Vista | "", K: 0 });
  const meta = useRef<{ p: THREE.Vector3; t: THREE.Vector3 } | null>(null);
  useFrame(({ camera, controls, size }) => {
    const ctl = controls as unknown as { target: THREE.Vector3; maxDistance: number } | null;
    if (!ctl) return;
    const K = lejania(size.width, size.height);
    const a = aplicado.current;
    const cambioK = Math.abs(K - a.K) > 0.01;
    if (cambioK || vista !== a.vista) {
      const [p, t] = VISTAS[vista];
      const T = new THREE.Vector3(...t);
      const P = new THREE.Vector3(...p).sub(T).multiplyScalar(K).add(T);
      ctl.maxDistance = 12 * K;
      if (cambioK || quieto) {
        camera.position.copy(P);
        ctl.target.copy(T);
        meta.current = null;
      } else meta.current = { p: P, t: T };
      a.K = K;
      a.vista = vista;
    }
    const m = meta.current;
    if (m) {
      camera.position.lerp(m.p, 0.06);
      ctl.target.lerp(m.t, 0.06);
      if (camera.position.distanceTo(m.p) < 0.01) meta.current = null;
    }
  });
  return (
    <OrbitControls
      makeDefault
      enableDamping
      minDistance={1.5}
      maxPolarAngle={Math.PI * 0.62}
      onStart={() => {
        meta.current = null;
      }}
    />
  );
}

/** Sombra de contacto bajo macetas y bidones. La escena tiene cientos de mallas: la sombra se
 *  vuelve a dibujar solo cuando cambia el día (cada medio día de cultivo) o cuando termina de
 *  cargar un bidón, no en cada cuadro. ContactShadows reinicia su cuenta de cuadros al re-renderizar. */
function Sombras({ reloj, llave }: { reloj: RefObject<Reloj>; llave: number }) {
  const [, setPaso] = useState(0);
  const ultimo = useRef(-1);
  useFrame(() => {
    const d = Math.round(reloj.current.dia * 2) / 2;
    if (d !== ultimo.current) {
      ultimo.current = d;
      setPaso((n) => n + 1);
    }
  });
  return <ContactShadows key={llave} frames={1} position={[0, PISO_Y + 0.008, 0]} scale={[7.6, 3]} blur={1.6} far={2.2} opacity={0.75} resolution={512} color="#000000" />;
}

function Niebla() {
  const size = useThree((s) => s.size);
  const K = lejania(size.width, size.height);
  return <fog attach="fog" args={[TINTA, 6.5 * K, 14 * K]} />;
}

/* =========================================================================
   Lienzo
   ========================================================================= */

export function ComparadorEscena({ V, reloj, vista, quieto, activo, parte }: {
  V: Valores;
  reloj: RefObject<Reloj>;
  vista: Vista;
  quieto: boolean;
  /** false fuera de pantalla: el lienzo deja de dibujar. */
  activo: boolean;
  /** PART del plan Holistic en el día actual: la etiqueta del bidón Race. */
  parte: Parte;
}) {
  // Cada bidón que termina de cargar pide una sombra nueva (la primera se dibuja sin ellos).
  const [cargados, setCargados] = useState(0);
  const sumar = () => setCargados((n) => n + 1);
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 1.3, 6.8], fov: 40, near: 0.05, far: 60 }} gl={{ antialias: true }} frameloop={activo ? "always" : "never"}>
      <color attach="background" args={[TINTA]} />
      <Niebla />
      <hemisphereLight args={["#e9efe9", TINTA, 0.45]} />
      <directionalLight position={[2, 6, 4]} intensity={1.6} />
      <directionalLight position={[-3, 3, 2]} intensity={0.35} />
      <Suspense fallback={null}>
        <Environment files={HDRI} environmentIntensity={0.55} />
      </Suspense>
      <mesh rotation-x={-Math.PI / 2} position-y={PISO_Y}>
        <circleGeometry args={[30, 64]} />
        <meshStandardMaterial color="#191c1a" roughness={0.95} />
      </mesh>
      <Plantas V={V} reloj={reloj} quieto={quieto} />
      <Suspense fallback={null}>
        <BidonModelo parte={parte} position={[2.75, -0.44, -0.3]} scale={0.36} giroBase={-0.55} vaiven={false} quieto={quieto} nivel={0.72} onListo={sumar} />
        <BidonModelo generico position={[-2.75, -0.44, -0.3]} scale={0.36} giroBase={0.55} vaiven={false} quieto={quieto} nivel={0.72} onListo={sumar} />
      </Suspense>
      <Sombras reloj={reloj} llave={cargados} />
      <Camara vista={vista} quieto={quieto} />
    </Canvas>
  );
}
