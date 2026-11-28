"use client";

// Calendario que se arma solo: genética + fecha de siembra + línea Holistic
// → todas las tareas del ciclo con la dosis Holistic de cada semana.

import { useState } from "react";
import { GEN, GENETICAS } from "@/lib/data";
import { LINEAS, calendarioCiclo, dosisTexto, type EtapaCiclo, type LineaCultivo } from "@/lib/data/cultivo";
import { HOY, dias, fechaCorta, fechaDiaMes } from "@/lib/format";
import { useStore } from "@/lib/store";
import { BlockHead } from "./piezas";

const COLOR_ETAPA: Record<EtapaCiclo, string> = {
  Enraizamiento: "var(--verde)",
  Vegetativo: "var(--verde)",
  Preflora: "var(--celeste)",
  Floración: "var(--violeta)",
  Final: "var(--rosa)",
  "Cosecha y secado": "var(--warn)",
  Curado: "var(--warn)",
};

export function Calendario() {
  const { toast, addAudit } = useStore();
  const [gen, setGen] = useState<(typeof GENETICAS)[number]["id"]>("amnesia");
  const [siembra, setSiembra] = useState(HOY);
  const [linea, setLinea] = useState<LineaCultivo>("Race");
  const [cargado, setCargado] = useState(false);

  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(siembra) ? siembra : HOY;
  const semanas = calendarioCiclo(gen, fecha, linea);
  const cosecha = semanas.find((s) => s.etapa === "Cosecha y secado")!;
  const envasado = semanas.find((s) => s.etapa === "Curado")!;
  const tareas = semanas.reduce((a, s) => a + s.tareas.length, 0);
  const actual = semanas.findIndex((s, i) => dias(s.desde) <= 0 && (i === semanas.length - 1 || dias(semanas[i + 1].desde) > 0));

  // Franja de etapas para ver el ciclo completo de un vistazo
  const tramos: { etapa: EtapaCiclo; n: number }[] = [];
  for (const s of semanas) {
    const last = tramos[tramos.length - 1];
    if (last && last.etapa === s.etapa) last.n++;
    else tramos.push({ etapa: s.etapa, n: 1 });
  }

  return (
    <div className="card">
      <BlockHead titulo="Calendario que se arma solo" idea="Calendario que se arma solo" />
      <p className="muted small" style={{ marginTop: -4 }}>Elegí la genética, la fecha de siembra y la línea Holistic. El sistema arma todas las tareas del ciclo con la dosis de cada semana.</p>
      <div className="grid g3">
        <div>
          <label htmlFor="cal-gen">Genética</label>
          <select id="cal-gen" value={gen} onChange={(e) => { setGen(e.target.value as typeof gen); setCargado(false); }}>
            {GENETICAS.map((g) => <option key={g.id} value={g.id}>{g.nombre} · {g.semanasVege + g.semanasFlora} semanas</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="cal-fecha">Fecha de siembra</label>
          <input id="cal-fecha" type="date" value={siembra} onChange={(e) => { setSiembra(e.target.value); setCargado(false); }} />
        </div>
        <div>
          <label>Línea Holistic</label>
          <div className="chips">
            {LINEAS.map((l) => (
              <button key={l} type="button" className={`chip ${linea === l ? "on" : ""}`} onClick={() => { setLinea(l); setCargado(false); }}>Línea {l}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid g4 mt">
        <div className="card flat"><div className="tiny muted">Semanas de ciclo</div><b className="mono">{semanas.length}</b></div>
        <div className="card flat"><div className="tiny muted">Tareas generadas</div><b className="mono">{tareas}</b></div>
        <div className="card flat"><div className="tiny muted">Cosecha estimada</div><b className="mono">{fechaCorta(cosecha.desde)}</b></div>
        <div className="card flat"><div className="tiny muted">Listo para dispensar</div><b className="mono">{fechaCorta(envasado.desde)}</b></div>
      </div>

      <div className="row nowrap mt" style={{ gap: 2 }} aria-label="Etapas del ciclo">
        {tramos.map((t, i) => (
          <div key={i} style={{ flex: t.n, minWidth: 0 }}>
            <div style={{ height: 8, borderRadius: 4, background: COLOR_ETAPA[t.etapa], opacity: 0.85 }} />
            <div className="tiny muted" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.etapa}</div>
          </div>
        ))}
      </div>

      <div className="tablewrap mt" style={{ maxHeight: 360, overflowY: "auto" }}>
        <table className="wrap">
          <thead>
            <tr><th>Sem.</th><th>Desde</th><th>Etapa</th><th>Tareas</th><th>Dosis Holistic por litro (ejemplo)</th></tr>
          </thead>
          <tbody>
            {semanas.map((s, i) => (
              <tr key={s.semana} className={i === actual ? "sel" : ""}>
                <td className="mono">{s.semana}</td>
                <td className="mono" style={{ minWidth: 64, whiteSpace: "nowrap" }}>{fechaDiaMes(s.desde)}</td>
                <td style={{ minWidth: 100 }}><span className="swatch" style={{ background: COLOR_ETAPA[s.etapa] }} />{s.etapa}</td>
                <td style={{ minWidth: 220 }}>{s.tareas.join(". ")}</td>
                <td style={{ minWidth: 200 }}>{s.dosis.length ? s.dosis.map(dosisTexto).join(" + ") : <span className="muted">Sin fertilizante</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="row between mt">
        <span className="tiny muted">{GEN[gen].nombre}: {GEN[gen].semanasVege} semanas de vegetativo y {GEN[gen].semanasFlora} de flora. Dosis de ejemplo hasta cargar la tabla oficial.</span>
        <button
          type="button"
          className="btn green"
          disabled={cargado}
          onClick={() => {
            setCargado(true);
            addAudit("Calendario de cultivo", `${GEN[gen].nombre} sembrada el ${fechaCorta(fecha)}: ${tareas} tareas con Línea ${linea}`);
            toast(`${tareas} tareas cargadas en el celular del equipo. Cosecha estimada: ${fechaCorta(cosecha.desde)}`);
          }}
        >
          {cargado ? "Tareas cargadas" : "Cargar tareas al equipo"}
        </button>
      </div>
    </div>
  );
}
