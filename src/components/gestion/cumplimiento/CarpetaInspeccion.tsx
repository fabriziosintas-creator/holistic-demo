"use client";

// ★ Carpeta de inspección en un clic: arma un documento imprimible con el
// padrón, los lotes, el stock, los retiros del mes y la documentación de la ONG.

import { useEffect, useId, useRef, useState } from "react";
import s from "@/app/(panel)/cumplimiento/cumplimiento.module.css";
import { GEN, GENETICAS_DISPONIBLES } from "@/lib/data";
import type { DocOng, Limites } from "@/lib/data/gestion";
import { HOY, dias, fechaCorta, fmt, horaAhora } from "@/lib/format";
import { useStore } from "@/lib/store";
import { QR } from "@/components/ui";
import { huella } from "@/components/gestion/comun";
import { Sello } from "./Sello";

const PASOS = ["Padrón de socios autorizados", "Lotes y stock por genética", "Retiros del mes", "Documentación de la ONG", "Firmas y código de verificación"];

export function CarpetaBoton({ onAbrir, docs }: { onAbrir: (hora: string) => void; docs: DocOng[] }) {
  const { socios, lotes, retiros, addAudit } = useStore();
  const [paso, setPaso] = useState(-1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const mes = retiros.filter((r) => r.fecha.startsWith(HOY.slice(0, 7)));
  const armar = () => {
    if (paso >= 0) return;
    let i = 0;
    setPaso(0);
    const tick = () => {
      i++;
      setPaso(i);
      if (i < PASOS.length) timer.current = setTimeout(tick, 280);
      else {
        timer.current = setTimeout(() => {
          const hora = horaAhora();
          addAudit("Carpeta de inspección", `Generó la carpeta con ${socios.length} socios, ${lotes.length} lotes, ${mes.length} retiros y ${docs.length} documentos`, true);
          onAbrir(hora);
          setPaso(-1);
        }, 300);
      }
    };
    timer.current = setTimeout(tick, 280);
  };

  const conteos = [`${socios.length} socios`, `${lotes.length} lotes`, `${mes.length} retiros`, `${docs.length} documentos`, "Código QR"];
  const hojas = Math.max(0, paso);

  return (
    <div>
      <div className={s.folder}>
        <CarpetaDibujo hojas={hojas} referencia={`INSP-${HOY.split("-").join("")}`} />
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0 }}>Un botón arma la carpeta completa para mostrar en cualquier control: padrón de socios autorizados con sus vencimientos, lotes, stock, retiros del mes y documentación de la ONG.</p>
          <div className="row" style={{ marginTop: 14 }}>
            <button type="button" className="btn green" onClick={armar} disabled={paso >= 0}>{paso >= 0 ? "Armando la carpeta…" : "Armar carpeta de inspección"}</button>
            <span className="muted small">Se imprime o se guarda como PDF.</span>
          </div>
        </div>
      </div>
      {/* El índice de la carpeta: cada parte se tilda cuando su hoja entra */}
      <ol className={s.indice} aria-label="Índice de la carpeta">
        {PASOS.map((p, i) => (
          <li key={p} className={paso > i ? s.indHecho : undefined}>
            <span className={s.indN}>{String(i + 1).padStart(2, "0")}</span>
            <span className={s.indT}>{p}</span>
            <span className={s.indPuntos} aria-hidden="true" />
            <span className={s.indC}>{conteos[i]}</span>
            <span className={s.indTilde}>
              {paso > i && (
                <svg viewBox="0 0 12 12" width="12" height="12" role="img" aria-label="Lista">
                  <path d="M1.8 6.6 4.9 9.6 10.4 2.6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" />
                </svg>
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** La carpeta, en el verde de la etiqueta: las hojas entran de a una a medida que se arma cada parte.
 *  Con las cinco adentro, el rótulo cierra con la bandera a cuadros. */
function CarpetaDibujo({ hojas, referencia }: { hojas: number; referencia: string }) {
  const pat = `cuadros-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const completa = hojas >= PASOS.length;
  return (
    <svg viewBox="0 0 132 112" className={s.carpetaSvg} aria-hidden="true">
      <defs>
        <pattern id={pat} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="var(--panel)" />
          <rect width="2" height="2" fill="var(--fg)" />
          <rect x="2" y="2" width="2" height="2" fill="var(--fg)" />
        </pattern>
      </defs>
      {/* Tapa de atrás, con la solapa */}
      <path d="M8 18a4 4 0 0 1 4-4h29l7 7h72a4 4 0 0 1 4 4v79a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4Z" fill="var(--etiqueta)" />
      {PASOS.map((p, i) => (
        <g key={p} className={s.hoja} style={{ transform: hojas > i ? "none" : "translateY(-26px)", opacity: hojas > i ? 1 : 0 }}>
          <rect x={17 + i * 3} y={30 - i * 2.4} width="86" height="68" rx="1.5" fill="#fff" stroke="var(--line-2)" strokeWidth=".8" />
          <rect x={23 + i * 3} y={35 - i * 2.4} width={30 + (i % 2) * 12} height="2.2" fill="var(--fg)" opacity=".7" />
          <rect x={23 + i * 3} y={40 - i * 2.4} width="52" height="1.4" fill="var(--line-2)" />
        </g>
      ))}
      {/* Tapa de adelante */}
      <path d="M8 46h116v54a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4Z" fill="var(--etiqueta-2)" />
      <path d="M8 46h116" stroke="rgba(243,241,234,.18)" strokeWidth="1" />
      {/* Rótulo pegado en la tapa */}
      <rect x="32" y="58" width="68" height="34" rx="2" fill="var(--panel)" />
      <text x="66" y="70.5" textAnchor="middle" fontSize="8" fill="var(--fg)" style={{ fontFamily: "var(--f-display)", fontStyle: "italic", fontWeight: 900, letterSpacing: "-.01em" }}>INSPECCIÓN</text>
      <text x="66" y="79" textAnchor="middle" fontSize="5.4" fill="var(--muted)" style={{ fontFamily: "var(--f-mono)", letterSpacing: ".4px" }}>{referencia}</text>
      <text x="66" y="87" textAnchor="middle" fontSize="5" fill="var(--muted)" style={{ fontFamily: "var(--f-mono)", letterSpacing: ".4px" }}>{hojas}/{PASOS.length} PARTES</text>
      {completa && <rect x="32" y="89" width="68" height="3" fill={`url(#${pat})`} className={s.cuadrosCierre} />}
    </svg>
  );
}

export function CarpetaDocumento({ hora, docs, limites, onCerrar }: { hora: string; docs: DocOng[]; limites: Limites; onCerrar: () => void }) {
  const { socios, lotes, retiros, stock, usuario, toast } = useStore();

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onCerrar]);

  const mes = retiros.filter((r) => r.fecha.startsWith(HOY.slice(0, 7)));
  const mesValidos = mes.filter((r) => !r.anulado);
  const gMes = mesValidos.reduce((a, r) => a + r.gramos, 0);
  const vigentes = socios.filter((x) => dias(x.vence) >= 0);
  const vencen30 = socios.filter((x) => dias(x.vence) >= 0 && dias(x.vence) <= 30);
  const stockTot = Object.values(stock).reduce((a, b) => a + b, 0);
  const padron = [...socios].sort((a, b) => a.n - b.n);
  const codigo = huella(`${HOY}|${hora}|${socios.length}|${mes.length}|${stockTot}`).toUpperCase();
  const nombre = (n: number) => socios.find((x) => x.n === n)?.nombre ?? `#${n}`;
  const porGen = GENETICAS_DISPONIBLES.map((g) => {
    const rs = mesValidos.filter((r) => r.gen === g.id);
    return { g, n: rs.length, gramos: rs.reduce((a, r) => a + r.gramos, 0) };
  });

  const imprimir = () => {
    toast("Abriendo la impresión: elegí \"Guardar como PDF\" si lo querés en archivo");
    setTimeout(() => window.print(), 150);
  };

  return (
    <div className={s.printBack} role="dialog" aria-modal="true" aria-label="Carpeta de inspección">
      <div className={s.paperTools}>
        <div>
          <b>Carpeta de inspección lista</b>
          <div className="muted tiny">Vista previa del documento. Todo sale del sistema en este momento.</div>
        </div>
        <div className="row">
          <button type="button" className="btn green sm" onClick={imprimir}>Imprimir o guardar PDF</button>
          <button type="button" className="btn ghost sm" onClick={onCerrar}>Cerrar</button>
        </div>
      </div>

      <article className={s.paper}>
        <header className={s.paperHead}>
          <div style={{ flex: "1 1 340px", minWidth: 0 }}>
            <div className={s.paperBrand}>Holistic Club</div>
            <div style={{ marginTop: 6 }}>Asociación civil sin fines de lucro · Cultivo solidario para socios autorizados por REPROCANN (Ley 27.350)</div>
            <div className="muted" style={{ marginTop: 2 }}>Datos de ejemplo para la demostración. No es información real.</div>
            <div className={s.raceBar} aria-hidden />
          </div>
          <div className="row nowrap" style={{ alignItems: "flex-start", gap: 12, flex: "none" }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "var(--f-display)", fontWeight: 900, fontStyle: "italic", fontSize: 16, textTransform: "uppercase" }}>Carpeta de inspección</div>
              <div>Generada el {fechaCorta(HOY)} a las {hora}</div>
              <div>por {usuario}</div>
              <div className="mono" style={{ marginTop: 4 }}>Código {codigo}</div>
            </div>
            <QR value={`Carpeta de inspección Holistic Club · ${fechaCorta(HOY)} ${hora} · código ${codigo} · datos de ejemplo`} size={74} />
          </div>
        </header>

        <div className={s.paperKpis}>
          <div><b>{socios.length}</b><span>socios en el padrón</span></div>
          <div><b>{vigentes.length}</b><span>con REPROCANN vigente</span></div>
          <div><b>{fmt(stockTot)} g</b><span>stock disponible</span></div>
          <div><b>{fmt(gMes)} g</b><span>dispensados en noviembre</span></div>
        </div>

        <h2>1. Documentación de la ONG</h2>
        <div className="tablewrap">
          <table>
            <thead><tr><th>Documento</th><th>Detalle</th><th>Emitido</th><th>Vence</th><th>Estado</th></tr></thead>
            <tbody>
              {docs.map((d) => {
                const dd = d.vence ? dias(d.vence) : null;
                return (
                  <tr key={d.id}>
                    <td><b>{d.nombre}</b></td>
                    <td style={{ whiteSpace: "normal" }}>{d.detalle}</td>
                    <td>{fechaCorta(d.emitido)}</td>
                    <td>{d.vence ? fechaCorta(d.vence) : "Sin vencimiento"}</td>
                    <td className={dd === null || dd > 30 ? s.okMark : dd >= 0 ? s.warnMark : s.critMark}>{dd === null || dd > 30 ? "Vigente" : dd >= 0 ? `Vence en ${dd} días` : "Vencido"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <h2>2. Padrón de socios autorizados</h2>
        <p>{socios.length} socios. {vigentes.length} con autorización REPROCANN vigente, {vencen30.length} vencen en los próximos 30 días y ya recibieron el aviso de renovación. Cupo máximo legal configurado: {limites.cupoMaxMensual} g por mes.</p>
        <div className="tablewrap">
          <table>
            <thead><tr><th>N.º</th><th>Socio</th><th>DNI</th><th>Alta</th><th>REPROCANN vence</th><th>Cupo</th><th>Usado nov.</th><th>Documentación</th><th>Consentimiento</th></tr></thead>
            <tbody>
              {padron.map((x) => {
                const d = dias(x.vence);
                return (
                  <tr key={x.n}>
                    <td className="mono">{x.n}</td>
                    <td>{x.nombre}{x.cuidador ? ` · cuidador: ${x.cuidador}` : ""}</td>
                    <td className="mono">{x.dni}</td>
                    <td>{fechaCorta(x.alta)}</td>
                    <td className={d < 0 ? s.critMark : d <= 30 ? s.warnMark : undefined}>{fechaCorta(x.vence)}{d <= 30 && d >= 0 ? ` (${d} d)` : ""}</td>
                    <td>{x.cupo} g</td>
                    <td>{x.usado} g</td>
                    <td className={x.documentacionCompleta ? s.okMark : s.critMark}>{x.documentacionCompleta ? "Completa" : "Falta"}</td>
                    <td className={x.consentimientoDatos ? s.okMark : s.critMark}>{x.consentimientoDatos ? "Firmado" : "Falta"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <h2>3. Lotes y stock</h2>
        <div className="tablewrap">
          <table>
            <thead><tr><th>Lote</th><th>Genética</th><th>Estado</th><th>Cosecha</th><th>Envasado</th><th>Peso envasado</th><th>Stock</th><th>Análisis</th><th>Precinto</th></tr></thead>
            <tbody>
              {lotes.map((l) => (
                <tr key={l.id}>
                  <td className="mono">{l.id}</td>
                  <td>{GEN[l.gen].nombre}</td>
                  <td className={l.estado === "Cuarentena" ? s.critMark : l.estado === "Disponible" ? s.okMark : undefined}>{l.estado}</td>
                  <td>{fechaCorta(l.cosecha)}</td>
                  <td>{l.envasado ? fechaCorta(l.envasado) : "—"}</td>
                  <td>{l.pesoEnvasado ? `${fmt(l.pesoEnvasado)} g` : "—"}</td>
                  <td>{fmt(l.stock)} g</td>
                  <td>{l.analisis ? `THC ${fmt(l.analisis.thc, 1)}% · CBD ${fmt(l.analisis.cbd, 1)}%` : "Pendiente"}</td>
                  <td className="mono">{l.precinto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ marginTop: 8 }}>Stock disponible por genética: {GENETICAS_DISPONIBLES.map((g) => `${g.nombre} ${fmt(stock[g.id])} g`).join(" · ")}. Los lotes en cuarentena no se pueden dispensar.</p>

        <h2>4. Retiros de noviembre</h2>
        <p>{mes.length} retiros registrados ({mes.length - mesValidos.length} anulados con motivo, que se conservan). Total dispensado: {fmt(gMes)} g. Ningún retiro supera el cupo del socio.</p>
        <div className="tablewrap">
          <table>
            <thead><tr><th>Genética</th><th>Retiros</th><th>Gramos</th></tr></thead>
            <tbody>
              {porGen.map((p) => <tr key={p.g.id}><td>{p.g.nombre}</td><td>{p.n}</td><td>{fmt(p.gramos)} g</td></tr>)}
            </tbody>
          </table>
        </div>
        <div className="tablewrap" style={{ marginTop: 10 }}>
          <table>
            <thead><tr><th>Fecha</th><th>Hora</th><th>Socio</th><th>Genética</th><th>Gramos</th><th>Lote</th><th>Operador</th><th>Estado</th></tr></thead>
            <tbody>
              {mes.map((r) => (
                <tr key={r.id}>
                  <td>{fechaCorta(r.fecha)}</td>
                  <td className="mono">{r.hora}</td>
                  <td>{nombre(r.socio)} (#{r.socio})</td>
                  <td>{GEN[r.gen].nombre}</td>
                  <td>{r.gramos} g</td>
                  <td className="mono">{r.lote}</td>
                  <td>{r.operador}</td>
                  <td className={r.anulado ? s.critMark : undefined}>{r.anulado ? `Anulado: ${r.anulado}` : "Válido"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2>5. Límites legales configurados</h2>
        <p>El sistema no permite superar estos valores: cupo máximo de {limites.cupoMaxMensual} g por socio por mes, {limites.maxPorRetiro} g por retiro, {limites.plantasPorSala} plantas por sala y {fmt(limites.stockMaxSede)} g de stock en la sede. Cada acción queda en el registro inalterable con usuario, fecha y hora.</p>

        <div className={s.firmasZona}>
          <div className={s.firmas}>
            <div>Laura P. · Presidenta</div>
            <div>Carla D. · Tesorera</div>
          </div>
          {/* El sello de la asociación, apoyado al lado de las firmas */}
          <Sello forma="redondo" texto="Emitida" tono="ok" arriba="Carpeta" abajo={fechaCorta(HOY)} semilla={`carpeta-${codigo}`} ancho={100} etiqueta={`Sello de la asociación: carpeta emitida el ${fechaCorta(HOY)}, código ${codigo}`} />
        </div>
        <p className="muted" style={{ marginTop: 18, fontSize: 10.5 }}>Documento generado automáticamente por el sistema Holistic. Código de verificación {codigo}. Prototipo con datos de ejemplo.</p>
      </article>
    </div>
  );
}
