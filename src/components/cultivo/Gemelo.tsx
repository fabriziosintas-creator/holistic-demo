"use client";

// Gemelo digital de la sala: plano 2D con cada planta en su lugar, arrastrable,
// coloreada por genética o por alerta, y la ficha viva de cada planta con su QR.

import { useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { GenTag, IdeaTag, Pill, QR, Tabs } from "@/components/ui";
import { GEN, GENETICAS, type Planta, type Sala } from "@/lib/data";
import { ZONAS, enZona, historiaPlanta } from "@/lib/data/cultivo";
import { fechaCorta } from "@/lib/format";
import { useStore } from "@/lib/store";
import { BlockHead, css, tintaSobre } from "./piezas";
import { useOrigen } from "./useOrigen";

type Modo = "gen" | "alerta";
type Pos = Record<string, { x: number; y: number }>;

export function Gemelo() {
  const { salas, toast, addAudit } = useStore();
  const conPlantas = salas.filter((s) => s.plantas.length > 0);
  const [salaId, setSalaId] = useState(conPlantas[0]?.id ?? "s1");
  const [modo, setModo] = useState<Modo>("gen");
  const [pos, setPos] = useState<Pos>({});
  const [sel, setSel] = useState<string | null>("S1-P04");
  const [notas, setNotas] = useState<Record<string, { fecha: string; texto: string; quien: string }[]>>({});
  const sala = salas.find((s) => s.id === salaId) ?? conPlantas[0];

  const posDe = (p: Planta) => pos[p.id] ?? { x: p.x, y: p.y };
  const planta = sala.plantas.find((p) => p.id === sel) ?? null;

  const alMover = (p: Planta, x: number, y: number, final: boolean, desde?: { x: number; y: number }) => {
    // Si cae sobre otra planta, intercambian lugares
    const otra = final ? sala.plantas.find((q) => q.id !== p.id && Math.hypot(posDe(q).x - x, posDe(q).y - y) < 0.5) : undefined;
    setPos((prev) => ({ ...prev, [p.id]: { x, y }, ...(otra && desde ? { [otra.id]: desde } : {}) }));
    if (!final) return;
    const z = enZona(sala.id, x, y);
    if (z) toast(`${p.id} (${GEN[p.gen].nombre}) quedó en la ${z.texto}. ${z.consejo}`);
    else toast(otra ? `${p.id} y ${otra.id} intercambiaron lugar. El plano quedó guardado.` : `${p.id} movida. El plano quedó guardado.`);
  };

  const agregarNota = (texto: string) => {
    if (!planta) return;
    setNotas((n) => ({ ...n, [planta.id]: [{ fecha: "2026-11-28", texto, quien: "Gastón R." }, ...(n[planta.id] ?? [])] }));
    addAudit("Ficha de planta", `${planta.id}: ${texto}`);
    toast(`Registrado en la ficha de ${planta.id}`);
  };

  return (
    <div className="card">
      <BlockHead titulo="Gemelo digital de la sala" idea="Plano de la sala arrastrable" />
      <p className="muted small" style={{ marginTop: -4 }}>
        Cada planta en su lugar. Arrastrala con el dedo o el mouse para reubicarla: si cae en una zona con mal clima, el sistema avisa. Tocala para abrir su ficha.
      </p>
      <div className="row between" style={{ marginBottom: 10 }}>
        <Tabs
          tabs={salas.map((s) => ({ id: s.id, label: s.nombre.split(" · ")[0] }))}
          value={salaId}
          onChange={(id) => {
            setSalaId(id);
            const s = salas.find((x) => x.id === id);
            setSel(s?.plantas.find((p) => p.estado === "warn")?.id ?? s?.plantas[0]?.id ?? null);
          }}
        />
        <div className="chips" role="group" aria-label="Color de las plantas">
          <button type="button" className={`chip ${modo === "gen" ? "on" : ""}`} onClick={() => setModo("gen")}>Color por genética</button>
          <button type="button" className={`chip ${modo === "alerta" ? "on" : ""}`} onClick={() => setModo("alerta")}>Color por alerta</button>
        </div>
      </div>

      {sala.plantas.length === 0 ? (
        <div className="empty">La {sala.nombre} no tiene plantas: es la sala de secado y curado. La curva de humedad de los frascos está en Calidad.</div>
      ) : (
        <div className={css.gemeloGrid}>
          <div>
            <Plano sala={sala} modo={modo} posDe={posDe} sel={sel} onSel={setSel} onMover={alMover} />
            <div className={css.legendRow} style={{ marginTop: 8 }}>
              {modo === "gen"
                ? GENETICAS.filter((g) => sala.plantas.some((p) => p.gen === g.id)).map((g) => (
                    <span key={g.id}><i style={{ background: g.color, borderRadius: "50%" }} />{g.nombre}</span>
                  ))
                : [
                    <span key="ok"><i style={{ background: "var(--ok)", borderRadius: "50%" }} />Sana</span>,
                    <span key="w"><i style={{ background: "var(--warn)", borderRadius: "50%" }} />Con observación</span>,
                    <span key="c"><i style={{ background: "var(--crit)", borderRadius: "50%" }} />En zona con mal clima</span>,
                  ]}
              {(ZONAS[sala.id] ?? []).length > 0 && <span><i style={{ border: "1px dashed var(--crit)", background: "transparent" }} />Zona con mal clima</span>}
            </div>
          </div>
          {planta ? (
            <FichaPlanta key={planta.id} sala={sala} planta={planta} extra={notas[planta.id] ?? []} onNota={agregarNota} enZonaMala={!!enZona(sala.id, posDe(planta).x, posDe(planta).y)} />
          ) : (
            <div className="empty">Tocá una planta para ver su ficha.</div>
          )}
        </div>
      )}
    </div>
  );
}

function Plano({ sala, modo, posDe, sel, onSel, onMover }: { sala: Sala; modo: Modo; posDe: (p: Planta) => { x: number; y: number }; sel: string | null; onSel: (id: string) => void; onMover: (p: Planta, x: number, y: number, final: boolean, desde?: { x: number; y: number }) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; sx: number; sy: number; movio: boolean; desde: { x: number; y: number } } | null>(null);
  const W = sala.cols + 1;
  const H = sala.filas + 1;
  const pc = (n: number) => `${Math.round(n * 10000) / 100}%`;
  const left = (x: number) => pc((x + 1) / W);
  const top = (y: number) => pc((y + 1) / H);
  const tam = `min(${(80 / W).toFixed(2)}%, 44px)`;

  const coords = (e: RPointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W - 1;
    const y = ((e.clientY - r.top) / r.height) * H - 1;
    return { x: Math.max(-0.4, Math.min(sala.cols - 0.6, x)), y: Math.max(-0.4, Math.min(sala.filas - 0.6, y)) };
  };

  const color = (p: Planta) => {
    if (modo === "gen") return GEN[p.gen].color;
    const { x, y } = posDe(p);
    if (enZona(sala.id, x, y)) return "var(--crit)";
    return p.estado === "warn" ? "var(--warn)" : "#3f8f61";
  };

  return (
    <div
      ref={ref}
      className={css.plano}
      style={{ aspectRatio: `${W} / ${H}`, ["--cols" as string]: W, ["--filas" as string]: H }}
      aria-label={`Plano de la ${sala.nombre}`}
    >
      {(ZONAS[sala.id] ?? []).map((z, i) => (
        <div
          key={i}
          className={`${css.zona} ${css[z.tipo]}`}
          style={{ left: left(z.x0), top: top(z.y0), width: pc((z.x1 - z.x0) / W), height: pc((z.y1 - z.y0) / H) }}
        >
          {z.texto.split(" (")[0]}
        </div>
      ))}
      {sala.plantas.map((p) => {
        const { x, y } = posDe(p);
        const fondo = color(p);
        return (
          <button
            key={p.id}
            type="button"
            className={`${css.planta} ${sel === p.id ? css.sel : ""} ${modo === "gen" && p.estado === "warn" ? css.warnRing : ""}`}
            style={{ left: left(x), top: top(y), width: tam, aspectRatio: "1", background: fondo, color: tintaSobre(fondo) }}
            aria-label={`Planta ${p.id}, ${GEN[p.gen].nombre}${p.estado === "warn" ? ", con observación" : ""}`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { id: p.id, sx: e.clientX, sy: e.clientY, movio: false, desde: posDe(p) };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || d.id !== p.id) return;
              if (!d.movio && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return;
              d.movio = true;
              const c = coords(e);
              onMover(p, c.x, c.y, false);
            }}
            onPointerUp={(e) => {
              const d = drag.current;
              drag.current = null;
              if (!d || d.id !== p.id) return;
              if (!d.movio) {
                onSel(p.id);
                return;
              }
              const c = coords(e);
              onMover(p, Math.round(c.x * 2) / 2, Math.round(c.y * 2) / 2, true, d.desde);
              onSel(p.id);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") onSel(p.id);
            }}
          >
            {+p.id.slice(-2)}
          </button>
        );
      })}
      <span className={css.puerta}>Puerta</span>
    </div>
  );
}

