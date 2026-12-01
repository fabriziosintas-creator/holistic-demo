"use client";

// ★ Academia Holistic: los cursos son categorías del ciclo, como las cuatro
// partes del plan del bidón (PART 1 a PART 4, cada una en el color de su
// línea). El avance del alumno es la palanca en H: marca a qué parte llegó y,
// cuando pasa a la siguiente, hace el cambio. Gratis para socios; el público
// paga cada curso (precios de ejemplo). Al terminar, certificado en papel.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import s from "@/app/(panel)/academia/academia.module.css";
import { CajaCambios, NOMBRE_MARCHA, type Marcha } from "@/components/carrera";
import { Icono } from "@/components/Icono";
import { BarraLiquida } from "@/components/marca2/Instrumentos";
import { Ola } from "@/components/marca2/Ola";
import { PanelFoto, type LineaFoto } from "@/components/marca2/PanelFoto";
import { IdeaTag, Modal, Pill, QR } from "@/components/ui";
import { huella } from "@/components/gestion/comun";
import { CURSOS, type Curso } from "@/lib/data/gestion";
import { HOY, fechaLarga, fmt, money } from "@/lib/format";
import { FOTOS, type Foto } from "@/lib/fotos";
import { useStore } from "@/lib/store";

type Avance = Record<string, Record<string, number>>;
type Parte = 1 | 2 | 3 | 4;

const AVANCE_INICIAL: Avance = {
  "1023": { inicial: 5, nutricion: 2 },
  "1110": { inicial: 3 },
  publico: {},
};

/* Cada curso es una categoría del ciclo. El orden sigue al cultivo: arrancar,
   nutrir, cuidar la flora de plagas y hongos, y el último mes (cosecha y curado).
   La foto de cada portada es de esa etapa. */
export const CATEGORIAS: { parte: Parte; curso: string; color: string; linea: LineaFoto; foto: Foto; enfoque: string }[] = [
  { parte: 1, curso: "inicial", color: "var(--verde)", linea: "verde", foto: FOTOS.raices, enfoque: "50% 55%" },
  { parte: 2, curso: "nutricion", color: "var(--celeste)", linea: "celeste", foto: FOTOS.salaLed, enfoque: "50% 35%" },
  { parte: 3, curso: "plagas", color: "var(--violeta)", linea: "violeta", foto: FOTOS.plantinManos, enfoque: "50% 50%" },
  { parte: 4, curso: "cosecha", color: "var(--rosa)", linea: "rosa", foto: FOTOS.tricomas, enfoque: "50% 50%" },
];

/** El color de la línea y su versión oscura (para texto chico y fondos con letra blanca). */
export const colorDe = (color: string) => ({ "--c": color, "--c-tinta": `color-mix(in srgb, ${color} 70%, #000)` }) as CSSProperties;
/** "Parte 2 · vegetativo y preflora" → "vegetativo y preflora" */
const etapa = (m: Parte) => NOMBRE_MARCHA[m].split(" · ")[1];

