"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// El 3D (three, shaders, postproceso) se descarga solo cuando la intro se va a ver.
const IntroPortal = dynamic(() => import("./IntroPortal"), { ssr: false });

const COOKIE = "holistic_intro";

/**
 * Muestra la intro una sola vez, justo después de entrar con la contraseña
 * (la ruta /api/acceso deja la cookie holistic_intro). Para verla a mano: ?intro
 */
export function IntroLogin() {
  const [ver, setVer] = useState(false);

  useEffect(() => {
    const porCookie = document.cookie.split("; ").some((c) => c === `${COOKIE}=1`);
    const porUrl = new URLSearchParams(location.search).has("intro");
    if (porCookie) document.cookie = `${COOKIE}=; path=/; max-age=0`;
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la cookie y la URL solo se leen en el navegador, después de hidratar
    if ((porCookie || porUrl) && !reducido) setVer(true);
  }, []);

  return ver ? <IntroPortal alTerminar={() => setVer(false)} /> : null;
}
