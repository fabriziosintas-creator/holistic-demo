"use client";

// ★ Academia Holistic: cursos cortos con avance y certificado,
// gratis para socios y pagos para el público (precios de ejemplo).

import { useEffect, useRef, useState } from "react";
import s from "@/app/(panel)/academia/academia.module.css";
import { Bar, Modal, Pill, QR } from "@/components/ui";
import { huella } from "@/components/gestion/comun";
import { CURSOS, type Curso } from "@/lib/data/gestion";
import { HOY, fechaLarga, fmt, money } from "@/lib/format";
import { useStore } from "@/lib/store";

type Avance = Record<string, Record<string, number>>;

const AVANCE_INICIAL: Avance = {
  "1023": { inicial: 5, nutricion: 2 },
  "1110": { inicial: 3 },
  publico: {},
};

export function AcademiaCursos() {
  const { socios, sumarPuntos, addAudit, toast } = useStore();
  const destacados = socios.filter((x) => x.destacado);
  const [alumno, setAlumno] = useState("1023");
  const [avance, setAvance] = useState<Avance>(AVANCE_INICIAL);
  const [comprados, setComprados] = useState<string[]>([]);
  const [reproduce, setReproduce] = useState<{ curso: string; pct: number } | null>(null);
  const [cert, setCert] = useState<Curso | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const esSocio = alumno !== "publico";
  const socio = esSocio ? socios.find((x) => String(x.n) === alumno) : undefined;
  const nombreAlumno = socio?.nombre ?? "Alumno del público";
  const hechas = (c: Curso) => avance[alumno]?.[c.id] ?? 0;
  const habilitado = (c: Curso) => esSocio || comprados.includes(c.id);

  const comprar = (c: Curso) => {
    setComprados((l) => [...l, c.id]);
    addAudit("Curso pagado", `${c.titulo}: alumno del público pagó ${money(c.precio)} con MercadoPago (precio de ejemplo)`);
    toast(`Pago aprobado por MercadoPago: ${c.titulo}`);
  };

  const verClase = (c: Curso) => {
    if (reproduce) return;
    let pct = 0;
    setReproduce({ curso: c.id, pct: 0 });
    timer.current = setInterval(() => {
      pct = Math.min(100, pct + 10);
      setReproduce({ curso: c.id, pct });
      if (pct >= 100) {
        if (timer.current) clearInterval(timer.current);
        const n = hechas(c) + 1;
        setAvance((a) => ({ ...a, [alumno]: { ...(a[alumno] ?? {}), [c.id]: n } }));
        setReproduce(null);
        if (n >= c.lecciones.length) {
          setCert(c);
          addAudit("Certificado", `${nombreAlumno} terminó el curso ${c.titulo}`);
          if (socio) sumarPuntos(socio.n, 50, `terminaste ${c.titulo}`);
        } else {
          toast(`Clase vista: ${c.lecciones[n - 1].titulo}`);
        }
      }
    }, 110);
  };

  const codigo = cert ? huella(`${alumno}|${cert.id}|${HOY}`).toUpperCase() : "";

  return (
    <div>
      <div className="row between" style={{ marginBottom: 12 }}>
        <div className="row">
          <label htmlFor="ac-alumno" style={{ margin: 0 }}>Ver como</label>
          <select id="ac-alumno" value={alumno} onChange={(e) => setAlumno(e.target.value)} style={{ width: "auto" }}>
            {destacados.map((x) => <option key={x.n} value={String(x.n)}>{x.nombre} (socio)</option>)}
            <option value="publico">Público general</option>
          </select>
        </div>
        <span className="small muted">{esSocio ? "Socios: todos los cursos gratis y suman Holistic Points." : "Público: cada curso se paga una vez con MercadoPago. Precios de ejemplo."}</span>
      </div>
      <div className={s.cursos}>
        {CURSOS.map((c) => {
          const n = hechas(c);
          const total = c.lecciones.length;
          const fin = n >= total;
          const play = reproduce?.curso === c.id;
          const min = c.lecciones.reduce((a, l) => a + l.min, 0);
          return (
            <div key={c.id} className={s.curso}>
              <div className={s.portada} style={{ backgroundImage: `radial-gradient(120% 120% at 100% 0%, ${c.color}55, transparent 60%), linear-gradient(90deg, ${c.color} 0 4px, transparent 4px)` }}>
                <span className="tiny" style={{ color: c.color, fontFamily: "var(--f-mono)", letterSpacing: ".1em" }}>{total} CLASES · {min} MIN</span>
                <b>{c.titulo}</b>
              </div>
              <div className={s.cursoBody}>
                <span className="small muted">{c.bajada}</span>
                <div className="row between tiny">
                  <span className="muted">{fmt(c.alumnos)} alumnos</span>
                  {esSocio ? <Pill tone="ok">Gratis para socios</Pill> : comprados.includes(c.id) ? <Pill tone="info">Comprado</Pill> : <Pill>{money(c.precio)}</Pill>}
                </div>
                <div className="stack tight">
                  {c.lecciones.map((l, k) => (
                    <div key={l.titulo} className={`${s.leccion} ${k < n ? s.ok : ""} ${play && k === n ? s.play : ""}`}>
                      <i>{k < n ? "✓" : play && k === n ? "▶" : ""}</i>
                      <span style={{ flex: 1 }}>{l.titulo}</span>
                      <span className="mono">{l.min}′</span>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: "auto" }}>
                  <div className="row between tiny muted" style={{ marginBottom: 3 }}><span>{play ? "Reproduciendo…" : "Avance"}</span><span>{play ? `${reproduce!.pct}%` : `${n}/${total}`}</span></div>
                  <Bar value={play ? reproduce!.pct : n} max={play ? 100 : total} color={c.color} />
                </div>
                {!habilitado(c) ? (
                  <button type="button" className="btn sm" onClick={() => comprar(c)}>Comprar con MercadoPago</button>
                ) : fin ? (
                  <button type="button" className="btn green sm" onClick={() => setCert(c)}>Ver certificado</button>
                ) : (
                  <button type="button" className="btn ghost sm" disabled={!!reproduce} onClick={() => verClase(c)}>{n === 0 ? "Empezar curso" : "Ver próxima clase"}</button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={!!cert} onClose={() => setCert(null)} title="Certificado de finalización">
        {cert && (
          <div className="stack">
            <div className={s.certificado}>
              <h3>Academia Holistic</h3>
              <div style={{ fontSize: 13 }}>certifica que</div>
              <div className={s.certNombre}>{nombreAlumno}</div>
              <div style={{ fontSize: 13 }}>completó el curso</div>
              <div style={{ fontFamily: "var(--f-display)", fontWeight: 700, fontSize: 18, marginTop: 4 }}>{cert.titulo}</div>
              <div style={{ fontSize: 12, color: "#555" }}>{cert.lecciones.length} clases · {cert.lecciones.reduce((a, l) => a + l.min, 0)} minutos · {fechaLarga(HOY)} de 2026</div>
              <div className={s.raceBar}><i style={{ background: "#5fd38d" }} /><i style={{ background: "#5ec8e8" }} /><i style={{ background: "#a98bf0" }} /><i style={{ background: "#f28ab8" }} /></div>
              <div className="row" style={{ justifyContent: "center", gap: 14 }}>
                <QR value={`Certificado Academia Holistic ${codigo} · ${nombreAlumno} · ${cert.titulo} · datos de ejemplo`} size={74} />
                <div style={{ textAlign: "left", fontSize: 11, color: "#555" }}>Código de verificación<br /><b style={{ fontFamily: "var(--f-mono)", color: "#141414", fontSize: 13 }}>{codigo}</b><br />Escaneá para validar</div>
              </div>
            </div>
            <div className="row between">
              <span className="small muted">{socio ? `${socio.nombre} sumó 50 Holistic Points.` : "Queda en la cuenta del alumno."}</span>
              <button type="button" className="btn green sm" onClick={() => { toast("Certificado enviado por WhatsApp y guardado en la app"); setCert(null); }}>Enviar por WhatsApp</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
