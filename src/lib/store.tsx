"use client";

// Estado compartido de la demo. Todo vive en memoria del navegador:
// recargar la página (F5) vuelve al estado inicial.
// "Cada dato se carga una vez": un retiro descuenta stock del lote, actualiza
// el cupo del socio y queda en el registro inalterable.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AUDITORIA_INICIAL, EQUIPO, EVENTOS_INICIALES, GEN, LOTES_INICIALES, RETIROS_INICIALES, SALAS_INICIALES, SOCIOS_INICIALES,
  stockPorGenetica, enRango,
  type Auditoria, type Dispositivo, type EstadoLote, type EventoSala, type GeneticaId, type Lote, type Retiro, type Rol, type Sala, type Socio,
} from "./data";
import { HOY, dias, horaAhora, seeded } from "./format";

export interface ItemCarrito {
  prodId: string;
  tam: number;
  precio: number;
  unidades: number;
}

export interface Chequeo {
  texto: string;
  ok: boolean;
}

interface Historial {
  t: number[];
  h: number[];
}

interface Estado {
  rol: Rol;
  socios: Socio[];
  lotes: Lote[];
  retiros: Retiro[];
  salas: Sala[];
  historial: Record<string, Historial>;
  eventos: EventoSala[];
  auditoria: Auditoria[];
  carrito: ItemCarrito[];
}

function historialInicial(): Record<string, Historial> {
  const out: Record<string, Historial> = {};
  SALAS_INICIALES.forEach((s, i) => {
    const r = seeded(100 + i);
    const t: number[] = [];
    const h: number[] = [];
    for (let k = 0; k < 48; k++) {
      t.push(+(s.t + Math.sin(k / 7) * 0.8 + (r() - 0.5) * 0.4).toFixed(1));
      // Sala 1 viene subiendo de humedad hasta disparar la regla
      h.push(Math.round(s.id === "s1" ? 52 + (k / 47) * 9 + (r() - 0.5) * 2 : s.h + Math.sin(k / 9) * 2 + (r() - 0.5) * 2));
    }
    out[s.id] = { t, h };
  });
  return out;
}

const inicial = (): Estado => ({
  rol: "presidencia",
  socios: SOCIOS_INICIALES.map((s) => ({ ...s, fav: [...s.fav] })),
  lotes: LOTES_INICIALES.map((l) => ({ ...l, eventos: [...l.eventos] })),
  retiros: [...RETIROS_INICIALES],
  salas: SALAS_INICIALES.map((s) => ({ ...s, dev: { ...s.dev }, plantas: s.plantas.map((p) => ({ ...p })) })),
  historial: historialInicial(),
  eventos: [...EVENTOS_INICIALES],
  auditoria: [...AUDITORIA_INICIAL],
  carrito: [],
});

export const USUARIO_POR_ROL: Record<Rol, string> = {
  presidencia: "Gonzalo P.",
  cultivo: "Gastón R.",
  dispensa: "Iván T.",
  tesoreria: "Carla D.",
};

interface Acciones {
  setRol: (r: Rol) => void;
  toast: (msg: string) => void;
  addAudit: (accion: string, detalle: string, sensible?: boolean) => void;
  addEvento: (sala: string, nivel: EventoSala["nivel"], mensaje: string) => void;
  /** Chequeos del retiro express: identidad, REPROCANN, cuota, cupo y stock. */
  validarRetiro: (socioN: number, gen: GeneticaId, gramos: number) => Chequeo[];
  /** Registra el retiro tomando stock de los lotes más viejos primero (FIFO). */
  registrarRetiro: (socioN: number, gen: GeneticaId, gramos: number) => { ok: boolean; error?: string; lotes?: string[] };
  anularRetiro: (id: string, motivo: string) => void;
  toggleDevice: (salaId: string, dev: Dispositivo) => void;
  setDevice: (salaId: string, dev: Dispositivo, on: boolean, motivo?: string) => void;
  /** Objetivo de temperatura o humedad fijado desde el Controlador H (corre el rango, mantiene su ancho). */
  setObjetivo: (salaId: string, campo: "t" | "h", valor: number) => void;
  setLoteEstado: (id: string, estado: EstadoLote, motivo: string) => void;
  pagarCuota: (socioN: number) => void;
  sumarPuntos: (socioN: number, puntos: number, motivo: string) => void;
  actualizarSocio: (socioN: number, cambios: Partial<Socio>) => void;
  agregarSocio: (s: Socio) => void;
  agregarAlCarrito: (items: ItemCarrito[]) => void;
  quitarDelCarrito: (i: number) => void;
  vaciarCarrito: () => void;
  reiniciar: () => void;
}

