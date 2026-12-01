"use client";

// Ayudas para el 3D de la marca: saber si el navegador tiene WebGL (si no, se
// muestra la foto) y si el lienzo está en pantalla (si no, deja de dibujar).

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

let soporte: boolean | null = null;

function detectar(): boolean {
  if (soporte !== null) return soporte;
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
    soporte = !!gl;
    // Se suelta el contexto de prueba: el navegador tiene un límite de contextos abiertos.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    soporte = false;
  }
  return soporte;
}

const sinCambios = () => () => {};

/** true si se puede dibujar en WebGL. En el servidor asume que sí (el 3D se carga solo en el cliente). */
export function useWebGL(): boolean {
  return useSyncExternalStore(sinCambios, detectar, () => true);
}

/** true mientras el elemento está en pantalla (o cerca): fuera de pantalla el 3D no dibuja. */
export function useEnPantalla(ref: RefObject<Element | null>, margen = "160px"): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: margen });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margen]);
  return visible;
}
