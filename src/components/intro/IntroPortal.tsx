"use client";
/* eslint-disable react-hooks/immutability -- en React Three Fiber se mutan objetos de three.js (luces, materiales, mallas) dentro de useFrame, fuera del ciclo de render de React. */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Canvas, useFrame, type RootState } from "@react-three/fiber";
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import EscenaPortal from "./EscenaPortal";
import EscenaBidon, { type FotosBidon } from "./EscenaBidon";
import { FOV } from "./comun";
import { crearEstado, lineaDeTiempo, type Estado } from "./estado";
import { crearSonido } from "./sonido";
import s from "./intro.module.css";

RectAreaLightUniformsLib.init();

/**
 * Intro de bienvenida después del login: se enciende un portal de neón, el bidón Race
 * lo cruza, aparece la línea completa (verde, celeste y rosa) en fila, los tres se funden
 * en uno y el portal se abre como compuerta mostrando el panel. Si la página tiene un
 * <img data-bidon-destino> el bidón aterriza ahí y se funde con esa foto; si no, sigue
 * de largo hacia la cámara y se desvanece.
 */
export default function IntroPortal({ alTerminar, fotos }: { alTerminar: () => void; fotos?: FotosBidon }) {
  const S = useMemo(() => crearEstado(), []);
  const [listos, setListos] = useState(0);
  const overlay = useRef<HTMLDivElement>(null);
  const capaBidon = useRef<HTMLDivElement>(null);
  const terminado = useRef(false);
  const sfx = useRef<ReturnType<typeof crearSonido>>(null);

  const terminar = useCallback(() => {
    if (terminado.current) return;
    terminado.current = true;
    sfx.current?.parar();
    const html = document.documentElement;
    html.classList.remove("intro-activa", "intro-revela");
    alTerminar();
  }, [alTerminar]);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("intro-activa");
    window.scrollTo(0, 0);
    return () => html.classList.remove("intro-activa", "intro-revela");
  }, []);

  useEffect(() => {
    if (listos < 2) return;
    sfx.current = crearSonido();
    const tl = lineaDeTiempo(S, {
      sfx: sfx.current,
      alRevelar: () => document.documentElement.classList.add("intro-revela"),
      // la foto del Inicio aparece mientras el bidón 3D se desvanece encima
      alAterrizar: () => document.documentElement.classList.remove("intro-activa"),
      alTerminar: terminar,
    });
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && saltar();
    const saltar = () => {
      tl.kill();
      terminar();
    };
    window.addEventListener("keydown", tecla);
    (window as unknown as { __saltarIntro?: () => void }).__saltarIntro = saltar;
    const congelar = new URLSearchParams(location.search).get("intro-t");
    if (congelar) tl.pause().seek(Number(congelar), false);
    return () => {
      tl.kill();
      window.removeEventListener("keydown", tecla);
    };
  }, [listos, S, terminar]);

  const alCrear = useCallback(({ gl, scene, camera }: RootState) => {
    gl.compile(scene, camera);
    requestAnimationFrame(() => setListos((n) => n + 1));
  }, []);

  const camara = { fov: FOV, position: [0, 0, 9.5] as [number, number, number], near: 0.1, far: 60 };

  return createPortal(
    <>
      <div className={s.overlay} ref={overlay}>
        <Canvas dpr={[1, 2]} camera={camara} gl={{ antialias: false, powerPreference: "high-performance", stencil: false }} onCreated={alCrear}>
          <EscenaPortal S={S} wrapperRef={overlay} />
          <Fundido S={S} el={overlay} campo="alfaPortal" />
        </Canvas>
        <button type="button" className={s.saltar} onClick={() => (window as unknown as { __saltarIntro?: () => void }).__saltarIntro?.()}>
          Saltar intro
        </button>
      </div>
      <div className={s.capaBidon} ref={capaBidon}>
        <Canvas dpr={[1, 2]} camera={camara} gl={{ alpha: true, antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }} onCreated={alCrear}>
          <EscenaBidon S={S} fotos={fotos} />
        </Canvas>
      </div>
    </>,
    document.body,
  );
}

/** Fundido por CSS de una capa, leyendo el estado en cada cuadro (sin re-render). */
function Fundido({ S, el, campo }: { S: Estado; el: React.RefObject<HTMLDivElement | null>; campo: "alfaPortal" }) {
  useFrame(() => {
    if (el.current) el.current.style.opacity = String(S[campo]);
  });
  return null;
}