export interface Store extends Estado, Acciones {
  usuario: string;
  stock: Record<GeneticaId, number>;
  socio: (n: number) => Socio | undefined;
  toasts: Aviso[];
}

/** Aviso del panel: misma píldora que el Controlador H (título + hora). */
export interface Aviso { id: number; msg: string; hora: string }

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore tiene que usarse dentro de <StoreProvider>");
  return s;
}

let seq = 1000;
const nuevoId = (p: string) => `${p}${++seq}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [st, setSt] = useState<Estado>(inicial);
  const [toasts, setToasts] = useState<Aviso[]>([]);
  const ref = useRef(st);
  useEffect(() => {
    ref.current = st;
  }, [st]);

  const toast = useCallback((msg: string) => {
    const id = ++seq;
    setToasts((t) => [...t.slice(-2), { id, msg, hora: horaAhora().slice(0, 5) }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const usuario = USUARIO_POR_ROL[st.rol];

  const auditEntry = useCallback(
    (accion: string, detalle: string, sensible = false, quien?: string): Auditoria => ({
      id: nuevoId("A"), fecha: HOY, hora: horaAhora(), usuario: quien ?? USUARIO_POR_ROL[ref.current.rol], accion, detalle, sensible,
    }),
    [],
  );

  const addAudit = useCallback((accion: string, detalle: string, sensible = false) => {
    const e = auditEntry(accion, detalle, sensible);
    setSt((s) => ({ ...s, auditoria: [e, ...s.auditoria] }));
  }, [auditEntry]);

  const addEvento = useCallback((sala: string, nivel: EventoSala["nivel"], mensaje: string) => {
    const e: EventoSala = { id: nuevoId("E"), hora: horaAhora(), sala, nivel, mensaje };
    setSt((s) => ({ ...s, eventos: [e, ...s.eventos].slice(0, 60) }));
  }, []);

  const validarRetiro = useCallback((socioN: number, gen: GeneticaId, gramos: number): Chequeo[] => {
    const s = st.socios.find((x) => x.n === socioN);
    if (!s) return [{ texto: "Socio no encontrado", ok: false }];
    const stock = stockPorGenetica(st.lotes)[gen] ?? 0;
    const resto = s.cupo - s.usado;
    const d = dias(s.vence);
    return [
      { texto: `Identidad validada con carnet QR de ${s.nombre}`, ok: true },
      { texto: d < 0 ? `REPROCANN vencido hace ${-d} días` : d <= 30 ? `REPROCANN vigente, vence en ${d} días` : "REPROCANN vigente", ok: d >= 0 },
      { texto: s.cuota === "Debe 2 meses" ? "Cuota: debe 2 meses, regularizar antes de retirar" : s.cuota === "Al día" ? "Cuota al día" : "Cuota: debe 1 mes (puede retirar, se le recuerda)", ok: s.cuota !== "Debe 2 meses" },
      { texto: gramos <= 0 ? "Indicá los gramos" : gramos <= resto ? `Cupo OK: le quedan ${resto - gramos} g este mes después del retiro` : `Supera el cupo: le quedan ${resto} g este mes`, ok: gramos > 0 && gramos <= resto },
      { texto: gramos <= stock ? `Stock OK: ${stock} g de ${GEN[gen].nombre}` : `Stock insuficiente de ${GEN[gen].nombre} (${stock} g)`, ok: gramos <= stock && stock > 0 },
    ];
  }, [st.socios, st.lotes]);

  const registrarRetiro = useCallback((socioN: number, gen: GeneticaId, gramos: number) => {
    const checks = validarRetiro(socioN, gen, gramos);
    const falla = checks.find((c) => !c.ok);
    if (falla) return { ok: false, error: falla.texto };
    const s0 = st;
    const socio = s0.socios.find((x) => x.n === socioN)!;
    const hora = horaAhora();
    const operador = USUARIO_POR_ROL[s0.rol];
    // FIFO: primero el lote envasado hace más tiempo
    const disponibles = s0.lotes
      .filter((l) => l.gen === gen && l.estado === "Disponible" && l.stock > 0)
      .sort((a, b) => (a.envasado ?? "").localeCompare(b.envasado ?? ""));
    let resto = gramos;
    const tomas: { lote: string; g: number }[] = [];
    for (const l of disponibles) {
      if (resto <= 0) break;
      const g = Math.min(resto, l.stock);
      tomas.push({ lote: l.id, g });
      resto -= g;
    }
    const nuevos: Retiro[] = tomas.map((t) => ({ id: nuevoId("R"), fecha: HOY, hora, socio: socioN, gen, gramos: t.g, lote: t.lote, operador }));
    const audits = tomas.map((t) => auditEntry("Retiro", `${t.g} g de ${GEN[gen].nombre} a ${socio.nombre} (#${socioN}), lote ${t.lote}`));
    setSt((s) => ({
      ...s,
      retiros: [...nuevos, ...s.retiros],
      socios: s.socios.map((x) => (x.n === socioN ? { ...x, usado: x.usado + gramos, ultimoRetiro: HOY } : x)),
      lotes: s.lotes.map((l) => {
        const t = tomas.find((tt) => tt.lote === l.id);
        if (!t) return l;
        const stock = l.stock - t.g;
        return { ...l, stock, estado: stock <= 0 ? "Agotado" : l.estado };
      }),
      auditoria: [...audits.reverse(), ...s.auditoria],
    }));
    toast(`Retiro registrado: ${gramos} g de ${GEN[gen].nombre} para ${socio.nombre}`);
    return { ok: true, lotes: tomas.map((t) => t.lote) };
  }, [st, auditEntry, toast, validarRetiro]);

  const anularRetiro = useCallback((id: string, motivo: string) => {
    const r = ref.current.retiros.find((x) => x.id === id);
    if (!r || r.anulado) return;
    const e = auditEntry("Anulación", `Retiro ${id} anulado (${r.gramos} g de ${GEN[r.gen].nombre}). Motivo: ${motivo}`, true);
    setSt((s) => ({
      ...s,
      retiros: s.retiros.map((x) => (x.id === id ? { ...x, anulado: motivo } : x)),
      socios: r.fecha.slice(0, 7) === HOY.slice(0, 7) ? s.socios.map((x) => (x.n === r.socio ? { ...x, usado: Math.max(0, x.usado - r.gramos) } : x)) : s.socios,
      lotes: s.lotes.map((l) => (l.id === r.lote ? { ...l, stock: l.stock + r.gramos, estado: l.estado === "Agotado" ? "Disponible" : l.estado } : l)),
      auditoria: [e, ...s.auditoria],
    }));
    toast("Retiro anulado. Queda en el registro con el motivo.");
  }, [auditEntry, toast]);

  const setDevice = useCallback((salaId: string, dev: Dispositivo, on: boolean, motivo?: string) => {
    const sala = ref.current.salas.find((s) => s.id === salaId);
    if (!sala || sala.dev[dev] === on) return;
    const e = auditEntry(motivo ? "Regla automática" : "Control manual", `${sala.nombre}: ${dev} ${on ? "encendido" : "apagado"}${motivo ? `. ${motivo}` : ""}`, false, motivo ? "Sistema" : undefined);
    setSt((s) => ({ ...s, salas: s.salas.map((x) => (x.id === salaId ? { ...x, dev: { ...x.dev, [dev]: on } } : x)), auditoria: [e, ...s.auditoria] }));
  }, [auditEntry]);

  const setObjetivo = useCallback((salaId: string, campo: "t" | "h", valor: number) => {
    const sala = ref.current.salas.find((s) => s.id === salaId);
    if (!sala) return;
    const [a, b] = sala.obj[campo];
    const medio = (b - a) / 2;
    const rango: [number, number] = [+(valor - medio).toFixed(1), +(valor + medio).toFixed(1)];
    const txt = campo === "t" ? `temperatura ${String(valor).replace(".", ",")} °C` : `humedad ${valor} %`;
    const e = auditEntry("Objetivo del Controlador H", `${sala.nombre}: ${txt}`);
    setSt((s) => ({ ...s, salas: s.salas.map((x) => (x.id === salaId ? { ...x, obj: { ...x.obj, [campo]: rango } } : x)), auditoria: [e, ...s.auditoria] }));
    toast(`Objetivo guardado: ${txt} en ${sala.nombre.split(" · ")[0]}`);
  }, [auditEntry, toast]);

  const toggleDevice = useCallback((salaId: string, dev: Dispositivo) => {
    const sala = ref.current.salas.find((s) => s.id === salaId);
    if (sala) setDevice(salaId, dev, !sala.dev[dev]);
  }, [setDevice]);

  const setLoteEstado = useCallback((id: string, estado: EstadoLote, motivo: string) => {
    const e = auditEntry(estado === "Cuarentena" ? "Cuarentena" : "Cambio de estado de lote", `Lote ${id} pasa a ${estado}. ${motivo}`, true);
    setSt((s) => ({
      ...s,
      lotes: s.lotes.map((l) => (l.id === id ? { ...l, estado, motivoEstado: motivo, eventos: [...l.eventos, { fecha: HOY, paso: estado, detalle: motivo, responsable: USUARIO_POR_ROL[s.rol] }] } : l)),
      auditoria: [e, ...s.auditoria],
    }));
  }, [auditEntry]);

  const pagarCuota = useCallback((socioN: number) => {
    const socio = ref.current.socios.find((x) => x.n === socioN);
    if (!socio) return;
    const e = auditEntry("Pago de cuota", `${socio.nombre} (#${socioN}) pagó por MercadoPago`);
    setSt((s) => ({ ...s, socios: s.socios.map((x) => (x.n === socioN ? { ...x, cuota: "Al día" } : x)), auditoria: [e, ...s.auditoria] }));
    toast(`Pago acreditado: ${socio.nombre} quedó al día`);
  }, [auditEntry, toast]);

  const sumarPuntos = useCallback((socioN: number, puntos: number, motivo: string) => {
    setSt((s) => ({ ...s, socios: s.socios.map((x) => (x.n === socioN ? { ...x, puntos: x.puntos + puntos } : x)) }));
    toast(`+${puntos} Holistic Points: ${motivo}`);
  }, [toast]);

  const actualizarSocio = useCallback((socioN: number, cambios: Partial<Socio>) => {
    setSt((s) => ({ ...s, socios: s.socios.map((x) => (x.n === socioN ? { ...x, ...cambios } : x)) }));
  }, []);

  const agregarSocio = useCallback((nuevo: Socio) => {
    const e = auditEntry("Alta de socio", `${nuevo.nombre} (#${nuevo.n}) aprobado`);
    setSt((s) => ({ ...s, socios: [nuevo, ...s.socios], auditoria: [e, ...s.auditoria] }));
  }, [auditEntry]);

  const agregarAlCarrito = useCallback((items: ItemCarrito[]) => {
    setSt((s) => {
      const c = [...s.carrito];
      for (const it of items) {
        const i = c.findIndex((x) => x.prodId === it.prodId && x.tam === it.tam);
        if (i >= 0) c[i] = { ...c[i], unidades: c[i].unidades + it.unidades };
        else c.push(it);
      }
      return { ...s, carrito: c };
    });
  }, []);

  const quitarDelCarrito = useCallback((i: number) => setSt((s) => ({ ...s, carrito: s.carrito.filter((_, k) => k !== i) })), []);
  const vaciarCarrito = useCallback(() => setSt((s) => ({ ...s, carrito: [] })), []);
  const setRol = useCallback((rol: Rol) => setSt((s) => ({ ...s, rol })), []);
  const reiniciar = useCallback(() => { setSt(inicial()); toast("Demo reiniciada"); }, [toast]);

  // ---------- Sincronización entre pestañas ----------
  // La app del socio, la vitrina y la TV se abren en otra pestaña: comparten
  // socios, lotes, retiros, auditoría y carrito con el panel en tiempo real.
  type Compartido = Pick<Estado, "socios" | "lotes" | "retiros" | "auditoria" | "carrito">;
  const canal = useRef<BroadcastChannel | null>(null);
  // Últimas referencias conocidas (iniciales o recibidas): solo se transmite lo que cambió acá.
  const ultimo = useRef<Compartido>({ socios: st.socios, lotes: st.lotes, retiros: st.retiros, auditoria: st.auditoria, carrito: st.carrito });
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel("holistic-demo");
    canal.current = ch;
    ch.onmessage = (e: MessageEvent) => {
      const m = e.data as { tipo: "hola" } | { tipo: "estado"; datos: Compartido };
      if (m.tipo === "hola") {
        const s = ref.current;
        ch.postMessage({ tipo: "estado", datos: { socios: s.socios, lotes: s.lotes, retiros: s.retiros, auditoria: s.auditoria, carrito: s.carrito } });
      } else if (m.tipo === "estado") {
        ultimo.current = m.datos;
        setSt((s) => ({ ...s, ...m.datos }));
      }
    };
    ch.postMessage({ tipo: "hola" });
    return () => { ch.close(); canal.current = null; };
  }, []);
  useEffect(() => {
    const u = ultimo.current;
    if (u.socios === st.socios && u.lotes === st.lotes && u.retiros === st.retiros && u.auditoria === st.auditoria && u.carrito === st.carrito) return;
    const datos: Compartido = { socios: st.socios, lotes: st.lotes, retiros: st.retiros, auditoria: st.auditoria, carrito: st.carrito };
    ultimo.current = datos;
    canal.current?.postMessage({ tipo: "estado", datos });
  }, [st.socios, st.lotes, st.retiros, st.auditoria, st.carrito]);

  // ---------- Sensores "en vivo" y reglas automáticas ----------
  useEffect(() => {
    const id = setInterval(() => {
      const avisos: { sala: string; nivel: EventoSala["nivel"]; msg: string; toast?: string }[] = [];
      // Azar generado afuera para que el updater sea puro (React puede llamarlo dos veces)
      const rnd = Array.from({ length: 12 }, () => [Math.random(), Math.random(), Math.random()]);
      setSt((s) => {
        avisos.length = 0;
        const salas = s.salas.map((x, i) => {
          const [ra, rb, rc] = rnd[i % rnd.length];
          const y = { ...x, dev: { ...x.dev } };
          // Vuelven a su valor de referencia (sin derivar sin límite con las horas)
          const base = SALAS_INICIALES.find((b) => b.id === x.id) ?? x;
          const tObjetivo = base.t + (y.dev.extractor ? -0.4 : 0.6);
          y.t = +(y.t + (tObjetivo - y.t) * 0.03 + (ra - 0.5) * 0.2).toFixed(1);
          y.co2 = Math.round(y.co2 + (base.co2 - y.co2) * 0.03 + (rb - 0.5) * 12);
          if (y.dev.deshum) y.h = Math.max(y.obj.h[0] + 2, y.h - (rc < 0.12 ? 1 : 0));
          else if (y.dev.humidificador) y.h = Math.min(y.obj.h[1] - 2, y.h + (rc < 0.12 ? 1 : 0));
          else y.h = Math.min(y.h + (rc < 0.3 ? 1 : 0), 78);
          if (y.etapa !== "Secado") y.sustrato = +(y.sustrato - 0.1).toFixed(1);

          if (y.h > y.obj.h[1] && !y.dev.deshum) {
            y.dev.deshum = true;
            const corto = y.nombre.split(" · ")[0];
            avisos.push({ sala: y.id, nivel: "warn", msg: `Humedad ${y.h}% (objetivo ${y.obj.h[0]} a ${y.obj.h[1]}%). Deshumidificador encendido y aviso por WhatsApp al responsable.`, toast: `${corto}: humedad alta, deshumidificador encendido automáticamente` });
          }
          if (y.h < y.obj.h[0] && y.dev.deshum) {
            y.dev.deshum = false;
          }
          if (y.t > y.obj.t[1] && !y.dev.extractor) {
            y.dev.extractor = true;
            avisos.push({ sala: y.id, nivel: "warn", msg: `Temperatura ${y.t} °C. Extractor al 100%.` });
          }
          if (y.etapa !== "Secado" && y.sustrato < 35 && !y.dev.riego) {
            y.sustrato = 62;
            avisos.push({ sala: y.id, nivel: "info", msg: `Sustrato bajo 35%: riego de 2 L por maceta con la dosis ${y.plan.replace("Línea ", "")} de la semana ${y.semana || 1}.`, toast: `${y.nombre.split(" · ")[0]}: riego automático con la dosis Holistic de la semana` });
          }
          return y;
        });
        const historial = { ...s.historial };
        for (const x of salas) {
          const h0 = historial[x.id];
          historial[x.id] = { t: [...h0.t.slice(-59), x.t], h: [...h0.h.slice(-59), x.h] };
        }
        return { ...s, salas, historial };
      });
      // Efectos fuera del setState
      setTimeout(() => {
        for (const a of avisos) {
          addEvento(a.sala, a.nivel, a.msg);
          if (a.toast) toast(a.toast);
          const e: Auditoria = { id: nuevoId("A"), fecha: HOY, hora: horaAhora(), usuario: "Sistema", accion: "Regla automática", detalle: `${a.sala.toUpperCase()}: ${a.msg}` };
          setSt((s) => ({ ...s, auditoria: [e, ...s.auditoria] }));
        }
      }, 0);
    }, 2500);
    return () => clearInterval(id);
  }, [addEvento, toast]);

  const value = useMemo<Store>(() => {
    const stock = stockPorGenetica(st.lotes);
    return {
      ...st,
      usuario,
      stock,
      toasts,
      socio: (n: number) => st.socios.find((x) => x.n === n),
      setRol, toast, addAudit, addEvento, validarRetiro, registrarRetiro, anularRetiro, toggleDevice, setDevice, setObjetivo, setLoteEstado,
      pagarCuota, sumarPuntos, actualizarSocio, agregarSocio, agregarAlCarrito, quitarDelCarrito, vaciarCarrito, reiniciar,
    };
  }, [st, usuario, toasts, setRol, toast, addAudit, addEvento, validarRetiro, registrarRetiro, anularRetiro, toggleDevice, setDevice, setObjetivo, setLoteEstado, pagarCuota, sumarPuntos, actualizarSocio, agregarSocio, agregarAlCarrito, quitarDelCarrito, vaciarCarrito, reiniciar]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Utilidades derivadas usadas en varios módulos. */
export const salaEnAlerta = (s: Sala) => !enRango(s.h, s.obj.h) || !enRango(s.t, [s.obj.t[0] - 1, s.obj.t[1] + 1]);
export const personaPorId = (id: string) => EQUIPO.find((p) => p.id === id);
