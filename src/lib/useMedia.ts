"use client";

import { useSyncExternalStore } from "react";

/** Media query sin desajustes de hidratación: en el servidor devuelve `enServidor`. */
export function useMedia(consulta: string, enServidor: boolean): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const m = window.matchMedia(consulta);
      m.addEventListener("change", avisar);
      return () => m.removeEventListener("change", avisar);
    },
    () => window.matchMedia(consulta).matches,
    () => enServidor,
  );
}
