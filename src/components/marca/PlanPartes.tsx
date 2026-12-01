"use client";

// Fertilizantes · el plan Race por etapa como la etiqueta del bidón, en grande:
// mitad foto en duotono de la línea (con la palanca PART 1-4 encima) y mitad
// blanca con el producto y la dosis, separadas por la ola. Al hacer el cambio
// la foto nueva sube como líquido, el color de la página pasa al de la línea,
// las dosis ruedan como odómetro y el bidón 3D da la vuelta con la etiqueta
// nueva. Semanas y dosis salen de planNutricion (datos de ejemplo).

import { motion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Odometro } from "@/components/marca2/Instrumentos";
import { Ola } from "@/components/marca2/Ola";
import { PanelFoto } from "@/components/marca2/PanelFoto";
import { PROD, type TipoCultivo } from "@/lib/data";
import { TIPOS, tamTxt } from "@/lib/data/marca";
import { fmt, money } from "@/lib/format";
import { useMedia } from "@/lib/useMedia";
import { FotoBidonParte } from "./FotoBidonParte";
import { Palanca } from "./Palanca";
import { LISTA_PARTES, PARTES, planPorPartes, type Parte } from "./partes";
import { useEnPantalla, useWebGL } from "./webgl";
import f from "./fertilizantes.module.css";

const BidonParte3D = dynamic(() => import("./BidonParte3D"), { ssr: false, loading: () => null });

const CURVA = [0.2, 0.8, 0.2, 1] as const;
const decimales = (n: number) => (Number.isInteger(n) ? 0 : Number.isInteger(n * 10) ? 1 : 2);
const BAJADA: Partial<Record<Parte, string>> = { 3: "Floración: parte A y parte B, juntas y en la misma dosis" };

