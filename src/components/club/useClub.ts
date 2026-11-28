"use client";

// Estado propio del área Club que se comparte entre sus pantallas (socios,
// fidelización, salud, comunicación y app del socio) mientras dure la sesión.
// Vive en memoria, igual que el store general: F5 vuelve al estado inicial.

import { useSyncExternalStore } from "react";
import type { GeneticaId } from "@/lib/data";
import type { EntradaDiario } from "@/lib/data/club";

export interface Membresia {
  tipo: "pausa" | "baja";
  desde: string;
  hasta?: string;
  motivo: string;
  constancia: string;
}

export interface Reserva {
  id: string;
  socio: number;
  gen: GeneticaId;
  gramos: number;
  fecha: string;
  franja: string;
  creada: string;
}

export interface Consentimiento {
  club: boolean;
  medico: boolean;
  investigacion: boolean;
}

export interface EstadoClub {
  membresia: Record<number, Membresia>;
  votos: Record<string, number>;
  votoDe: Record<number, string>;
  diario: EntradaDiario[];
  reservas: Reserva[];
  puntuaciones: Record<string, number>;
  enviados: Record<string, string>;
  consent: Record<number, Consentimiento>;
  borrados: number[];
}

const INICIAL: EstadoClub = {
  membresia: {},
  votos: {},
  votoDe: {},
  diario: [],
  reservas: [],
  puntuaciones: {},
  enviados: {},
  consent: {},
  borrados: [],
};

let estado: EstadoClub = INICIAL;
const subs = new Set<() => void>();

function suscribir(f: () => void) {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}

export function setClub(fn: (s: EstadoClub) => EstadoClub) {
  estado = fn(estado);
  subs.forEach((f) => f());
}

export function useClub(): EstadoClub {
  return useSyncExternalStore(suscribir, () => estado, () => INICIAL);
}

let seq = 0;
export const idClub = (p: string) => `${p}-${++seq}`;

/** Marca algo como enviado (mensaje, regalo, aviso) con la hora del momento. */
export function marcarEnviado(clave: string, hora: string) {
  setClub((s) => ({ ...s, enviados: { ...s.enviados, [clave]: hora } }));
}
