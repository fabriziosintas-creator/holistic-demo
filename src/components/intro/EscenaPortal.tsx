"use client";
/* eslint-disable react-hooks/immutability -- en React Three Fiber se mutan objetos de three.js (luces, materiales, mallas) dentro de useFrame, fuera del ciclo de render de React. */

import { useMemo, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Noise, Vignette, ToneMapping } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { Camara, LucesNeon, tamanoPortal, PORTAL } from './comun'
import type { Estado } from './estado'
import { texturaPunto } from './texturas'

// Azar con semilla: las partículas salen iguales en cada render (regla de pureza de React)
function crearAzar(seed: number) {
  let x = seed
  return () => {
    x = (x * 16807) % 2147483647
    return (x - 1) / 2147483646
  }
}

// ---------- Marco de neón (4 tubos + esquinas), redimensionable por frame ----------
function NeonRect({ S, mode = 'main' }: { S: Estado; mode?: 'main' | 'wave' }) {
  const group = useRef<THREE.Group>(null)
  const { camera, size } = useThree()
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#000', toneMapped: false, transparent: mode !== 'main', blending: mode !== 'main' ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: mode === 'main' }),
    [mode],
  )
  const tube = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 16, 1, true), [])
  const ball = useMemo(() => new THREE.SphereGeometry(1, 16, 12), [])
  const r = mode === 'main' ? 0.024 : 0.018

  useFrame((state) => {
    const g = group.current
    if (!g) return
    let { hw, hh } = tamanoPortal(S, camera, size.width / size.height)
    let k = S.neon * (1 + S.latido * 1.5)
    if (mode === 'wave') {
      // onda de choque cuando el bidón cruza el portal
      const b = S.estallido
      const f = 1 + b * 0.9
      hw *= f
      hh *= f
      k = b > 0 && b < 1 ? Math.pow(1 - b, 2.2) * 2.2 : 0
    }
    // micro-parpadeo permanente del tubo de neón
    const t = state.clock.elapsedTime
    k *= 0.96 + Math.sin(t * 60) * 0.02 + (Math.sin(t * 7.3) > 0.985 ? -0.25 : 0)
    mat.color.setRGB(0.32 * k, 3.4 * k, 1.15 * k)
    mat.opacity = Math.min(1, k)
    g.visible = k > 0.001
    const [top, bottom, left, right, c1, c2, c3, c4, d1, d2] = g.children as THREE.Mesh[]
    const doors = Math.min(1, S.apertura / 0.22)
    const showDoors = mode === 'main' && S.apertura > 0 && doors < 1
    const ew = (hw - 0.03) * doors * doors * (3 - 2 * doors)
    d1.visible = d2.visible = showDoors
    d1.position.set(-ew, 0, 0.01); d1.scale.set(r * 1.4, hh * 2, r * 1.4)
    d2.position.set(ew, 0, 0.01); d2.scale.set(r * 1.4, hh * 2, r * 1.4)
    if (mode === 'main') k = Math.max(k, showDoors ? 1.2 : 0)
    top.position.set(0, hh, 0); top.scale.set(r, hw * 2, r)
    bottom.position.set(0, -hh, 0); bottom.scale.set(r, hw * 2, r)
    left.position.set(-hw, 0, 0); left.scale.set(r, hh * 2, r)
    right.position.set(hw, 0, 0); right.scale.set(r, hh * 2, r)
    ;([[c1, -1, -1], [c2, 1, -1], [c3, -1, 1], [c4, 1, 1]] as [THREE.Mesh, number, number][]).forEach(([m, sx, sy]) => {
      m.position.set(sx * hw, sy * hh, 0)
      m.scale.setScalar(r)
    })
  })

  return (
    <group ref={group}>
      <mesh geometry={tube} material={mat} rotation={[0, 0, Math.PI / 2]} />
      <mesh geometry={tube} material={mat} rotation={[0, 0, Math.PI / 2]} />
      <mesh geometry={tube} material={mat} />
      <mesh geometry={tube} material={mat} />
      <mesh geometry={ball} material={mat} />
      <mesh geometry={ball} material={mat} />
      <mesh geometry={ball} material={mat} />
      <mesh geometry={ball} material={mat} />
      <mesh geometry={tube} material={mat} visible={false} />
      <mesh geometry={tube} material={mat} visible={false} />
    </group>
  )
}

