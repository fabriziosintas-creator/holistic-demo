"use client";

// Gemelo digital de la sala en 3D (vista isométrica). La sala es la mitad foto
// de la etiqueta: oscura, con las macetas de plástico blanco como el bidón, las
// plantas del color de su genética, las barras LED que se prenden con el equipo
// "Luces" y la humedad como una niebla leve (más humedad, más niebla al fondo).
// Banderas de carrera sobre las plantas con problema (amarilla: observación,
// roja: zona con mal clima). Las macetas se tocan para ver la ficha y se
// arrastran para moverlas. Solo dibuja cuando algo cambia (frameloop "demand").
// Se carga solo en el cliente (next/dynamic con ssr: false).

import { Edges } from "@react-three/drei";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import s from "./Gemelo3D.module.css";

export interface Maceta {
  id: string;
  /** Posición en el plano de la sala (columna, fila). */
  x: number;
  y: number;
  /** Color de la planta (hex). */
  color: string;
  nombre: string;
  bandera?: "amarilla" | "roja";
}

export interface ZonaPiso {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
}

type Desde = { x: number; y: number };

export interface Gemelo3DProps {
  cols: number;
  filas: number;
  macetas: Maceta[];
  zonas: ZonaPiso[];
  luces: boolean;
  /** Humedad relativa de la sala (%): define la densidad de la niebla. */
  humedad: number;
  /** Altura de las plantas según la etapa (1 = floración). */
  alto: number;
  sel: string | null;
  quieto: boolean;
  onSel: (id: string) => void;
  onMover: (id: string, x: number, y: number, final: boolean, desde?: Desde) => void;
  fallback?: ReactNode;
}

const CAM: [number, number, number] = [10, 9, 10];
const DIST = Math.hypot(...CAM);
const ALTURA_LED = 2.5;
// La escena baja para que piso + barras LED queden centrados en la vista isométrica.
const PISO_Y = -1.25;
const PISO = new THREE.Plane(new THREE.Vector3(0, 1, 0), -PISO_Y);
const PUNTO = new THREE.Vector3();

const FONDO = "#0d100e";
const NIEBLA_APAGADA = new THREE.Color("#141816");
const NIEBLA_PRENDIDA = new THREE.Color("#58625b");
const AMARILLA = "#f1b82d";
const ROJA = "#d63a2f";
const PLASTICO = "#ebe9e2";

type Capturable = { setPointerCapture: (id: number) => void; releasePointerCapture: (id: number) => void };

