"use client";

// Comparador 3D de cultivo Holistic contra fertilizante genérico.
// Portado de "Comparador-3D-Holistic.html": mismas plantas procedurales (hojas de
// 7 foliolos, flores con tricomas, raíces con Trichoderma), vistas de cámara,
// línea de tiempo con play y valores de ejemplo editables.
// La escena y los paneles se actualizan por fuera de React en cada cuadro
// (como el original) para no re-renderizar 60 veces por segundo.

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import s from "./comparadorHolistic.module.css";

type Valores = { dG: number; dH: number; hG: number; hH: number; yG: number; yH: number; tG: number; tH: number; rG: number; rH: number };

const DEF: Valores = { dG: 60, dH: 30, hG: 90, hH: 150, yG: 300, yH: 520, tG: 100, tH: 180, rG: 100, rH: 210 };
const CAMPOS: [keyof Valores, string][] = [
  ["dG", "Días a cosecha, genérico"], ["dH", "Días a cosecha, Holistic"],
  ["hG", "Altura final genérico (cm)"], ["hH", "Altura final Holistic (cm)"],
  ["yG", "Rinde genérico (g por planta)"], ["yH", "Rinde Holistic (g por planta)"],
  ["tG", "Tricomas genérico (índice)"], ["tH", "Tricomas Holistic (índice)"],
  ["rG", "Masa de raíz genérico (índice)"], ["rH", "Masa de raíz Holistic (índice)"],
];
const PLAN = [
  { n: "Race 1", d: "Enraizado y vegetativo", c: "#5fd38d", a: 0, b: 0.45 },
  { n: "Race 2", d: "Pre floración", c: "#5ec8e8", a: 0.45, b: 0.6 },
  { n: "Race 3A + 3B", d: "Engorde de flor", c: "#a98bf0", a: 0.6, b: 0.85 },
  { n: "Race 4", d: "Maduración", c: "#f28ab8", a: 0.85, b: 0.97 },
  { n: "Day 0", d: "Finalizador", c: "#f2f2ee", a: 0.97, b: 1.01 },
];
const CLAVE = "holi-cmp";

