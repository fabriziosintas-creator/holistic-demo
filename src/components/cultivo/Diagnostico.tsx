"use client";

// Diagnóstico por foto (simulado) y seguimiento de crecimiento con cámara.

import { useEffect, useRef, useState } from "react";
import { Pill } from "@/components/ui";
import { PROD } from "@/lib/data";
import { DIAGNOSTICOS, type Diagnostico as Diag } from "@/lib/data/cultivo";
import { fmt, seeded } from "@/lib/format";
import { useStore } from "@/lib/store";
import { BlockHead, css } from "./piezas";

/** Hoja de ejemplo (SVG) con puntas quemadas, para probar sin sacar una foto. */
const HOJA_EJEMPLO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#1b2a1f"/><g transform="translate(60 104)"><path d="M0 0 L0 -40" stroke="#2f6b3f" stroke-width="3"/>${[-70, -40, -15, 15, 40, 70]
      .map((a) => `<g transform="rotate(${a}) translate(0 -36)"><path d="M0 0 C 9 -18 7 -44 0 -58 C -7 -44 -9 -18 0 0Z" fill="#3f8f50"/><path d="M0 -50 C 3 -53 2 -56 0 -58 C -2 -56 -3 -53 0 -50Z" fill="#b5893a"/></g>`)
      .join("")}</g></svg>`,
  );

export function DiagnosticoFoto() {
  const { toast, addAudit } = useStore();
  const [foto, setFoto] = useState<string | null>(null);
  const [estado, setEstado] = useState<"idle" | "analizando" | "listo">("idle");
  const [res, setRes] = useState<Diag | null>(null);
  const timer = useRef<number | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  const analizar = (src: string, idx: number) => {
    setFoto(src);
    setEstado("analizando");
    setRes(null);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setRes(DIAGNOSTICOS[idx % DIAGNOSTICOS.length]);
      setEstado("listo");
    }, 1600);
  };

  return (
    <div className="card">
      <BlockHead titulo="Diagnóstico por foto" idea="Diagnóstico por foto" />
      <p className="muted small" style={{ marginTop: -4 }}>Sacá una foto de la hoja. La IA sugiere la carencia, plaga u hongo más probable y el producto Holistic indicado.</p>
      <div className={css.drop}>
        <div className={`${css.preview} ${estado === "analizando" ? css.scan : ""}`} style={foto ? { backgroundImage: `url("${foto}")` } : undefined}>
          {!foto && <span className="tiny muted">Sin foto</span>}
        </div>
        <div className="stack" style={{ flex: "1 1 200px", minWidth: 0 }}>
          <input
            className={css.fileInput}
            type="file"
            accept="image/*"
            capture="environment"
            aria-label="Subir foto de la hoja"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (urlRef.current) URL.revokeObjectURL(urlRef.current);
              const url = URL.createObjectURL(f);
              urlRef.current = url;
              analizar(url, f.size + f.name.length);
            }}
          />
          <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }} onClick={() => analizar(HOJA_EJEMPLO, 0)}>Probar con la hoja de ejemplo (S1-P04)</button>
          {estado === "analizando" && <span className="small info-text">Analizando la foto…</span>}
        </div>
      </div>

      {res && (
        <div className="stack mt">
          <div className="row between">
            <h3 style={{ margin: 0 }}>{res.titulo}</h3>
            <Pill tone="warn">Probabilidad {res.prob}%</Pill>
          </div>
          <p className="small" style={{ margin: 0 }}><b>Qué se ve:</b> {res.sintomas}</p>
          <p className="small" style={{ margin: 0 }}><b>Qué hacer:</b> {res.hacer}</p>
          <div className="card hl" style={{ padding: 12 }}>
            <div className="row between">
              <span><span className="tiny muted">Producto Holistic sugerido</span><br /><b>{PROD[res.producto].nombre}</b> <span className="small muted">· {res.porque}</span></span>
              <button
                type="button"
                className="btn green sm"
                onClick={() => {
                  addAudit("Diagnóstico por foto", `${res.titulo} (${res.prob}%). Sugerido: ${PROD[res.producto].nombre}`);
                  toast("Guardado en la ficha de la planta y avisado al responsable");
                }}
              >
                Guardar en la ficha
              </button>
            </div>
          </div>
          <div className="tiny muted">Otras posibilidades: {res.otras.map(([t, p]) => `${t} (${p}%)`).join(", ")}. Es una sugerencia: la confirma el cultivador.</div>
        </div>
      )}
    </div>
  );
}

/** Altura (cm) de cada planta de la Sala 2 según el día del timelapse. */
function alturas(dia: number): number[] {
  const r = seeded(42);
  return Array.from({ length: 32 }, (_, i) => {
    const vigor = i === 6 ? 0.68 : i === 21 ? 0.8 : 0.92 + r() * 0.16;
    return +(12 + dia * 1.9 * vigor).toFixed(1);
  });
}

export function Timelapse() {
  const [dia, setDia] = useState(21);
  const [play, setPlay] = useState(false);
  const iv = useRef<number | null>(null);

  useEffect(() => () => {
    if (iv.current) window.clearInterval(iv.current);
  }, []);

  const reproducir = () => {
    if (iv.current) window.clearInterval(iv.current);
    setPlay(true);
    setDia(1);
    let d = 1;
    iv.current = window.setInterval(() => {
      d++;
      setDia(d);
      if (d >= 21) {
        window.clearInterval(iv.current!);
        iv.current = null;
        setPlay(false);
      }
    }, 140);
  };

  const h = alturas(dia);
  const prom = h.reduce((a, b) => a + b, 0) / h.length;
  const max = 12 + 21 * 1.9 * 1.1;
  const atrasadas = h.map((v, i) => ({ v, i })).filter((x) => x.v < prom * 0.88 && dia > 5);

  return (
    <div className="card">
      <BlockHead titulo="Seguimiento con cámara" idea="Seguimiento de crecimiento con cámara" />
      <p className="muted small" style={{ marginTop: -4 }}>Una cámara fija en la Sala 2 saca una foto por día. El timelapse muestra la altura de cada planta y marca las que crecen menos.</p>
      <svg viewBox="0 0 320 120" width="100%" height="120" preserveAspectRatio="none" role="img" aria-label="Altura de las 32 plantas de la Sala 2">
        <line x1="0" x2="320" y1={110 - (prom / max) * 100} y2={110 - (prom / max) * 100} stroke="var(--muted)" strokeDasharray="3 3" />
        {h.map((v, i) => {
          const bh = (v / max) * 100;
          const lenta = atrasadas.some((a) => a.i === i);
          return <rect key={i} x={i * 10 + 1} y={110 - bh} width="8" height={bh} rx="2" fill={lenta ? "var(--warn)" : i < 16 ? "var(--celeste)" : "var(--rosa)"} opacity={lenta ? 1 : 0.8} />;
        })}
        <line x1="0" x2="320" y1="110" y2="110" stroke="var(--line-2)" />
      </svg>
      <div className="row nowrap" style={{ marginTop: 6 }}>
        <button type="button" className="btn ghost sm" onClick={reproducir} disabled={play}>{play ? "Reproduciendo…" : "Ver timelapse"}</button>
        <input type="range" min={1} max={21} value={dia} onChange={(e) => setDia(+e.target.value)} aria-label="Día del timelapse" />
        <span className="mono small" style={{ minWidth: 54 }}>Día {dia}</span>
      </div>
      <div className="small" style={{ marginTop: 8 }}>
        Altura promedio <b className="mono">{fmt(prom, 1)} cm</b>.{" "}
        {atrasadas.length ? (
          <span className="warn-text">Crecen menos: {atrasadas.map((a) => `S2-P${String(a.i + 1).padStart(2, "0")} (${fmt(a.v, 0)} cm)`).join(", ")}. Revisar riego y raíces.</span>
        ) : (
          <span className="muted">Todas crecen parejo.</span>
        )}
      </div>
    </div>
  );
}
