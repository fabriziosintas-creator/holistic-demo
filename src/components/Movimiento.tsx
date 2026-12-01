"use client";

// Configuración global de motion: si el sistema pide "reducir movimiento",
// todas las animaciones de motion quedan quietas (las de CSS ya lo respetan).

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

export function Movimiento({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
