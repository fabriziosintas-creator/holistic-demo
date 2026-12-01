import gsap from "gsap";

/** Estado compartido por los dos canvas. GSAP anima números planos y cada
 *  canvas los lee en useFrame: todo queda sincronizado sin re-renders de React. */
export type Estado = {
  neon: number; particulas: number; vortice: number; estallido: number;
  latido: number; apertura: number; warp: number; alfaPortal: number;
  camZ: number; camX: number; camY: number;
  bx: number; by: number; bz: number; bry: number; brx: number; bscale: number;
  recorte: number; barrido: number; vuelo: number; alfaBidon: number;
  fila: number; giroFila: number; fusion: number;
};

export const crearEstado = (): Estado => ({
  neon: 0, particulas: 0, vortice: 0, estallido: 0, latido: 0, apertura: 0, warp: 0, alfaPortal: 1,
  camZ: 9.5, camX: 0.35, camY: 0.15,
  bx: 0.05, by: -0.05, bz: -2.6, bry: -2.6, brx: 0.18, bscale: 0.92,
  recorte: 1, barrido: -1, vuelo: 0, alfaBidon: 1,
  fila: 0, giroFila: 0, fusion: 0,
});

export type Sonido = { encender(): void; whoosh(): void; abrir(): void; aterrizar(): void; parar(): void };

export function lineaDeTiempo(S: Estado, h: { alRevelar: () => void; alAterrizar: () => void; alTerminar: () => void; sfx?: Sonido | null }) {
  const tl = gsap.timeline({ defaults: { ease: "power2.out" }, onComplete: h.alTerminar });
  const sfx = h.sfx;

  // 1 · Oscuridad → el neón arranca con parpadeo de tubo
  tl.call(() => sfx?.encender(), [], 0.35);
  tl.to(S, {
    keyframes: [
      { neon: 0.85, duration: 0.05 }, { neon: 0.05, duration: 0.09 }, { neon: 0.7, duration: 0.04 },
      { neon: 0.15, duration: 0.12 }, { neon: 1, duration: 0.06 }, { neon: 0.55, duration: 0.05 }, { neon: 1, duration: 0.35 },
    ],
    ease: "none",
  }, 0.35);
  tl.to(S, { particulas: 1, duration: 2.2, ease: "sine.inOut" }, 0.2);
  // 2 · Push-in lento de cámara
  tl.to(S, { camZ: 7, camX: 0, camY: 0, duration: 4.2, ease: "power2.inOut" }, 0);
  // 3 · El portal se carga
  tl.to(S, { vortice: 1, duration: 1.4, ease: "power2.in" }, 1.2);

  // 4 · El bidón cruza el portal
  tl.call(() => sfx?.whoosh(), [], 2.15);
  tl.to(S, { bz: 1.55, duration: 1.5, ease: "expo.out" }, 2.2);
  tl.to(S, { bry: 0, duration: 1.6, ease: "power3.out" }, 2.2);
  tl.to(S, { brx: 0.02, by: 0.05, bscale: 1, duration: 1.6, ease: "power3.out" }, 2.2);
  tl.to(S, { estallido: 1, duration: 1.6, ease: "none" }, 2.25);
  tl.set(S, { recorte: 0 }, 3.1);
  tl.to(S, { vortice: 0.45, duration: 1.0, ease: "sine.out" }, 2.7);

  // 5 · La línea completa: los otros bidones salen de atrás y quedan en fila
  tl.call(() => sfx?.whoosh(), [], 3.3);
  tl.to(S, { fila: 1, duration: 1.0, ease: "power3.out" }, 3.35);
  tl.to(S, { camZ: 8.4, duration: 1.1, ease: "power2.inOut" }, 3.3);
  tl.to(S, { camZ: 7, duration: 0.9, ease: "power2.inOut" }, 5.6);
  tl.to(S, { barrido: 1, duration: 1.3, ease: "power1.inOut" }, 3.9);
  tl.to(S, { bry: -0.22, duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: 1 }, 4.2);

  // 6 · Se vuelven a juntar en uno solo, con un destello
  tl.to(S, { fila: 0, duration: 0.75, ease: "power3.in" }, 5.6);
  tl.to(S, { giroFila: Math.PI * 2, duration: 0.75, ease: "power2.in" }, 5.6);
  tl.to(S, { fusion: 1, duration: 0.12, ease: "power2.out" }, 6.32);
  tl.to(S, { fusion: 0, duration: 0.7, ease: "power2.out" }, 6.44);
  tl.to(S, { bscale: 1.08, duration: 0.14, ease: "power2.out", yoyo: true, repeat: 1 }, 6.32);

  // 7 · Late, se abre como compuerta y revela el panel; el bidón entra a la web
  tl.to(S, { latido: 1, duration: 0.22, ease: "power2.in", yoyo: true, repeat: 1 }, 6.45);
  tl.call(() => { sfx?.abrir(); h.alRevelar(); }, [], 6.7);
  tl.to(S, { apertura: 1, duration: 1.4, ease: "power3.inOut" }, 6.7);
  tl.to(S, { warp: 1, duration: 1.2, ease: "power2.in" }, 6.7);
  tl.to(S, { particulas: 0, duration: 1.0, ease: "power2.in" }, 7.0);
  tl.to(S, { vuelo: 1, duration: 1.45, ease: "power3.inOut" }, 6.8);
  tl.to(S, { alfaPortal: 0, duration: 0.45, ease: "power1.out" }, 7.8);
  tl.call(() => { sfx?.aterrizar(); h.alAterrizar(); }, [], 8.25);
  tl.to(S, { alfaBidon: 0, duration: 0.4, ease: "power1.inOut" }, 8.3);
  return tl;
}
