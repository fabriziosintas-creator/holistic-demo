"use client";

import { useEffect, useState } from "react";

/** Origen en la red local: así el QR se abre desde un celular conectado al mismo Wi-Fi. */
export const ORIGEN_RED = "http://192.168.1.43:3000";

/**
 * Origen para armar links de QR. Se calcula en el navegador (useEffect) para no
 * romper la hidratación: si la demo corre en localhost, usa la IP de la red.
 */
export function useOrigen(): string {
  const [origen, setOrigen] = useState(ORIGEN_RED);
  useEffect(() => {
    const o = window.location.hostname === "localhost" ? ORIGEN_RED : window.location.origin;
    const id = window.setTimeout(() => setOrigen(o), 0);
    return () => window.clearTimeout(id);
  }, []);
  return origen;
}