// ---------- Interior del portal: vórtice de energía ----------
const vortexFrag = /* glsl */ `
  uniform float uTime, uV, uNeon, uAspect;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    vec2 u = f*f*(3.0-2.0*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
  }
  float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
  void main(){
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    float r = length(p);
    float a = atan(p.y, p.x);
    float sw = a + 2.2 / (r + 0.15) * 0.35 - uTime * 0.6;
    vec2 q = vec2(cos(sw), sin(sw)) * r * 3.0;
    float n = fbm(q * 2.0 + vec2(0.0, -uTime * 0.5));
    float n2 = fbm(q * 4.0 - uTime * 0.3);
    float energy = pow(n * 0.7 + n2 * 0.5, 4.0) * 1.3;
    float core = exp(-r * 6.0) * 0.8;
    vec3 green = vec3(0.18, 1.0, 0.52);
    vec3 deep = vec3(0.01, 0.09, 0.04);
    vec3 col = deep * uV + green * (energy * uV + core * uV * uV);
    col += vec3(0.75, 1.0, 0.85) * pow(core, 3.0) * uV * 0.4;
    // resplandor del marco hacia adentro
    vec2 e = min(vUv, 1.0 - vUv);
    float edge = exp(-min(e.x * uAspect, e.y) * 28.0);
    col += green * edge * uNeon * 0.35;
    gl_FragColor = vec4(col, 1.0);
  }
`
function Vortex({ S }: { S: Estado }) {
  const mesh = useRef<THREE.Mesh>(null)
  const { camera, size } = useThree()
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uV: { value: 0 }, uNeon: { value: 0 }, uAspect: { value: PORTAL.hw / PORTAL.hh } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: vortexFrag,
        toneMapped: false,
      }),
    [],
  )
  useFrame((state) => {
    const { hw, hh } = tamanoPortal(S, camera, size.width / size.height)
    mesh.current?.scale.set(hw * 2, hh * 2, 1)
    mat.uniforms.uTime.value = state.clock.elapsedTime
    mat.uniforms.uV.value = S.vortice * (1 + S.latido) * (1 - S.apertura)
    mat.uniforms.uNeon.value = S.neon
  })
  return (
    <mesh ref={mesh} position={[0, 0, -0.03]} material={mat}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  )
}

// ---------- Partículas de ambiente (polvo luminoso) ----------
function Dust({ S, count = 1400 }: { S: Estado; count?: number }) {
  const warpZ = useRef(0)
  const { geo, mat } = useMemo(() => {
    const azar = crearAzar(7)
    const pos = new Float32Array(count * 3)
    const rnd = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (azar() - 0.5) * 12
      pos[i * 3 + 1] = (azar() - 0.5) * 9
      pos[i * 3 + 2] = -6 + azar() * 9
      rnd[i] = azar()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1))
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: { uTime: { value: 0 }, uAlpha: { value: 0 }, uZ: { value: 0 }, uWarp: { value: 0 }, uMap: { value: texturaPunto() }, uPx: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float aRnd;
        uniform float uTime, uZ, uWarp, uPx;
        varying float vR; varying float vTw;
        void main(){
          vec3 p = position;
          p.y += mod(uTime * (0.05 + aRnd * 0.12) + aRnd * 9.0, 9.0) - 4.5 - position.y * 0.0;
          p.x += sin(uTime * 0.3 + aRnd * 20.0) * 0.15;
          p.z = mod(p.z + uZ + 6.0, 9.5) - 6.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float sz = (0.6 + aRnd * aRnd * 2.6) * (1.0 + uWarp * 2.0);
          gl_PointSize = sz * uPx * 18.0 / -mv.z;
          vR = aRnd;
          vTw = 0.55 + 0.45 * sin(uTime * (1.5 + aRnd * 4.0) + aRnd * 40.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; uniform float uAlpha;
        varying float vR; varying float vTw;
        void main(){
          float a = texture2D(uMap, gl_PointCoord).a;
          vec3 c = mix(vec3(0.35, 1.0, 0.6), vec3(1.0), step(0.82, vR));
          gl_FragColor = vec4(c * 1.6, a * uAlpha * vTw);
        }`,
    })
    return { geo, mat }
  }, [count])
  useFrame((state, dt) => {
    warpZ.current += dt * (0.08 + S.warp * S.warp * 22)
    mat.uniforms.uTime.value = state.clock.elapsedTime
    mat.uniforms.uZ.value = warpZ.current
    mat.uniforms.uWarp.value = S.warp
    mat.uniforms.uPx.value = state.gl.getPixelRatio() * (state.size.height / 900) * 3
    mat.uniforms.uAlpha.value = Math.min(1, S.particulas + S.warp * 0.6) * (1 - S.apertura * 0.6)
  })
  return <points geometry={geo} material={mat} frustumCulled={false} />
}

// ---------- Chispas al cruzar el portal ----------
function Sparks({ S, count = 520 }: { S: Estado; count?: number }) {
  const { geo, mat } = useMemo(() => {
    const azar = crearAzar(11)
    const p0 = new Float32Array(count * 3)
    const vel = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const a = azar() * Math.PI * 2
      const rr = 0.25 + azar() * 0.55
      p0[i * 3] = Math.cos(a) * rr * 0.9
      p0[i * 3 + 1] = Math.sin(a) * rr * 1.2
      p0[i * 3 + 2] = 0
      const sp = 0.8 + azar() * 3.2
      vel[i * 3] = Math.cos(a) * sp
      vel[i * 3 + 1] = Math.sin(a) * sp * 0.9 + 0.3
      vel[i * 3 + 2] = 0.5 + azar() * 3.5
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(p0, 3))
    geo.setAttribute('aVel', new THREE.BufferAttribute(vel, 3))
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: { uT: { value: 0 }, uOn: { value: 0 }, uMap: { value: texturaPunto() }, uPx: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aVel; uniform float uT, uPx, uOn; varying float vA;
        void main(){
          float t = uT * 1.6;
          vec3 p = position + aVel * (1.0 - exp(-t * 2.2)) * 0.9 + vec3(0.0, -0.35 * t * t, 0.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uPx * 22.0 / -mv.z * (1.0 - uT);
          vA = pow(1.0 - uT, 1.5) * uOn;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; varying float vA;
        void main(){ float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vec3(0.7,1.0,0.8) * 2.5, a * vA); }`,
    })
    return { geo, mat }
  }, [count])
  useFrame((state) => {
    mat.uniforms.uT.value = S.estallido
    mat.uniforms.uPx.value = state.gl.getPixelRatio() * (state.size.height / 900) * 3
    mat.uniforms.uOn.value = S.estallido > 0 && S.estallido < 1 ? 1 : 0
  })
  return <points geometry={geo} material={mat} frustumCulled={false} />
}