/** Ajusta el zoom de la cámara ortográfica para que entre toda la sala. */
function Encuadre({ ancho, fondo }: { ancho: number; fondo: number }) {
  useFrame(({ camera, size }) => {
    const w = (ancho + fondo) / Math.SQRT2;
    const h = 0.38 * (ancho + fondo) + 0.84 * (ALTURA_LED + 0.3);
    const z = Math.min(size.width / (w * 1.22), size.height / (h * 1.22));
    if (Math.abs(camera.zoom - z) > 0.001) {
      camera.zoom = z;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

/** Luz de los LED, ambiente, barras y color de la niebla: se prenden con una rampa corta. */
function Luces({ on, quieto, ancho, fondo, filas }: { on: boolean; quieto: boolean; ancho: number; fondo: number; filas: number }) {
  const led = useRef<THREE.DirectionalLight>(null);
  const amb = useRef<THREE.AmbientLight>(null);
  const barras = useRef<THREE.Group>(null);
  const nivel = useRef(on ? 1 : 0);
  const medio = Math.max(ancho, fondo) / 2 + 1;
  const invalidate = useThree((st) => st.invalidate);

  // La cámara de sombras de los LED abarca toda la sala.
  useEffect(() => {
    const l = led.current;
    if (!l) return;
    const c = l.shadow.camera;
    c.left = -medio;
    c.right = medio;
    c.top = medio;
    c.bottom = -medio;
    c.near = 1;
    c.far = 20;
    c.updateProjectionMatrix();
    invalidate();
  }, [medio, invalidate]);

  useFrame((state, delta) => {
    if (!led.current || !amb.current || !barras.current) return;
    const meta = on ? 1 : 0;
    const k = quieto ? 1 : 1 - Math.exp(-Math.min(delta, 0.1) * 6);
    nivel.current += (meta - nivel.current) * k;
    if (Math.abs(meta - nivel.current) < 0.003) nivel.current = meta;
    else state.invalidate();
    const n = nivel.current;
    led.current.intensity = 3.2 * n;
    amb.current.intensity = 0.35 + 0.8 * n;
    for (const b of barras.current.children) {
      const m = (b as THREE.Mesh).material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 1.25 * n;
    }
    if (state.scene.fog) state.scene.fog.color.copy(NIEBLA_APAGADA).lerp(NIEBLA_PRENDIDA, n);
  });

  // Una barra LED sobre cada fila de macetas.
  const zs = Array.from({ length: filas }, (_, i) => i - (filas - 1) / 2);
  return (
    <>
      <ambientLight ref={amb} color="#e9efe9" />
      {/* Luz de relleno tenue desde la cámara: con las luces apagadas la sala se sigue leyendo */}
      <directionalLight position={[8, 6, 10]} intensity={0.6} color="#cfe6d5" />
      <directionalLight
        ref={led}
        position={[1.2, 9, 1.8]}
        color="#fff3e0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      <group ref={barras} position={[0, PISO_Y, 0]}>
        {zs.map((z) => (
          <mesh key={z} position={[0, ALTURA_LED, z]}>
            <boxGeometry args={[ancho - 1, 0.07, 0.2]} />
            <meshStandardMaterial color="#232725" emissive="#fff2d8" roughness={0.45} />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** Piso, grilla, paredes del fondo, zonas con mal clima y la puerta. */
function Sala({ ancho, fondo, cols, filas, zonas }: { ancho: number; fondo: number; cols: number; filas: number; zonas: ZonaPiso[] }) {
  // La grilla del plano (una celda por maceta). Se arma una vez por tamaño de sala.
  const grilla = useMemo(() => {
    const lineas: number[] = [];
    for (let i = 0; i <= cols; i++) {
      const x = i - cols / 2;
      lineas.push(x, 0.003, -fondo / 2, x, 0.003, fondo / 2);
    }
    for (let j = 0; j <= filas; j++) {
      const z = j - filas / 2;
      lineas.push(-ancho / 2, 0.003, z, ancho / 2, 0.003, z);
    }
    return new Float32Array(lineas);
  }, [ancho, fondo, cols, filas]);
  const ox = (cols - 1) / 2;
  const oz = (filas - 1) / 2;
  return (
    <group position={[0, PISO_Y, 0]}>
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <boxGeometry args={[ancho, 0.12, fondo]} />
        <meshStandardMaterial color="#2a2f2b" roughness={0.92} />
      </mesh>
      <lineSegments key={`${cols}x${filas}`}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[grilla, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#3d4540" />
      </lineSegments>
      {/* Paredes bajas del fondo y del costado, de plástico blanco como el bidón (la sala abierta hacia la cámara) */}
      <mesh position={[0, 0.5, -fondo / 2 - 0.04]} receiveShadow>
        <boxGeometry args={[ancho + 0.08, 1, 0.08]} />
        <meshStandardMaterial color="#d8d5cc" roughness={0.7} />
      </mesh>
      <mesh position={[-ancho / 2 - 0.04, 0.5, 0]} receiveShadow>
        <boxGeometry args={[0.08, 1, fondo]} />
        <meshStandardMaterial color="#d8d5cc" roughness={0.7} />
      </mesh>
      {zonas.map((z, i) => (
        <mesh key={i} position={[(z.x0 + z.x1) / 2 - ox, 0.006, (z.y0 + z.y1) / 2 - oz]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[z.x1 - z.x0, z.y1 - z.y0]} />
          <meshBasicMaterial color={z.color} transparent opacity={0.3} depthWrite={false} />
          <Edges color={z.color} />
        </mesh>
      ))}
      {/* La puerta: el umbral en el borde de adelante, al medio (como en el plano) */}
      <mesh position={[0, 0.01, fondo / 2 - 0.05]}>
        <boxGeometry args={[1.1, 0.02, 0.1]} />
        <meshBasicMaterial color="#8d958f" />
      </mesh>
    </group>
  );
}

/** Banderín de carrera clavado en la planta. */
function Banderin({ color, altura }: { color: string; altura: number }) {
  return (
    <group position={[0.2, altura, 0.2]}>
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.54, 6]} />
        <meshStandardMaterial color="#e9e7e0" />
      </mesh>
      <mesh position={[0.12, 0.45, 0]} rotation-y={Math.PI / 4}>
        <planeGeometry args={[0.24, 0.15]} />
        <meshBasicMaterial color={color} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export default function Gemelo3D({ cols, filas, macetas, zonas, luces, humedad, alto, sel, quieto, onSel, onMover, fallback }: Gemelo3DProps) {
  const [hover, setHover] = useState<string | null>(null);
  const drag = useRef<{ id: string; sx: number; sy: number; movio: boolean; desde: Desde } | null>(null);
  const ancho = cols + 1;
  const fondo = filas + 1;
  const ox = (cols - 1) / 2;
  const oz = (filas - 1) / 2;

  useEffect(() => () => {
    document.body.style.cursor = "";
  }, []);

  // Niebla lineal: casi nada adelante y más al fondo; sube con la humedad (40 a 80%).
  const t = Math.min(1, Math.max(0, (humedad - 40) / 40));
  const radio = 0.6 * ((ancho + fondo) / 2) + 1;
  const alFondo = 0.05 + 0.5 * t;
  const alFrente = 0.18 * t;
  const tramo = (2 * radio) / (alFondo - alFrente);
  const cerca = DIST - radio - alFrente * tramo;

  // Rayo del puntero → punto del piso → columna y fila del plano.
  const alPlano = (ray: THREE.Ray) => {
    const p = ray.intersectPlane(PISO, PUNTO);
    if (!p) return null;
    return { x: Math.max(-0.4, Math.min(cols - 0.6, p.x + ox)), y: Math.max(-0.4, Math.min(filas - 0.6, p.z + oz)) };
  };

  const tope = 0.38 + 1.1 * alto;
  const anclaPuerta = useRef<THREE.Group>(null);
  const anclaSel = useRef<THREE.Group>(null);
  const rotPuerta = useRef<HTMLSpanElement>(null);
  const rotSel = useRef<HTMLSpanElement>(null);
  const macetaSel = macetas.find((m) => m.id === sel);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
    <Canvas
      orthographic
      flat
      shadows="percentage"
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ position: CAM, zoom: 40, near: 0.1, far: 80 }}
      gl={{ antialias: true }}
      fallback={fallback}
    >
      <color attach="background" args={[FONDO]} />
      <fog attach="fog" args={[NIEBLA_PRENDIDA, cerca, cerca + tramo]} />
      <Encuadre ancho={ancho} fondo={fondo} />
      <Luces on={luces} quieto={quieto} ancho={ancho} fondo={fondo} filas={filas} />
      <Sala ancho={ancho} fondo={fondo} cols={cols} filas={filas} zonas={zonas} />

      <group position={[0, PISO_Y, 0]}>
        {macetas.map((m) => {
          const esSel = sel === m.id;
          const encima = hover === m.id;
          return (
            <group
              key={m.id}
              position={[m.x - ox, 0, m.y - oz]}
              scale={encima && !esSel ? 1.06 : 1}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHover(m.id);
                document.body.style.cursor = "grab";
              }}
              onPointerOut={() => {
                setHover((h) => (h === m.id ? null : h));
                if (!drag.current) document.body.style.cursor = "";
              }}
              onPointerDown={(e: ThreeEvent<PointerEvent>) => {
                e.stopPropagation();
                (e.target as unknown as Capturable).setPointerCapture(e.pointerId);
                drag.current = { id: m.id, sx: e.nativeEvent.clientX, sy: e.nativeEvent.clientY, movio: false, desde: { x: m.x, y: m.y } };
                document.body.style.cursor = "grabbing";
              }}
              onPointerMove={(e: ThreeEvent<PointerEvent>) => {
                const d = drag.current;
                if (!d || d.id !== m.id) return;
                if (!d.movio && Math.hypot(e.nativeEvent.clientX - d.sx, e.nativeEvent.clientY - d.sy) < 5) return;
                d.movio = true;
                const c = alPlano(e.ray);
                if (c) onMover(m.id, c.x, c.y, false);
              }}
              onPointerUp={(e: ThreeEvent<PointerEvent>) => {
                // Con la captura, la maceta que se arrastra recibe el "soltar" aunque caiga sobre otra.
                const d = drag.current;
                if (!d || d.id !== m.id) return;
                e.stopPropagation();
                drag.current = null;
                (e.target as unknown as Capturable).releasePointerCapture(e.pointerId);
                document.body.style.cursor = "grab";
                if (d.movio) {
                  const c = alPlano(e.ray);
                  if (c) onMover(m.id, Math.round(c.x * 2) / 2, Math.round(c.y * 2) / 2, true, d.desde);
                }
                onSel(m.id);
              }}
              onLostPointerCapture={() => {
                // Se soltó fuera de la ventana: queda donde estaba al último movimiento.
                if (drag.current?.id === m.id) drag.current = null;
              }}
            >
              {/* Maceta: plástico blanco mate, como el bidón */}
              <mesh position={[0, 0.21, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.31, 0.25, 0.42, 20]} />
                <meshStandardMaterial color={PLASTICO} roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.415, 0]} rotation-x={-Math.PI / 2}>
                <circleGeometry args={[0.29, 20]} />
                <meshStandardMaterial color="#3a2e24" roughness={1} />
              </mesh>
              {/* Planta low-poly: dos conos facetados del color de la genética */}
              <mesh position={[0, 0.38 + 0.4 * alto, 0]} castShadow>
                <coneGeometry args={[0.4, 0.8 * alto, 7]} />
                <meshStandardMaterial color={m.color} roughness={0.8} flatShading />
              </mesh>
              <mesh position={[0, 0.38 + 0.775 * alto, 0]} castShadow>
                <coneGeometry args={[0.28, 0.65 * alto, 7]} />
                <meshStandardMaterial color={m.color} roughness={0.8} flatShading />
              </mesh>
              {m.bandera && <Banderin color={m.bandera === "roja" ? ROJA : AMARILLA} altura={tope - 0.25} />}
              {esSel && (
                <>
                  <mesh position={[0, 0.012, 0]} rotation-x={-Math.PI / 2}>
                    <ringGeometry args={[0.42, 0.5, 40]} />
                    <meshBasicMaterial color="#f3f1ea" />
                  </mesh>
                  {/* Ancla del rótulo de la maceta elegida (el rótulo es HTML fuera del lienzo) */}
                  <group ref={anclaSel} position={[0, tope + 0.55, 0]} />
                </>
              )}
            </group>
          );
        })}
      </group>
      <group ref={anclaPuerta} position={[0, PISO_Y, fondo / 2 + 0.45]} />
      <Proyector pares={[[anclaPuerta, rotPuerta], [anclaSel, rotSel]]} />
    </Canvas>
    {/* Rótulos en HTML común, ubicados proyectando su ancla 3D a la pantalla en cada cuadro.
        (No se usa <Html> de drei: crea su propia raíz de React y falla al desmontar el lienzo.) */}
    <span ref={rotPuerta} className={s.puerta} style={{ position: "absolute", left: 0, top: 0, visibility: "hidden", pointerEvents: "none" }}>Puerta</span>
    <span ref={rotSel} className={s.etqPlanta} style={{ position: "absolute", left: 0, top: 0, visibility: "hidden", pointerEvents: "none" }}>
      {macetaSel ? `${macetaSel.id} · ${macetaSel.nombre}` : ""}
    </span>
    </div>
  );
}

/** Ubica cada rótulo HTML sobre su ancla 3D (proyección de la cámara a píxeles del lienzo).
 *  Escribe el estilo de los rótulos dentro de useFrame, fuera del render de React. */
/* eslint-disable react-hooks/immutability -- se mueve el DOM de los rótulos en cada cuadro, no durante el render */
function Proyector({ pares }: { pares: [RefObject<THREE.Group | null>, RefObject<HTMLSpanElement | null>][] }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    for (const [ancla, rotulo] of pares) {
      const el = rotulo.current;
      if (!el) continue;
      if (!ancla.current) { el.style.visibility = "hidden"; continue; }
      ancla.current.getWorldPosition(v);
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      el.style.visibility = "visible";
    }
  });
  return null;
}
/* eslint-enable react-hooks/immutability */