function FichaPlanta({ sala, planta, extra, onNota, enZonaMala }: { sala: Sala; planta: Planta; extra: { fecha: string; texto: string; quien: string }[]; onNota: (t: string) => void; enZonaMala: boolean }) {
  const origen = useOrigen();
  const [texto, setTexto] = useState("");
  const historia = [...extra, ...historiaPlanta(sala, planta.id, planta.nota)];
  return (
    <div className="card flat">
      <div className="row between" style={{ alignItems: "flex-start" }}>
        <div>
          <IdeaTag>Ficha viva de cada planta</IdeaTag>
          <h3 style={{ margin: "2px 0 4px" }}>{planta.id}</h3>
          <GenTag gen={planta.gen} />
          <div className="small muted">{sala.nombre} · {sala.detalleEtapa}</div>
          <div className="row" style={{ gap: 6, marginTop: 6 }}>
            {planta.estado === "warn" ? <Pill tone="warn">Con observación</Pill> : <Pill tone="ok">Sana</Pill>}
            {enZonaMala && <Pill tone="crit">Zona con mal clima</Pill>}
          </div>
        </div>
        <div style={{ textAlign: "center" }}>
          <QR value={`${origen}/cultivo?planta=${planta.id}`} size={84} />
          <div className="tiny muted">QR de la maceta</div>
        </div>
      </div>
      {planta.nota && <p className="small warn-text" style={{ margin: "10px 0 0" }}>{planta.nota}</p>}
      <div className="divider" />
      <div className="stack tight" style={{ maxHeight: 190, overflowY: "auto" }}>
        {historia.map((h, i) => (
          <div key={i} className="row nowrap small" style={{ alignItems: "flex-start" }}>
            <span className="mono tiny muted" style={{ minWidth: 70 }}>{fechaCorta(h.fecha)}</span>
            <span style={{ flex: 1 }}>{h.texto} <span className="muted tiny">· {h.quien}</span></span>
          </div>
        ))}
      </div>
      <div className="divider" />
      <form
        className="row nowrap"
        onSubmit={(e) => {
          e.preventDefault();
          if (!texto.trim()) return;
          onNota(texto.trim());
          setTexto("");
        }}
      >
        <input type="text" placeholder="Anotar una tarea u observación" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Observación" />
        <button type="submit" className="btn sm">Guardar</button>
      </form>
      <div className="row" style={{ marginTop: 8, gap: 6 }}>
        <button type="button" className="btn ghost sm" onClick={() => onNota("Riego manual de 1,5 L")}>Registré un riego</button>
        <button type="button" className="btn ghost sm" onClick={() => onNota("Poda de bajos")}>Hice una poda</button>
      </div>
    </div>
  );
}