export default function ComparadorHolistic({ modo = "embebido", irADia }: { modo?: "pagina" | "embebido"; irADia?: number }) {
  const raiz = useRef<HTMLDivElement>(null);
  const saltar = useRef<((d: number) => void) | null>(null);

  // Saltar a un día desde afuera (por ejemplo "Ver la semana N en 3D" del ensayo)
  useEffect(() => {
    if (irADia !== undefined) saltar.current?.(irADia);
  }, [irADia]);

  useEffect(() => {
    const root = raiz.current;
    if (!root) return;
    const $ = <T extends HTMLElement = HTMLElement>(k: string) => root.querySelector<T>(`[data-k="${k}"]`)!;
    const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const ease = (x: number) => x * x * (3 - 2 * x);

    let V: Valores = { ...DEF };
    try { Object.assign(V, JSON.parse(localStorage.getItem(CLAVE) || "{}")); } catch { /* sin almacenamiento */ }

    // ---------- escena ----------
    const canvas = $<HTMLCanvasElement>("canvas");
    const stage = $("stage");
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    } catch {
      $("sinwebgl").hidden = false;
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080808);
    const fog = new THREE.Fog(0x080808, 6.5, 14);
    scene.fog = fog;
    const cam = new THREE.PerspectiveCamera(40, 1, 0.05, 60);
    cam.position.set(0, 1.3, 6.8);
    const ctl = new OrbitControls(cam, canvas);
    ctl.target.set(0, 0.75, 0);
    ctl.enableDamping = true;
    ctl.minDistance = 1.5;
    ctl.maxDistance = 12;
    ctl.maxPolarAngle = Math.PI * 0.62;

    scene.add(new THREE.HemisphereLight(0xdfeee4, 0x0a0a0a, 0.7));
    const key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(2, 6, 4); scene.add(key);
    const rimH = new THREE.PointLight(0x5fd38d, 6, 7); rimH.position.set(2.6, 2.4, -1.5); scene.add(rimH);
    const rimH2 = new THREE.PointLight(0xa98bf0, 4, 6); rimH2.position.set(0.6, 1.2, 1.5); scene.add(rimH2);
    const rimG = new THREE.PointLight(0xc8b98a, 2, 6); rimG.position.set(-2.6, 2.2, -1.5); scene.add(rimG);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: 0x0d100e, roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.78; scene.add(floor);

    // textura redonda con brillo para tricomas y Trichoderma
    const dotTex = (() => {
      const c = document.createElement("canvas"); c.width = c.height = 64;
      const x = c.getContext("2d")!;
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.8)"); g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    // semilla para que la planta sea siempre igual
    const rng = (seed: number) => { let s0 = seed; return () => (s0 = (s0 * 16807) % 2147483647) / 2147483647; };

    // hoja de cannabis: 7 foliolos aserrados
    const leafletGeo = (len: number, w: number) => {
      const sh = new THREE.Shape(); const n = 14; const L: number[][] = []; const R: number[][] = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n; const ww = Math.sin(Math.PI * Math.pow(t, 0.8)) * w * (1 - t * 0.25); const z = i % 2 ? 1 : 0.8;
        L.push([-ww * z, t * len]); R.push([ww * z, t * len]);
      }
      sh.moveTo(0, 0); L.forEach((p) => sh.lineTo(p[0], p[1])); R.reverse().forEach((p) => sh.lineTo(p[0], p[1]));
      return new THREE.ShapeGeometry(sh);
    };
    const LEAFLETS = ([[1, 0], [0.82, 0.42], [0.82, -0.42], [0.6, 0.85], [0.6, -0.85], [0.34, 1.3], [0.34, -1.3]] as const).map(([l, a]) => ({ g: leafletGeo(0.42 * l, 0.055 * l), a }));
    const makeLeaf = (mat: THREE.Material) => {
      const g = new THREE.Group();
      LEAFLETS.forEach(({ g: geo, a }) => { const m = new THREE.Mesh(geo, mat); m.rotation.z = a; m.rotation.x = Math.abs(a) * 0.25; g.add(m); });
      return g;
    };

    const budGeo = new THREE.IcosahedronGeometry(1, 1);
    const makeBud = (mat: THREE.Material, pistilMat: THREE.Material, trichMat: THREE.Material, rand: () => number, nTrich: number, size: number) => {
      const g = new THREE.Group(); const pts: number[] = []; const pist: number[] = []; const k = 9;
      for (let i = 0; i < k; i++) {
        const t = i / (k - 1); const r = (0.055 + 0.03 * Math.sin(t * Math.PI)) * size;
        const m = new THREE.Mesh(budGeo, mat);
        const ang = rand() * 6.28; const off = 0.022 * size;
        m.position.set(Math.cos(ang) * off, t * 0.26 * size, Math.sin(ang) * off);
        m.scale.setScalar(r); g.add(m);
        for (let j = 0; j < nTrich / k; j++) {
          const v = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(r * 1.04);
          pts.push(v.x + m.position.x, v.y + m.position.y, v.z + m.position.z);
        }
        for (let j = 0; j < 4; j++) {
          const v = new THREE.Vector3(rand() - 0.5, rand() - 0.3, rand() - 0.5).normalize();
          const a = v.clone().multiplyScalar(r).add(m.position); const b = v.clone().multiplyScalar(r * 1.7).add(m.position);
          pist.push(a.x, a.y, a.z, b.x, b.y, b.z);
        }
      }
      const tg = new THREE.BufferGeometry(); tg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      g.add(new THREE.Points(tg, trichMat));
      const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(pist, 3));
      g.add(new THREE.LineSegments(pg, pistilMat));
      return g;
    };

    type Opciones = { seed: number; x: number; nodes: number; reach: number; leaf: number; stem: number; bud: number; rim: number; rootColor: number; nRoots: number; fungus: boolean; nTrich: number; trichSize: number; budSize: number; leafS: number };
    const makePlant = (o: Opciones) => {
      const rand = rng(o.seed); const root = new THREE.Group(); root.position.x = o.x; scene.add(root);
      // maceta transparente para ver las raíces
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.74, 40, 1, true),
        new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false }));
      pot.position.y = -0.4; root.add(pot);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.012, 8, 60), new THREE.MeshBasicMaterial({ color: o.rim }));
      rim.rotation.x = Math.PI / 2; rim.position.y = -0.03; root.add(rim);
      const base = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshBasicMaterial({ color: 0x1a1512 }));
      base.rotation.x = -Math.PI / 2; base.position.y = -0.769; root.add(base);
      const soil = new THREE.Mesh(new THREE.CircleGeometry(0.54, 40), new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 1, transparent: true, opacity: 0.85 }));
      soil.rotation.x = -Math.PI / 2; soil.position.y = -0.05; root.add(soil);
      const name = o.x < 0 ? "G" : "H";

      // raíces
      const roots: { m: THREE.Mesh; n: number; start: number }[] = [];
      const rootMat = new THREE.MeshStandardMaterial({ color: o.rootColor, roughness: 0.6, emissive: o.rootColor, emissiveIntensity: 0.15 });
      const fungusPts: number[] = [];
      for (let i = 0; i < o.nRoots; i++) {
        const p: THREE.Vector3[] = []; const a0 = rand() * 6.28; let x = 0; let y = -0.06; let z = 0;
        const spread = 0.15 + rand() * 0.35;
        for (let st = 0; st < 10; st++) {
          p.push(new THREE.Vector3(x, y, z));
          const t = st / 9; const rr = Math.min(0.4, spread * (t + 0.2) * 1.3);
          x = Math.cos(a0 + t * (rand() - 0.5) * 2) * rr; z = Math.sin(a0 + t * (rand() - 0.5) * 2) * rr;
          y -= 0.065 + rand() * 0.02;
        }
        const curve = new THREE.CatmullRomCurve3(p);
        const geo = new THREE.TubeGeometry(curve, 40, 0.006 + rand() * 0.006, 5, false);
        const m = new THREE.Mesh(geo, rootMat); root.add(m);
        roots.push({ m, n: geo.index!.count, start: rand() * 0.25 });
        if (o.fungus) for (let j = 0; j < 45; j++) {
          const q = curve.getPoint(rand()); fungusPts.push(q.x + (rand() - 0.5) * 0.07, q.y + (rand() - 0.5) * 0.07, q.z + (rand() - 0.5) * 0.07);
        }
      }
      let fungus: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> | null = null;
      if (o.fungus) {
        const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.Float32BufferAttribute(fungusPts, 3));
        fungus = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0x5fff9a, size: 0.06, map: dotTex, fog: false, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
        root.add(fungus);
      }

      // tallo, nudos, ramas, hojas y flores
      const plant = new THREE.Group(); root.add(plant);
      const leafMat = new THREE.MeshStandardMaterial({ color: o.leaf, roughness: 0.55, side: THREE.DoubleSide });
      const stemMat = new THREE.MeshStandardMaterial({ color: o.stem, roughness: 0.7 });
      const budMat = new THREE.MeshStandardMaterial({ color: o.bud, roughness: 0.5, emissive: o.bud, emissiveIntensity: 0.08 });
      const pistilMat = new THREE.LineBasicMaterial({ color: 0xf0f0e0, transparent: true });
      const trichMat = new THREE.PointsMaterial({ color: 0xffffff, size: o.trichSize, map: dotTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.05, 1, 10).translate(0, 0.5, 0), stemMat); plant.add(stem);
      const nodes: { f: number; holder: THREE.Group; br: THREE.Group; bs: THREE.Mesh; tip: THREE.Group; leaf: THREE.Group; leaf2: THREE.Group; leaf3: THREE.Group; bud: THREE.Group; len: number; i: number }[] = [];
      for (let i = 0; i < o.nodes; i++) {
        const f = (i + 1) / (o.nodes + 1);
        for (let side = 0; side < 2; side++) {
          const holder = new THREE.Group(); plant.add(holder);
          holder.rotation.y = i * 1.57 + side * Math.PI + (rand() - 0.5) * 0.3;
          const br = new THREE.Group(); holder.add(br); br.rotation.z = -0.85 - (1 - f) * 0.25;
          const len = (0.22 + (1 - f) * 0.75) * o.reach;
          const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 1, 6).translate(0, 0.5, 0), stemMat); br.add(bs);
          const tip = new THREE.Group(); br.add(tip);
          const leaf = makeLeaf(leafMat); tip.add(leaf); leaf.rotation.set(-0.9, 0, -0.4);
          const leaf3 = makeLeaf(leafMat); br.add(leaf3); leaf3.rotation.set(-1.2, 0, 0.5);
          const leaf2 = makeLeaf(leafMat); holder.add(leaf2); leaf2.rotation.set(-1.1, 0, 0); leaf2.position.y = 0.02;
          const bud = makeBud(budMat, pistilMat, trichMat, rand, o.nTrich, o.budSize * (0.6 + (1 - f) * 0.2 + f * 0.3));
          tip.add(bud); bud.rotation.z = 0.85 + (1 - f) * 0.25;
          nodes.push({ f, holder, br, bs, tip, leaf, leaf2, leaf3, bud, len, i });
        }
      }
      const top = makeBud(budMat, pistilMat, trichMat, rand, o.nTrich * 2.2, o.budSize * 1.7); plant.add(top);
      const topLeaf = makeLeaf(leafMat); plant.add(topLeaf); topLeaf.rotation.x = -0.5;
      return { o, root, plant, stem, nodes, top, topLeaf, roots, fungus, leafMat, budMat, pistilMat, trichMat, name };
    };

    const HEIGHT_MAX = 2.5;
    const G = makePlant({ seed: 7, x: -1.7, nodes: 6, reach: 0.62, leaf: 0x8a9548, stem: 0x6f7a44, bud: 0x9da86a, rim: 0x6b6450, rootColor: 0xb8ad8c, nRoots: 9, fungus: false, nTrich: 20, trichSize: 0.022, budSize: 0.6, leafS: 0.9 });
    const H = makePlant({ seed: 11, x: 1.7, nodes: 10, reach: 1, leaf: 0x2f9e55, stem: 0x3f8a4f, bud: 0xa9d987, rim: 0x5fd38d, rootColor: 0xf1ead6, nRoots: 26, fungus: true, nTrich: 130, trichSize: 0.036, budSize: 1.3, leafS: 1.4 });
    type Planta = ReturnType<typeof makePlant>;

    const updatePlant = (P: Planta, p: number, hFrac: number, t: number) => {
      const veg = clamp(p / 0.45); const flo = clamp((p - 0.45) / 0.5); const ripe = clamp((p - 0.9) / 0.1);
      const H0 = HEIGHT_MAX * hFrac * (0.12 + 0.88 * ease(clamp(p / 0.75)));
      P.stem.scale.set(0.4 + 0.6 * ease(clamp(p / 0.6)), H0, 0.4 + 0.6 * ease(clamp(p / 0.6)));
      const N = P.nodes.length / 2;
      P.nodes.forEach((n) => {
        const sc = ease(clamp((veg * (N + 1.2) - n.i) / 1.4));
        n.holder.position.y = n.f * H0; n.holder.visible = sc > 0.001;
        n.bs.scale.set(1, n.len * sc, 1); n.tip.position.y = n.len * sc;
        const L = P.o.leafS;
        n.leaf.scale.setScalar((0.35 + 0.65 * sc) * L); n.leaf2.scale.setScalar((0.3 + 0.7 * sc) * L); n.leaf3.scale.setScalar(0.8 * sc * L); n.leaf3.position.y = n.len * sc * 0.5;
        n.bud.visible = flo > 0; n.bud.scale.setScalar(0.05 + ease(flo) * 0.95);
        n.leaf.rotation.y = Math.sin(t * 0.8 + n.i) * 0.05;
      });
      P.top.position.y = H0; P.topLeaf.position.y = H0 * 0.97; P.topLeaf.scale.setScalar((0.5 + 0.5 * veg) * P.o.leafS);
      P.top.visible = flo > 0; P.top.scale.setScalar(0.05 + ease(flo) * 0.95);
      P.trichMat.opacity = clamp((flo - 0.25) / 0.6) * (P.name === "H" ? 0.95 : 0.55);
      P.trichMat.size = P.o.trichSize * (1 + (P.name === "H" ? 0.25 * Math.sin(t * 3) : 0));
      P.pistilMat.color.setHSL(0.13 - ripe * 0.07, 0.55 + ripe * 0.3, 0.9 - ripe * 0.45);
      if (P.name === "G") P.leafMat.color.setHex(0x8a9548).lerp(new THREE.Color(0xb9a24a), ripe * 0.6);
      const rp = clamp(p / 0.55);
      P.roots.forEach((r) => { r.m.geometry.setDrawRange(0, Math.floor((clamp((rp - r.start) / (1 - r.start)) * r.n) / 30) * 30); });
      if (P.fungus) P.fungus.material.opacity = clamp((p - 0.08) / 0.3) * (0.55 + 0.3 * Math.sin(t * 2));
      P.plant.rotation.y = Math.sin(t * 0.3) * 0.04;
    };

    // ---------- vistas ----------
    const VIEWS: Record<string, [number[], number[]]> = { general: [[0, 1.3, 6.8], [0, 0.75, 0]], flores: [[0, 2, 4.8], [0, 1.4, 0]], raices: [[0, -0.25, 4.4], [0, -0.4, 0]] };
    let goal: { p: THREE.Vector3; t: THREE.Vector3 } | null = null;
    let K = 1;
    let curView = "general";
    const goTo = (v: string) => {
      curView = v; const [p, t] = VIEWS[v]; const T = new THREE.Vector3(...t);
      goal = { p: new THREE.Vector3(...p).sub(T).multiplyScalar(K).add(T), t: T };
    };
    const botonesVista = [...root.querySelectorAll<HTMLButtonElement>("[data-v]")];
    botonesVista.forEach((b) => (b.onclick = () => { botonesVista.forEach((x) => x.classList.toggle(s.on, x === b)); goTo(b.dataset.v!); }));
    const soltarMeta = () => { goal = null; };
    ctl.addEventListener("start", soltarMeta);
    $("fs").onclick = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else stage.requestFullscreen().catch(() => {}); } catch { /* sin pantalla completa */ } };

    // ---------- tiempo ----------
    const slider = $<HTMLInputElement>("slider");
    let day = 0; let playing = false; let speed = 1;
    const maxDay = () => Math.max(V.dG, V.dH);
    const stageName = (p: number) => (p >= 1 ? "Cosecha" : p > 0.9 ? "Maduración" : p > 0.45 ? "Floración" : p > 0.08 ? "Vegetativo" : "Plántula");
    const marks = () => {
      const m = maxDay(); slider.max = String(m);
      $("track").querySelectorAll(`.${s.mark}`).forEach((x) => x.remove());
      ([[V.dH, s.markH, "Holistic: día " + V.dH], [V.dG, "", "Genérico: día " + V.dG]] as const).forEach(([d, c, txt]) => {
        const e = document.createElement("div"); e.className = `${s.mark} ${c}`; e.textContent = txt;
        e.style.left = `calc(${(d / m) * 100}% + ${(0.5 - d / m) * 16}px)`; $("track").prepend(e);
      });
    };
    const pct = (a: number, b: number) => Math.round((b / a - 1) * 100);
    const kpis = () => {
      $("kDias").textContent = V.dH + " vs " + V.dG;
      $("kRinde").textContent = (pct(V.yG, V.yH) >= 0 ? "+" : "") + pct(V.yG, V.yH) + "%";
      $("kTric").textContent = (pct(V.tG, V.tH) >= 0 ? "+" : "") + pct(V.tG, V.tH) + "%";
    };
    $("plan").innerHTML = PLAN.map((p, i) => `<li data-i="${i}"><span class="${s.dot}" style="background:${p.c}"></span><span>${p.n} <span style="font-weight:400">· ${p.d}</span></span><small data-k="pd${i}"></small></li>`).join("");
    const planDays = () => PLAN.forEach((p, i) => { $(`pd${i}`).textContent = "día " + Math.round(p.a * V.dH) + (i < 4 ? "–" + Math.round(Math.min(1, p.b) * V.dH) : ""); });

    const ROWS: [string, string, (p: number) => number, (p: number) => number, () => number][] = [
      ["Altura", "cm", (p) => V.hG * (0.12 + 0.88 * ease(clamp(p / 0.75))), (p) => V.hH * (0.12 + 0.88 * ease(clamp(p / 0.75))), () => V.hH],
      ["Flores (rinde estimado)", "g", (p) => V.yG * ease(clamp((p - 0.45) / 0.55)), (p) => V.yH * ease(clamp((p - 0.45) / 0.55)), () => V.yH],
      ["Tricomas (potencia)", "índice", (p) => V.tG * clamp((p - 0.55) / 0.45), (p) => V.tH * clamp((p - 0.55) / 0.45), () => V.tH],
      ["Raíces", "índice", (p) => V.rG * ease(clamp(p / 0.55)), (p) => V.rH * ease(clamp(p / 0.55)), () => V.rH],
    ];
    $("rows").innerHTML = ROWS.map((r, i) => `<div class="${s.fila}"><div class="${s.lb}"><span>${r[0]}</span><b data-k="rv${i}"></b></div><div class="${s.bar} ${s.barG}"><i data-k="rg${i}"></i></div><div class="${s.bar} ${s.barH}"><i data-k="rh${i}"></i></div></div>`).join("");

    const planItems = [...$("plan").querySelectorAll("li")];
    const ui = (pG: number, pH: number) => {
      $("dayN").textContent = "Día " + Math.floor(day);
      $("stG").textContent = stageName(pG); $("stH").textContent = stageName(pH);
      $("tagG").classList.toggle(s.ok, pG >= 1); $("tagH").classList.toggle(s.ok, pH >= 1);
      const cur = PLAN.findIndex((p) => pH >= p.a && pH < p.b); const pl = PLAN[cur < 0 ? 4 : cur];
      $("chipH").textContent = pl.n; $("chipH").style.background = pl.c;
      planItems.forEach((li, i) => li.classList.toggle(s.now, i === (cur < 0 ? 4 : cur)));
      ROWS.forEach((r, i) => {
        const g = r[2](pG); const h = r[3](pH); const mx = Math.max(r[4](), 1);
        $(`rg${i}`).style.width = (g / mx) * 100 + "%"; $(`rh${i}`).style.width = (h / mx) * 100 + "%";
        $(`rv${i}`).textContent = Math.round(g) + " vs " + Math.round(h) + " " + r[1];
      });
    };

    const botonPlay = $<HTMLButtonElement>("play");
    botonPlay.onclick = () => {
      if (!playing && day >= maxDay()) day = 0;
      playing = !playing; botonPlay.textContent = playing ? "Pausa" : "Play";
    };
    slider.oninput = () => { day = +slider.value; };
    const botonesVel = [...root.querySelectorAll<HTMLButtonElement>("[data-s]")];
    botonesVel.forEach((b) => (b.onclick = () => { speed = +b.dataset.s!; botonesVel.forEach((x) => x.classList.toggle(s.on, x === b)); }));

    const save = () => { try { localStorage.setItem(CLAVE, JSON.stringify(V)); } catch { /* sin almacenamiento */ } marks(); kpis(); planDays(); day = Math.min(day, maxDay()); };
    $("form").innerHTML = CAMPOS.map(([k, l]) => `<label>${l}<input data-campo="${k}" type="number" min="1" step="1" inputmode="numeric" value="${V[k]}"></label>`).join("") +
      `<label>&nbsp;<button type="button" data-k="reset">Volver a los valores de ejemplo</button></label>`;
    const inputs = [...$("form").querySelectorAll<HTMLInputElement>("[data-campo]")];
    inputs.forEach((inp) => (inp.oninput = () => { const v = +inp.value; if (v > 0) { V[inp.dataset.campo as keyof Valores] = v; save(); } }));
    $("reset").onclick = () => { V = { ...DEF }; inputs.forEach((inp) => (inp.value = String(V[inp.dataset.campo as keyof Valores]))); save(); };
    marks(); kpis(); planDays();

    const resize = () => {
      const w = stage.clientWidth; const h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false); cam.aspect = w / h;
      const k = Math.max(1, 1.3 / cam.aspect);
      if (Math.abs(k - K) > 0.01) {
        K = k; fog.near = 6.5 * K; fog.far = 14 * K; ctl.maxDistance = 12 * K; goTo(curView);
        if (goal) { cam.position.copy(goal.p); ctl.target.copy(goal.t); }
        goal = null;
      }
      cam.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize); ro.observe(stage); resize();

    // Salto desde afuera (ensayo, links)
    saltar.current = (d: number) => { day = clamp(d, 0, maxDay()); playing = false; botonPlay.textContent = "Play"; slider.value = String(day); };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const inicio = performance.now();
    let previo = inicio;
    // arranca a mitad de camino para que se vea la diferencia apenas se abre
    day = 22; slider.value = String(day);
    let raf = 0;
    const loop = () => {
      const ahora = performance.now();
      const dt = Math.min((ahora - previo) / 1000, 0.1);
      previo = ahora;
      const t = reduce ? 0 : (ahora - inicio) / 1000;
      if (playing) {
        day += dt * 4 * speed;
        if (day >= maxDay()) { day = maxDay(); playing = false; botonPlay.textContent = "Play"; }
        slider.value = String(day);
      }
      const pG = clamp(day / V.dG); const pH = clamp(day / V.dH);
      updatePlant(G, pG, V.hG / Math.max(V.hG, V.hH), t);
      updatePlant(H, pH, V.hH / Math.max(V.hG, V.hH), t);
      if (goal) { cam.position.lerp(goal.p, 0.06); ctl.target.lerp(goal.t, 0.06); if (cam.position.distanceTo(goal.p) < 0.01) goal = null; }
      ctl.update(); renderer.render(scene, cam); ui(pG, pH);
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      ctl.removeEventListener("start", soltarMeta);
      ctl.dispose();
      saltar.current = null;
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
      });
      LEAFLETS.forEach((l) => l.g.dispose());
      budGeo.dispose();
      dotTex.dispose();
      renderer.dispose();
    };
  }, []);

  const Titulo = modo === "pagina" ? "h1" : "h2";

  return (
    <div ref={raiz} className={`${s.cmp} ${modo === "pagina" ? s.pagina : ""} oscuro`}>
      <header className={s.cabecera}>
        <div>
          <Titulo className={s.titulo}>La misma planta, en la mitad del tiempo</Titulo>
          <p className={s.sub}>Misma genética, misma luz y mismo riego. A la izquierda, un fertilizante genérico. A la derecha, el plan Holistic. Dale play y mirá crecer las dos.</p>
        </div>
        <div className={s.kpis}>
          <div className={s.kpi}><b data-k="kDias">30 vs 60</b><span>días a cosecha</span></div>
          <div className={s.kpi}><b data-k="kRinde">+73%</b><span>rinde por planta</span></div>
          <div className={s.kpi}><b data-k="kTric">+80%</b><span>tricomas</span></div>
        </div>
      </header>

      <div className={s.stage} data-k="stage">
        <canvas data-k="canvas" aria-label="Simulación 3D de dos plantas creciendo" />
        <div className={s.sinWebgl} data-k="sinwebgl" hidden>Este navegador no puede mostrar 3D. Probá con Chrome actualizado.</div>
        <div className={`${s.tag} ${s.tagL}`} data-k="tagG"><h3>Genérico</h3><div className={s.st}>Etapa: <b data-k="stG">Plántula</b></div><div className={s.done}>Lista para cosechar</div></div>
        <div className={`${s.tag} ${s.tagR}`} data-k="tagH"><h3>Holistic</h3><div className={s.st}>Etapa: <b data-k="stH">Plántula</b></div><span className={s.chip} data-k="chipH">Race 1</span><div className={s.done}>Lista para cosechar</div></div>
        <div className={s.hint}>Arrastrá para girar, rueda para acercar</div>
        <div className={s.vistas} role="group" aria-label="Vistas">
          <button type="button" className={s.on} data-v="general">Vista general</button>
          <button type="button" data-v="flores">Flores y tricomas</button>
          <button type="button" data-v="raices">Raíces y Trichoderma</button>
          <button type="button" data-k="fs">Pantalla completa</button>
        </div>
      </div>

      <div className={s.tiempo}>
        <button type="button" className={s.play} data-k="play">Play</button>
        <div className={s.track} data-k="track">
          <input type="range" data-k="slider" min="0" max="60" step="0.1" defaultValue="0" aria-label="Día de cultivo" />
        </div>
        <div className={s.dia}><span data-k="dayN">Día 0</span><small>de cultivo</small></div>
      </div>
      <div className={s.velocidad} role="group" aria-label="Velocidad">
        <button type="button" data-s="0.5">Lento</button>
        <button type="button" data-s="1" className={s.on}>Normal</button>
        <button type="button" data-s="2">Rápido</button>
      </div>

      <div className={s.grilla}>
        <section className={s.tarjeta}>
          <h3>Cómo van las dos plantas hoy</h3>
          <div className={s.leyenda}><span style={{ ["--c" as string]: "#b9a97a" }}>Genérico</span><span style={{ ["--c" as string]: "var(--verde)" }}>Holistic</span></div>
          <div data-k="rows" />
        </section>
        <section className={s.tarjeta}>
          <h3>Plan de nutrición Holistic</h3>
          <ul className={s.plan} data-k="plan" />
          <ul className={s.porque}>
            <li>Más raíz desde el día uno: la Trichoderma coloniza el sustrato y protege contra hongos.</li>
            <li>Floración más corta y pareja, con colas más densas.</li>
            <li>Más tricomas por flor, que es donde está la potencia.</li>
          </ul>
        </section>
      </div>

      <details className={s.tarjeta}>
        <summary>Editar los valores de ejemplo</summary>
        <div className={s.form} data-k="form" />
        <p className={s.nota}>Al cargar los resultados reales de los ensayos de Holistic, la simulación y los números se ajustan solos.</p>
      </details>
      <p className={s.nota}>Simulación ilustrativa. Todos los números son de ejemplo (60 días contra 30) y no son resultados medidos. Publicar solo con datos de ensayos reales.</p>
    </div>
  );
}
