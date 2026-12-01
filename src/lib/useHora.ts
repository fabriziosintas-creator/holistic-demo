"use client";

import { useSyncExternalStore } from "react";

// La hora de la pantalla del Controlador H. En el servidor no hay hora: se muestra
// "--:--" y el navegador la completa al hidratar (sin desajustes).
const suscribir = (avisar: () => void) => {
  const id = setInterval(avisar, 5000);
  return () => clearInterval(id);
};
const ahora = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export function useHora(): string {
  return useSyncExternalStore(suscribir, ahora, () => "--:--");
}