function IcoPlay({ size = 9 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4.5 2.3v11.4L13.2 8z" fill="currentColor" />
    </svg>
  );
}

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
  const cursoDe = (id: string) => CURSOS.find((c) => c.id === id)!;

  // A qué parte llegó: la más alta en la que ya vio alguna clase (punto muerto si ninguna)
  const marcha: Marcha = CATEGORIAS.reduce<Marcha>((m, p) => (hechas(cursoDe(p.curso)) > 0 ? p.parte : m), 0);
  const actual = marcha ? CATEGORIAS[marcha - 1] : null;
  const cursoActual = actual ? cursoDe(actual.curso) : null;
  const terminadas = CATEGORIAS.filter((p) => { const c = cursoDe(p.curso); return hechas(c) >= c.lecciones.length; }).map((p) => p.parte);
  const colorActual = actual?.color ?? "var(--etiqueta)";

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
  const catCert = cert ? CATEGORIAS.find((p) => p.curso === cert.id) : undefined;

  const textoMarcha = !actual || !cursoActual
    ? esSocio
      ? "Todavía no arrancó ningún curso: la primera clase pone la PART 1."
      : "Elegí un curso y pagalo una vez: la primera clase saca la palanca de punto muerto."
    : null;
  const nActual = cursoActual ? hechas(cursoActual) : 0;

  return (
    <section className={`etq ${s.academia}`} style={colorDe(colorActual)} aria-labelledby="academia-titulo">
      <div className={s.academiaHead}>
        <div>
          <span className="rotulo">Academia Holistic · cuatro categorías del ciclo · certificado al terminar</span>
          <h2 id="academia-titulo">Cursos por categoría</h2>
        </div>
        <div className={s.verComo}>
          <label htmlFor="ac-alumno">Ver como</label>
          <select id="ac-alumno" value={alumno} onChange={(e) => setAlumno(e.target.value)}>
            {destacados.map((x) => <option key={x.n} value={String(x.n)}>{x.nombre} (socio)</option>)}
            <option value="publico">Público general</option>
          </select>
          <IdeaTag>Academia Holistic</IdeaTag>
        </div>
      </div>

      {/* ---------- La palanca del alumno: a qué parte llegó ---------- */}
      <div className={s.marcha}>
        <span
          className={s.marchaCaja}
          role="img"
          aria-label={actual && cursoActual ? `${nombreAlumno} va en la Part ${marcha}, ${etapa(actual.parte)}: ${cursoActual.titulo}, ${nActual} de ${cursoActual.lecciones.length} clases` : `${nombreAlumno}: punto muerto, sin cursos empezados`}
        >
          <CajaCambios marcha={marcha} size={104} />
        </span>
        <div className={s.marchaTexto}>
          <span className="rotulo">{nombreAlumno} · {esSocio ? "socio, cursos gratis" : "público, paga por curso"}</span>
          {actual && cursoActual ? (
            <>
              <span className={`numero ${s.marchaPart}`}>Part {marcha} <small>{etapa(actual.parte)}</small></span>
              <span className={s.marchaDet}>
                <b>{cursoActual.titulo}</b>: {nActual >= cursoActual.lecciones.length ? "terminado, con certificado" : `${nActual} de ${cursoActual.lecciones.length} clases`}
                {terminadas.length > 0 && <> · terminó {terminadas.map((t) => `Part ${t}`).join(", ")}</>}
              </span>
            </>
          ) : (
            <>
              <span className={`numero ${s.marchaPart}`}>Punto muerto</span>
              <span className={s.marchaDet}>{textoMarcha}</span>
            </>
          )}
        </div>
        <ol className={s.marchaPartes} aria-label="Avance por categoría">
          {CATEGORIAS.map((p) => {
            const c = cursoDe(p.curso);
            const n = hechas(c);
            const fin = n >= c.lecciones.length;
            return (
              <li key={p.parte} style={colorDe(p.color)} className={fin ? s.parteHecha : n > 0 ? s.parteEnCurso : ""} aria-label={`Part ${p.parte}: ${fin ? "terminada" : n > 0 ? `${n} de ${c.lecciones.length} clases` : "sin empezar"}`}>
                <b>P{p.parte}</b>
                <span>{fin ? "lista" : n > 0 ? `${n}/${c.lecciones.length}` : "—"}</span>
              </li>
            );
          })}
        </ol>
      </div>

      <p className="small muted" style={{ margin: "0 0 12px" }}>{esSocio ? "Socios: todos los cursos gratis y suman Holistic Points." : "Público: cada curso se paga una vez con MercadoPago. Precios de ejemplo."}</p>

      {/* ---------- Las cuatro categorías ---------- */}
      <div className={s.categorias}>
        {CATEGORIAS.map((p) => {
          const c = cursoDe(p.curso);
          const n = hechas(c);
          const total = c.lecciones.length;
          const fin = n >= total;
          const play = reproduce?.curso === c.id;
          const min = c.lecciones.reduce((a, l) => a + l.min, 0);
          return (
            <article key={c.id} className={`${s.categoria} ${p.parte === marcha ? s.categoriaOn : ""}`} style={colorDe(p.color)} aria-label={`Part ${p.parte}, ${etapa(p.parte)}: ${c.titulo}`}>
              <PanelFoto foto={p.foto} linea={p.linea} sizes="(max-width: 560px) 100vw, (max-width: 1100px) 50vw, 300px" enfoque={p.enfoque} className={s.portada}>
                <span className={s.part}>Part {p.parte}</span>
                <span className={s.portadaRot}>{total} clases · {min} min</span>
                <Ola sentido="horizontal" color="var(--panel)" respira={false} className={s.portadaOla} />
              </PanelFoto>
              <div className={s.cursoBody}>
                <span className={s.etapa}>{etapa(p.parte)}</span>
                <h3 className={s.cursoTitulo}>{c.titulo}</h3>
                <span className="small muted">{c.bajada}</span>
                <div className={s.cursoMeta}>
                  <span>{fmt(c.alumnos)} alumnos</span>
                  {esSocio ? <Pill tone="ok">Gratis para socios</Pill> : comprados.includes(c.id) ? <Pill tone="info">Comprado</Pill> : <Pill>{money(c.precio)}</Pill>}
                </div>
                <ol className={s.lecciones}>
                  {c.lecciones.map((l, k) => (
                    <li key={l.titulo} className={`${s.leccion} ${k < n ? s.ok : ""} ${play && k === n ? s.play : ""}`}>
                      <i aria-hidden="true">{k < n ? <Icono nombre="check" size={10} /> : play && k === n ? <IcoPlay /> : null}</i>
                      <span style={{ flex: 1 }}>{l.titulo}</span>
                      <span className={s.min}>{l.min}′</span>
                    </li>
                  ))}
                </ol>
                <div className={s.avance}>
                  <div className={s.avanceRot}><span>{play ? "Reproduciendo…" : "Avance"}</span><span>{play ? `${reproduce!.pct}%` : `${n}/${total}`}</span></div>
                  <BarraLiquida valor={play ? reproduce!.pct / 100 : n / total} color="var(--c)" titulo={play ? `Clase en curso: ${reproduce!.pct}%` : `${c.titulo}: ${n} de ${total} clases`} alto={12} />
                </div>
                {!habilitado(c) ? (
                  <button type="button" className="btn sm" onClick={() => comprar(c)}>Comprar con MercadoPago</button>
                ) : fin ? (
                  <button type="button" className="btn green sm" onClick={() => setCert(c)}>Ver certificado</button>
                ) : (
                  <button type="button" className="btn ghost sm" disabled={!!reproduce} onClick={() => verClase(c)}>{n === 0 ? "Empezar curso" : "Ver próxima clase"}</button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <Modal open={!!cert} onClose={() => setCert(null)} title="Certificado de finalización">
        {cert && (
          <div className="stack">
            <div className={s.certificado} style={colorDe(catCert?.color ?? "var(--etiqueta)")}>
              {catCert && (
                <span className={s.certSello} role="img" aria-label={`Sello: Part ${catCert.parte} aprobada`}>
                  <b>Part {catCert.parte}</b>
                  aprobada
                </span>
              )}
              <h3>Academia Holistic</h3>
              <div style={{ fontSize: 13 }}>certifica que</div>
              <div className={s.certNombre}>{nombreAlumno}</div>
              <div style={{ fontSize: 13 }}>completó el curso</div>
              <div className={s.certCurso}>{cert.titulo}</div>
              <div style={{ fontSize: 12, color: "#555" }}>{cert.lecciones.length} clases · {cert.lecciones.reduce((a, l) => a + l.min, 0)} minutos · {fechaLarga(HOY)} de 2026</div>
              <div className={s.raceBar} role="img" aria-label="Bandera a cuadros: curso terminado" />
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
    </section>
  );
}
