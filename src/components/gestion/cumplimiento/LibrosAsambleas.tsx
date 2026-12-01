"use client";

// Libros digitales con firma de la comisión y asambleas online
// (convocatoria, quórum, votación y acta generada). Cada acta es un papel del
// libro: número en mono, renglones de firma con el garabato de cada integrante
// y, cuando firman todos, el sello de cerrada con su huella.

import { useEffect, useRef, useState } from "react";
import s from "@/app/(panel)/cumplimiento/cumplimiento.module.css";
import { Bar, Pill, Tabs } from "@/components/ui";
import { Bloque, huella } from "@/components/gestion/comun";
import { COMISION, type Acta } from "@/lib/data/gestion";
import { HOY, fechaCorta, fechaLarga, horaAhora, seeded } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Sello, hashTexto } from "./Sello";

type Libro = "actas" | "asambleas" | "socios";

const pad3 = (n: number) => String(n).padStart(3, "0");

/** La firma de cada integrante: un garabato determinista (siempre la misma mano). */
function garabato(nombre: string): string {
  const r = seeded(hashTexto(nombre));
  const partes = [`M${(4 + r() * 4).toFixed(1)} ${(18 + r() * 6).toFixed(1)}`];
  let x = 8;
  for (let i = 0; i < 7; i++) {
    x += 8 + r() * 5;
    const alto = i % 2 === 0;
    const y = alto ? 4 + r() * 7 : 21 + r() * 6;
    partes.push(`S${(x - 4 - r() * 3).toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${(alto ? y + 6 : y - 6).toFixed(1)}`);
  }
  partes.push(`M${(6 + r() * 8).toFixed(1)} ${(29 + r() * 2).toFixed(1)}Q${(50 + r() * 10).toFixed(1)} ${(24 + r() * 5).toFixed(1)} ${(100 + r() * 12).toFixed(1)} ${(25 + r() * 4).toFixed(1)}`);
  return partes.join("");
}

/** Renglón de firma: garabato en tinta sobre la línea, nombre y hora abajo. */
function Firma({ nombre, hora, nueva }: { nombre: string; hora: string | null; nueva: boolean }) {
  return (
    <span className={`${s.firmaLinea} ${hora ? s.firmada : ""} ${nueva ? s.firmaNueva : ""}`}>
      <svg viewBox="0 0 120 34" className={s.garabato} aria-hidden="true">
        {hora && <path d={garabato(nombre)} pathLength={1} />}
      </svg>
      <span className={s.firmaNombre}>{nombre}</span>
      <span className={s.firmaHora}>{hora ? `Firmó ${hora}` : "Falta firma"}</span>
    </span>
  );
}