export function PlanPartes({ parte, onParte }: { parte: Parte; onParte: (p: Parte) => void }) {
  // Movimiento reducido sin desajuste de hidratación (en el servidor vale false).
  const quieto = useMedia("(prefers-reduced-motion: reduce)", false);
  const ancho = useMedia("(min-width: 901px)", true);
  const webgl = useWebGL();
  const lugarBidon = useRef<HTMLDivElement>(null);
  const enPantalla = useEnPantalla(lugarBidon);
  const [tipo, setTipo] = useState<TipoCultivo>("fotoperiodica");
  const [listo3d, setListo3d] = useState(false);
  // La foto anterior queda abajo mientras la nueva sube como líquido.
  const [capas, setCapas] = useState({ actual: parte, previa: parte });
  if (capas.actual !== parte) setCapas({ actual: parte, previa: capas.actual });

  const plan = useMemo(() => planPorPartes(tipo), [tipo]);
  const info = PARTES[parte];
  const r = plan.partes[parte];
  const principal = info.productos[0];
  const con3d = ancho && webgl;

  return (
    <section className={`etq ${f.hero}`} aria-labelledby="plan-parte-titulo">
      {/* ---------- Mitad foto: la etapa en duotono, con la palanca ---------- */}
      <div className={f.fotos}>
        {LISTA_PARTES.map((p) => {
          const x = PARTES[p];
          const activa = p === parte;
          const debajo = p === capas.previa && !activa;
          return (
            <motion.div
              key={p}
              className={f.capa}
              style={{ zIndex: activa ? 3 : debajo ? 2 : 1 }}
              initial={false}
              animate={{ clipPath: activa || debajo ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)" }}
              transition={{ duration: activa && !quieto ? 0.6 : 0, ease: CURVA }}
              aria-hidden={!activa}
            >
              <div className={f.capaZoom} style={{ transform: x.zoom !== 1 ? `scale(${x.zoom})` : undefined, transformOrigin: x.enfoque }}>
                <PanelFoto foto={x.foto} linea={x.linea} sizes="(max-width: 900px) 100vw, 42vw" enfoque={x.enfoque} priority={p === 1} className={f.capaFoto} />
              </div>
            </motion.div>
          );
        })}
        <Ola className={f.fotoOla} color="var(--panel)" />
        <Ola sentido="horizontal" className={f.fotoOlaH} color="var(--panel)" />
        <p className={f.fotoRotulo}>
          <span>Línea Race · plan por etapa</span>
          <b>{info.etapa}</b>
        </p>
        <div className={f.palancaLugar}>
          <Palanca parte={parte} onCambio={onParte} />
        </div>
      </div>

      {/* ---------- Mitad blanca: producto, dosis y semanas ---------- */}
      <div className={f.info}>
        <div className={f.infoCabeza}>
          <span className={f.rotuloAcento}>PART {parte} · {info.etapa}</span>
          <span className="rotulo">Dosis y precios de ejemplo</span>
        </div>
        <div>
          <motion.h2
            key={parte}
            id="plan-parte-titulo"
            className={f.producto}
            initial={quieto || capas.previa === capas.actual ? false : { opacity: 0, x: -16, skewX: -15 }}
            animate={{ opacity: 1, x: 0, skewX: 0 }}
            transition={{ duration: 0.45, ease: CURVA }}
          >
            {info.nombre}
          </motion.h2>
          <span className={f.productoBarra} aria-hidden="true" />
          <p className={f.bajada}>{BAJADA[parte] ?? PROD[principal].descripcion}</p>
        </div>

        <div className={f.dosis}>
          <div className={f.dosisCabeza}>
            <span className="rotulo">Dosis por litro de agua</span>
            <span className="rotulo">Semanas {r.desde}{r.hasta > r.desde ? `–${r.hasta}` : ""} de {plan.total}</span>
          </div>
          {r.dosis.map((d) => {
            const esPrincipal = info.productos.includes(d.id);
            return (
              <div key={d.id} className={`${f.dosisFila} ${esPrincipal ? "" : f.acompana}`}>
                <Odometro key={`${parte}-${tipo}-${d.id}`} valor={d.max} dec={decimales(d.max)} className={f.dosisNum} />
                <span className={f.dosisUnidad}>{PROD[d.id].unidad}/L</span>
                <span className={f.dosisProd}>
                  <b>{PROD[d.id].nombre}</b>
                  <small>{d.min !== d.max ? `Arranca en ${fmt(d.min, decimales(d.min))} y sube` : esPrincipal ? "Toda la etapa" : "Acompaña"}</small>
                </span>
              </div>
            );
          })}
        </div>

        <div className={f.pista} role="group" aria-label="Semanas del plan por PART">
          {LISTA_PARTES.map((p) => {
            const rr = plan.partes[p];
            const n = rr.hasta - rr.desde + 1;
            return (
              <button
                key={p}
                type="button"
                className={`${f.tramo} ${p === parte ? f.tramoOn : ""}`}
                style={{ flexGrow: n, ["--c" as string]: PARTES[p].color }}
                aria-pressed={p === parte}
                aria-label={`PART ${p}, ${PARTES[p].etapa}: semanas ${rr.desde} a ${rr.hasta}`}
                onClick={() => onParte(p)}
              >
                <span className={f.tramoSemanas} aria-hidden="true">
                  {Array.from({ length: n }, (_, i) => <i key={i} />)}
                </span>
                <span className={f.tramoTxt}>P{p}</span>
              </button>
            );
          })}
        </div>

        <div className={f.tipos}>
          <span className="rotulo">Cultivo</span>
          <div className="chips">
            {TIPOS.map((t) => (
              <button key={t.id} type="button" className={`chip ${tipo === t.id ? "on" : ""}`} aria-pressed={tipo === t.id} onClick={() => setTipo(t.id)} title={t.desc}>
                {t.nombre}
              </button>
            ))}
          </div>
        </div>

        <div className={f.pie}>
          <span className={f.precios}>
            <b>{PROD[principal].nombre}</b> {PROD[principal].presentaciones.map((x) => `${tamTxt(principal, x.tam)} ${money(x.precio)}`).join(" · ")}
          </span>
          <Link href="/growshop#calculadora" className="btn sm">Calcular cuánto necesitás</Link>
        </div>
      </div>

      {/* ---------- El bidón de esa PART: 3D en escritorio, foto en el celular ---------- */}
      <div className={f.bidon}>
        <div ref={lugarBidon} className={f.bidonEscena}>
          <FotoBidonParte parte={parte} sizes="(max-width: 900px) 34vw, 260px" className={`${f.bidonFoto} ${con3d && listo3d ? f.bidonFotoOculta : ""}`} />
          {con3d && (
            <div className={f.bidon3d} role="img" aria-label={`Bidón Holistic ${info.nombre} de 20 litros en 3D, etiqueta PART ${parte}`}>
              <BidonParte3D parte={parte} nivel={r.avance} quieto={quieto} activo={enPantalla} onListo={() => setListo3d(true)} />
            </div>
          )}
        </div>
        <div className={f.nivel}>
          <span className="rotulo">Visor del bidón</span>
          <span className={f.nivelTxt}>
            <b className="numero">{Math.round(r.avance * 100)}%</b> del ciclo al terminar la PART {parte}
          </span>
        </div>
      </div>
    </section>
  );
}