// ---------- Destello cuando los bidones se funden en uno ----------
function Destello({ S }: { S: Estado }) {
  const ref = useRef<THREE.Mesh>(null)
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: texturaPunto(), color: new THREE.Color(0.25, 1.1, 0.55), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    [],
  )
  useFrame(() => {
    const f = S.fusion
    mat.opacity = f
    ref.current?.scale.setScalar(1.2 + f * 2.6)
  })
  return (
    <mesh ref={ref} position={[0, 0.05, 1.4]} material={mat}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  )
}

// ---------- Recorte HTML: "agujero" en el canvas con la forma del portal ----------
function HoleSync({ S, wrapperRef }: { S: Estado; wrapperRef: RefObject<HTMLDivElement | null> }) {
  const { camera, size } = useThree()
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const el = wrapperRef.current
    if (!el) return
    if (S.apertura <= 0.0005) {
      el.style.clipPath = 'none'
      return
    }
    const { hw, hh } = tamanoPortal(S, camera, size.width / size.height)
    // apertura tipo "compuerta": el agujero se abre desde el centro y luego acompaña al marco
    const doors = Math.min(1, S.apertura / 0.22)
    const ew = (hw - 0.03) * (doors * doors * (3 - 2 * doors))
    v.set(-ew, hh - 0.03, 0).project(camera)
    const x0 = ((v.x + 1) / 2) * size.width
    const y0 = ((1 - v.y) / 2) * size.height
    v.set(ew, -(hh - 0.03), 0).project(camera)
    const x1 = ((v.x + 1) / 2) * size.width
    const y1 = ((1 - v.y) / 2) * size.height
    const W = size.width
    const H = size.height
    el.style.clipPath = `path(evenodd, "M-2 -2H${W + 2}V${H + 2}H-2Z M${x0} ${y0}H${x1}V${y1}H${x0}Z")`
  })
  return null
}

function Post() {
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur intensity={1.35} luminanceThreshold={0.5} luminanceSmoothing={0.25} radius={0.78} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.35} />
      <Vignette offset={0.22} darkness={0.82} />
    </EffectComposer>
  )
}

export default function EscenaPortal({ S, wrapperRef }: { S: Estado; wrapperRef: RefObject<HTMLDivElement | null> }) {
  return (
    <>
      <color attach="background" args={['#020302']} />
      <fog attach="fog" args={['#020302', 6.5, 13]} />
      <Camara S={S} />
      <LucesNeon S={S} />
      <Vortex S={S} />
      <NeonRect S={S} />
      <NeonRect S={S} mode="wave" />
      <Destello S={S} />
      <Dust S={S} />
      <Sparks S={S} />
      <HoleSync S={S} wrapperRef={wrapperRef} />
      <Post />
    </>
  )
}