export function LibrosDigitales({ actas, setActas }: { actas: Acta[]; setActas: (f: (a: Acta[]) => Acta[]) => void }) {
  const { usuario, socios, addAudit, toast } = useStore();
  const [libro, setLibro] = useState<Libro>("actas");
  const [nuevas, setNuevas] = useState<string[]>([]);
  const esFirmante = (COMISION as readonly string[]).includes(usuario);

  const firmar = (a: Acta) => {
    if (!esFirmante) {
      toast(`${usuario} no integra la comisión: no puede firmar actas`);
      return;
    }
    const hora = `${fechaCorta(HOY).slice(0, 5)} ${horaAhora()}`;
    setActas((l) => l.map((x) => (x.id === a.id ? { ...x, firmas: { ...x.firmas, [usuario]: hora } } : x)));
    setNuevas((n) => [...n, `${a.id}|${usuario}`]);
    addAudit("Firma de acta", `${usuario} firmó el acta ${a.numero} del libro de ${a.libro === "actas" ? "actas" : "asambleas"}`);
    toast(`Acta ${a.numero} firmada por ${usuario}`);
  };

  const pedir = (a: Acta) => {
    const faltan = Object.entries(a.firmas).filter(([, f]) => !f).map(([n]) => n);
    toast(`Pedido de firma enviado por WhatsApp a ${faltan.join(" y ")}`);
  };

  const lista = actas.filter((a) => a.libro === libro).sort((a, b) => b.numero - a.numero);
  const altas = [...socios].sort((a, b) => b.alta.localeCompare(a.alta)).slice(0, 6);

  return (
    <Bloque id="libros" titulo="Libros digitales" idea="Libros digitales" accion={<Pill tone={esFirmante ? "ok" : "warn"}>Firmás como {usuario}</Pill>}>
      <Tabs<Libro> value={libro} onChange={setLibro} tabs={[{ id: "actas", label: "Actas de comisión" }, { id: "asambleas", label: "Asambleas" }, { id: "socios", label: "Registro de socios" }]} />
      {libro === "socios" ? (
        <div className="stack tight">
          <p className="small muted" style={{ margin: 0 }}>{socios.length} socios en el libro. Cada alta queda con folio, fecha y quién la aprobó. Últimas altas:</p>
          <ol className={s.folios}>
            {altas.map((x, i) => (
              <li key={x.n}>
                <span className={s.folioN}>Folio {pad3(socios.length - i)}</span>
                <span className={s.folioNombre}>{x.nombre} <span className="muted">(#{x.n})</span></span>
                <span className={s.folioFecha}>{fechaCorta(x.alta)}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <div className="stack">
          {lista.map((a) => {
            const completas = Object.values(a.firmas).every(Boolean);
            const yaFirme = !!a.firmas[usuario];
            const h = huella(a.id + a.resumen + JSON.stringify(a.firmas));
            return (
              <article key={a.id} className={`${s.actaPapel} ${completas ? s.actaCerrada : ""}`}>
                <header className={s.actaRef}>
                  <span>{a.libro === "actas" ? "Libro de actas" : "Libro de asambleas"} · N.º {pad3(a.numero)}</span>
                  <span>{fechaCorta(a.fecha)}</span>
                </header>
                <b className={s.actaTitulo}>{a.libro === "actas" ? "Acta" : "Acta de asamblea"} N.º {a.numero} · {a.titulo}</b>
                <p className="small muted" style={{ margin: "4px 0 12px" }}>{a.resumen}</p>
                <div className={s.firmasActa}>
                  {Object.entries(a.firmas).map(([n, f]) => <Firma key={n} nombre={n} hora={f} nueva={nuevas.includes(`${a.id}|${n}`)} />)}
                </div>
                <div className={s.actaPie}>
                  {completas ? (
                    <span className="small"><span className="ok-text">Cerrada</span> · <span className={s.hash}>huella {h}</span></span>
                  ) : (
                    <span className="small warn-text">Faltan firmas</span>
                  )}
                  {completas ? (
                    <Sello texto="Cerrada" tono="ok" arriba={`Acta N.º ${pad3(a.numero)}`} abajo={`Huella ${h}`} semilla={a.id} ancho={124} estampar={nuevas.some((k) => k.startsWith(`${a.id}|`))} />
                  ) : (
                    <div className="row" style={{ gap: 6 }}>
                      <button type="button" className="btn ghost sm" onClick={() => pedir(a)}>Pedir firmas</button>
                      <button type="button" className="btn green sm" onClick={() => firmar(a)} disabled={yaFirme}>{yaFirme ? "Ya firmaste" : `Firmar como ${usuario}`}</button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
          <p className="note" style={{ margin: 0 }}>Cambiá &quot;Ver como&quot; arriba (Presidencia, Tesorería o Cultivo) para firmar con cada integrante de la comisión.</p>
        </div>
      )}
    </Bloque>
  );
}

const PUNTOS = ["Memoria y balance 2025-2026", "Cuota social 2027 de $ 39.000 (monto de ejemplo)", "Ampliación de la Sala 2 para más cosecha"];
type Voto = { si: number; no: number; abs: number };
type Paso = "convocatoria" | "quorum" | "votacion" | "acta";

export function AsambleaOnline({ convocada, setConvocada, onGuardarActa }: { convocada: string | null; setConvocada: (h: string) => void; onGuardarActa: (a: Acta) => void }) {
  const { socios, usuario, addAudit, toast } = useStore();
  const [paso, setPaso] = useState<Paso>("convocatoria");
  const [presentes, setPresentes] = useState(0);
  const [votos, setVotos] = useState<Voto[]>(PUNTOS.map(() => ({ si: 0, no: 0, abs: 0 })));
  const [mio, setMio] = useState<(keyof Voto | null)[]>(PUNTOS.map(() => null));
  const [cerrada, setCerrada] = useState(false);
  const [guardada, setGuardada] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const conVoto = socios.filter((x) => x.cuota === "Al día").length;
  const quorum = Math.floor(conVoto / 2) + 1;
  const hayQuorum = presentes >= quorum;
  const meta = Math.round(conVoto * 0.72);

  const enviar = () => {
    const h = horaAhora();
    setConvocada(h);
    addAudit("Convocatoria a asamblea", `Asamblea ordinaria del 20/12 convocada a ${socios.length} socios por la app y WhatsApp`);
    toast(`Convocatoria enviada a ${socios.length} socios`);
  };

  const abrir = () => {
    if (timer.current) clearInterval(timer.current);
    setPresentes(0);
    let n = 0;
    timer.current = setInterval(() => {
      n = Math.min(meta, n + 3 + Math.floor(Math.random() * 5));
      setPresentes(n);
      if (n >= meta && timer.current) clearInterval(timer.current);
    }, 220);
  };

  const votar = (i: number, v: keyof Voto) => {
    if (cerrada) return;
    setMio((m) => m.map((x, k) => (k === i ? v : x)));
  };

  const cerrar = () => {
    // El resto de los presentes vota (simulación)
    const res = PUNTOS.map((_, i) => {
      const otros = Math.max(0, presentes - 1);
      const si = Math.round(otros * (i === 1 ? 0.71 : i === 2 ? 0.86 : 0.93));
      const no = Math.round((otros - si) * 0.6);
      const v: Voto = { si, no, abs: otros - si - no };
      const m = mio[i];
      if (m) v[m] += 1;
      else v.abs += 1;
      return v;
    });
    setVotos(res);
    setCerrada(true);
    addAudit("Votación de asamblea", `Votación cerrada con ${presentes} socios presentes`);
    toast("Votación cerrada: el acta se generó sola");
    setPaso("acta");
  };

  const texto = `ACTA DE ASAMBLEA ORDINARIA N.º 7

En la sede del club y en forma virtual, a los 20 días de diciembre de 2026, siendo las 19:00, se reúnen ${presentes} socios con derecho a voto sobre un padrón de ${conVoto}. Con quórum de ${quorum} socios alcanzado, preside Laura P.

${PUNTOS.map((p, i) => `${i + 1}. ${p}: ${votos[i].si > votos[i].no ? "APROBADO" : "RECHAZADO"} con ${votos[i].si} votos a favor, ${votos[i].no} en contra y ${votos[i].abs} abstenciones.`).join("\n")}

Sin más temas, se levanta la sesión. Firman la presidenta, la tesorera y el vocal.`;

  const guardar = () => {
    onGuardarActa({ id: "asam-7", libro: "asambleas", numero: 7, fecha: "2026-12-20", titulo: "Asamblea ordinaria 2026 (simulación)", resumen: PUNTOS.map((p, i) => `${p}: ${votos[i].si > votos[i].no ? "aprobado" : "rechazado"}`).join(". ") + ".", firmas: Object.fromEntries(COMISION.map((n) => [n, null])) });
    setGuardada(true);
    addAudit("Acta de asamblea", "Acta N.º 7 guardada en el libro de asambleas, pendiente de firmas");
    toast("Acta guardada en el libro de asambleas. Falta que firme la comisión.");
  };

  const pasos: { id: Paso; t: string; sub: string; hecho: boolean }[] = [
    { id: "convocatoria", t: "1. Convocatoria", sub: convocada ? `Enviada ${convocada}` : "Pendiente", hecho: !!convocada },
    { id: "quorum", t: "2. Quórum", sub: `${presentes} de ${quorum}`, hecho: hayQuorum },
    { id: "votacion", t: "3. Votación", sub: cerrada ? "Cerrada" : "Abierta", hecho: cerrada },
    { id: "acta", t: "4. Acta", sub: guardada ? "En el libro" : "Se genera sola", hecho: guardada },
  ];

  return (
    <Bloque id="asambleas" titulo="Asambleas online" idea="Asambleas online" accion={<Pill tone="info">Ordinaria · {fechaLarga("2026-12-20")}</Pill>}>
      <div className={s.stepper}>
        {pasos.map((p) => (
          <button key={p.id} type="button" className={`${s.stepBtn} ${paso === p.id ? s.on : ""} ${p.hecho ? s.hecho : ""}`} onClick={() => setPaso(p.id)}>
            <b>{p.t}</b>{p.sub}
          </button>
        ))}
      </div>

      {paso === "convocatoria" && (
        <div className="stack">
          <div className="card flat" style={{ padding: 12 }}>
            <b>Asamblea ordinaria 2026 · domingo 20 de diciembre, 19:00</b>
            <div className="muted small">En la sede y por la app. Orden del día:</div>
            <ol className="small" style={{ margin: "6px 0 0", paddingLeft: 18 }}>{PUNTOS.map((p) => <li key={p}>{p}</li>)}</ol>
          </div>
          <div className="row between">
            <span className="small muted">Llega a {socios.length} socios por la app y WhatsApp, con recordatorio 24 h antes. {conVoto} están al día y pueden votar.</span>
            <button type="button" className="btn green sm" onClick={() => { if (!convocada) enviar(); setPaso("quorum"); }}>{convocada ? "Seguir al quórum" : "Enviar convocatoria"}</button>
          </div>
        </div>
      )}

      {paso === "quorum" && (
        <div className="stack">
          <div className="row between">
            <div>
              <div><span className="numero" style={{ fontSize: 30 }}>{presentes}</span> <span className="muted" style={{ fontSize: 14 }}>presentes</span></div>
              <div className="small muted">Quórum: mitad más uno de {conVoto} socios al día = {quorum}</div>
            </div>
            <Pill tone={hayQuorum ? "ok" : "warn"}>{hayQuorum ? "Hay quórum" : "Esperando quórum"}</Pill>
          </div>
          <div style={{ position: "relative" }}>
            <Bar value={presentes} max={conVoto} color={hayQuorum ? "var(--verde)" : "var(--warn)"} />
            <span style={{ position: "absolute", left: `${(quorum / conVoto) * 100}%`, top: -4, bottom: -4, width: 2, background: "var(--fg)" }} title="Quórum" />
          </div>
          <div className="row">
            <button type="button" className="btn ghost sm" onClick={abrir}>Abrir la sala virtual (simulación)</button>
            <button type="button" className="btn green sm" disabled={!hayQuorum} onClick={() => setPaso("votacion")}>Empezar la votación</button>
          </div>
        </div>
      )}

      {paso === "votacion" && (
        <div className="stack">
          {PUNTOS.map((p, i) => (
            <div key={p} className="card flat" style={{ padding: 12 }}>
              <div className="row between">
                <b className="small">{i + 1}. {p}</b>
                <div className="chips">
                  {(["si", "no", "abs"] as const).map((v) => (
                    <button key={v} type="button" className={`chip ${mio[i] === v ? "on" : ""}`} onClick={() => votar(i, v)} disabled={cerrada}>{v === "si" ? "A favor" : v === "no" ? "En contra" : "Abstención"}</button>
                  ))}
                </div>
              </div>
              {cerrada && <div className="small muted" style={{ marginTop: 6 }}>{votos[i].si} a favor · {votos[i].no} en contra · {votos[i].abs} abstenciones</div>}
            </div>
          ))}
          <div className="row between">
            <span className="small muted">Votás como {usuario}. Cada voto queda firmado y es secreto para el resto.</span>
            <button type="button" className="btn green sm" onClick={cerrar} disabled={cerrada || !hayQuorum}>{hayQuorum ? "Cerrar votación" : "Falta quórum"}</button>
          </div>
        </div>
      )}

      {paso === "acta" && (
        cerrada ? (
          <div className="stack">
            <div className={s.acta}>{texto}</div>
            <div className="row between">
              <span className="small muted">Se generó sola con el padrón, el quórum y los votos.</span>
              <button type="button" className="btn green sm" onClick={guardar} disabled={guardada}>{guardada ? "Guardada en el libro" : "Guardar en el libro de asambleas"}</button>
            </div>
          </div>
        ) : (
          <div className="empty">El acta se arma sola cuando se cierra la votación.</div>
        )
      )}
    </Bloque>
  );
}
