"use client";

// Formulario del diario de bienestar con la escala de caras dibujada (sin
// emojis). Guarda igual que el del socio: entrada en el diario del club y
// 5 Holistic Points por registrar. Es registro y acompañamiento, no consejo médico.

import { useState } from "react";
import { idClub, setClub } from "@/components/club/useClub";
import { GENETICAS_DISPONIBLES, type GeneticaId, type Socio } from "@/lib/data";
import type { EntradaDiario } from "@/lib/data/club";
import { HOY } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Cara, GESTO } from "./Cara";
import s from "./club2.module.css";

export function DiarioCalmo({ socio, onGuardado }: { socio: Socio; onGuardado?: (e: EntradaDiario) => void }) {
  const st = useStore();
  const [gen, setGen] = useState<GeneticaId>(socio.fav[0] ?? "northern");
  const [obj, setObj] = useState(0);
  const [descanso, setDescanso] = useState(3);
  const [dolor, setDolor] = useState(socio.objetivo === "Dolor crónico" ? 5 : 1);
  const [animo, setAnimo] = useState(3);
  const [nota, setNota] = useState("");

  const guardar = () => {
    const e: EntradaDiario = { id: idClub("D"), socio: socio.n, fecha: HOY, gen, objetivo: obj, descanso, dolor, animo, nota: nota.trim() || undefined };
    setClub((x) => ({ ...x, diario: [e, ...x.diario] }));
    st.sumarPuntos(socio.n, 5, "registro en el diario de bienestar");
    setObj(0);
    setNota("");
    onGuardado?.(e);
  };

  return (
    <div className={s.diario}>
      <label className={s.diarioCampo}>
        <span className="rotulo">Flor que usaste</span>
        <select value={gen} onChange={(e) => setGen(e.target.value as GeneticaId)}>
          {GENETICAS_DISPONIBLES.map((g) => <option key={g.id} value={g.id}>{g.nombre}{socio.fav.includes(g.id) ? " (favorita)" : ""}</option>)}
        </select>
      </label>
      <fieldset className={s.carasCampo}>
        <legend className="small muted">¿Cómo te fue con tu objetivo ({socio.objetivo.toLowerCase()})?</legend>
        <div className={s.caras}>
          {[1, 2, 3, 4, 5].map((v) => (
            <button key={v} type="button" className={`${s.caraBtn} ${obj === v ? s.caraOn : ""}`} onClick={() => setObj(v)} aria-pressed={obj === v} aria-label={`${v} de 5: ${GESTO[v]}`}>
              <Cara valor={v} size={26} />
              <span className="mono">{v}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <div className={s.reglas}>
        <label>Descanso <b className="mono">{descanso}/5</b><input type="range" min={1} max={5} value={descanso} onChange={(e) => setDescanso(+e.target.value)} /></label>
        <label>Dolor <b className="mono">{dolor}/10</b><input type="range" min={0} max={10} value={dolor} onChange={(e) => setDolor(+e.target.value)} /></label>
        <label>Ánimo <b className="mono">{animo}/5</b><input type="range" min={1} max={5} value={animo} onChange={(e) => setAnimo(+e.target.value)} /></label>
      </div>
      <input type="text" placeholder="Nota opcional (por ejemplo: dormí de corrido)" value={nota} onChange={(e) => setNota(e.target.value)} aria-label="Nota opcional" />
      <button type="button" className="btn green" disabled={!obj} onClick={guardar}>{obj ? "Guardar en mi diario" : "Elegí una carita para guardar"}</button>
      <span className="tiny muted">Es un registro personal para vos y tu médico. No es un consejo médico.</span>
    </div>
  );
}
