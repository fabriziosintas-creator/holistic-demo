"use client";

// Retiro express con QR: escaneo del carnet (simulado), chequeos en vivo,
// firma digital y confirmación con descuento FIFO del lote más viejo.

import { useEffect, useRef, useState } from "react";
import { GEN, GENETICAS_DISPONIBLES, type GeneticaId } from "@/lib/data";
import { DEMO_ESCANEO } from "@/lib/data/operacion";
import { dias, fechaCorta, fechaDiaMes, horaAhora } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Bar, IdeaTag, QR } from "@/components/ui";
import { tintaGen } from "@/components/club/piezas";
import { FirmaCanvas } from "./FirmaCanvas";
import s from "./operacion.module.css";

export interface Seleccion {
  socio: number | null;
  gen: GeneticaId;
  gramos: number;
}

export interface ItemCola {
  id: string;
  hora: string;
  socio: number;
  gen: GeneticaId;
  gramos: number;
}

interface Comprobante {
  socio: number;
  gen: GeneticaId;
  gramos: number;
  hora: string;
  lotes: string[];
  pendiente: boolean;
}

const GRAMOS = [5, 10, 15, 20];

/** Genética sugerida: la favorita del socio que tenga stock. */
export function genSugerida(fav: GeneticaId[], stock: Record<GeneticaId, number>): GeneticaId {
  return fav.find((g) => stock[g] > 0) ?? GENETICAS_DISPONIBLES.find((g) => stock[g.id] > 0)?.id ?? "northern";
}

export function RetiroExpress({ sel, setSel, offline, cola, onEncolar }: {
  sel: Seleccion;
  setSel: (s: Seleccion) => void;
  offline: boolean;
  cola: ItemCola[];
  onEncolar: (it: ItemCola) => void;
}) {
  const { socios, stock, lotes, validarRetiro, registrarRetiro, toast, addAudit } = useStore();
  const [escaneando, setEscaneando] = useState(false);
  const [idxDemo, setIdxDemo] = useState(0);
  const [firmado, setFirmado] = useState(false);
  const [firmaKey, setFirmaKey] = useState(0);
  const [comprobante, setComprobante] = useState<Comprobante | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const socio = sel.socio != null ? socios.find((x) => x.n === sel.socio) : undefined;
  const enCola = socio ? cola.filter((c) => c.socio === socio.n).reduce((a, c) => a + c.gramos, 0) : 0;
  const checks = socio ? validarRetiro(socio.n, sel.gen, sel.gramos + enCola) : [];
  const fallas = checks.filter((c) => !c.ok);
  const todoOk = socio != null && fallas.length === 0;

  // Lotes de los que va a salir (FIFO: el envasado hace más tiempo primero)
  const fifo = lotes
    .filter((l) => l.gen === sel.gen && l.estado === "Disponible" && l.stock > 0)
    .sort((a, b) => (a.envasado ?? "").localeCompare(b.envasado ?? ""));

  const limpiarFirma = () => {
    setFirmado(false);
    setFirmaKey((k) => k + 1);
  };

  const elegirSocio = (n: number | null) => {
    const so = n != null ? socios.find((x) => x.n === n) : undefined;
    setSel({ socio: n, gen: so ? genSugerida(so.fav, stock) : sel.gen, gramos: sel.gramos || 5 });
    setComprobante(null);
    limpiarFirma();
  };

  const escanear = () => {
    if (escaneando) return;
    setEscaneando(true);
    setComprobante(null);
    timer.current = setTimeout(() => {
      const n = DEMO_ESCANEO[idxDemo % DEMO_ESCANEO.length];
      setIdxDemo((i) => i + 1);
      setEscaneando(false);
      elegirSocio(n);
    }, 1300);
  };

  const confirmar = () => {
    if (!socio || !todoOk || !firmado) return;
    const hora = horaAhora();
    if (offline) {
      onEncolar({ id: `Q${hora}-${socio.n}-${cola.length}`, hora, socio: socio.n, gen: sel.gen, gramos: sel.gramos });
      setComprobante({ socio: socio.n, gen: sel.gen, gramos: sel.gramos, hora, lotes: fifo.slice(0, 1).map((l) => l.id), pendiente: true });
      toast("Sin internet: el retiro quedó guardado en la tablet");
    } else {
      const r = registrarRetiro(socio.n, sel.gen, sel.gramos);
      if (!r.ok) {
        toast(r.error ?? "No se pudo registrar el retiro");
        return;
      }
      addAudit("Firma digital", `${socio.nombre} (#${socio.n}) firmó el retiro de ${sel.gramos} g. Comprobante enviado por WhatsApp`);
      setComprobante({ socio: socio.n, gen: sel.gen, gramos: sel.gramos, hora, lotes: r.lotes ?? [], pendiente: false });
    }
    limpiarFirma();
  };

  const proximoDemo = socios.find((x) => x.n === DEMO_ESCANEO[idxDemo % DEMO_ESCANEO.length]);
  const destacados = socios.filter((x) => x.destacado);
  const resto = socios.filter((x) => !x.destacado);
  const quedan = socio ? Math.max(0, socio.cupo - socio.usado - enCola) : 0;
  const reprocannDias = socio ? dias(socio.vence) : 0;
  const comp = comprobante ? socios.find((x) => x.n === comprobante.socio) : undefined;

  return (
    <div className="grid g2">
      {/* ---------- Columna izquierda: escaneo, pedido, chequeos y firma ---------- */}
      <div className="card hl">
        <div className="card-head">
          <h2>Retiro express</h2>
          <IdeaTag>Retiro express con QR</IdeaTag>
        </div>

        <div className={s.scanWrap}>
          <div className={s.scanner} aria-live="polite">
            {escaneando ? (
              <>
                {proximoDemo && <QR value={`HOLISTIC-CARNET-${proximoDemo.n}`} size={86} />}
                <span className={s.scanLine} />
              </>
            ) : socio ? (
              <QR value={`HOLISTIC-CARNET-${socio.n}`} size={86} />
            ) : (
              <span className={s.scanIdle}>Apuntá la cámara al carnet del socio</span>
            )}
          </div>
          <div className="stack" style={{ flex: "1 1 200px", minWidth: 0 }}>
            <button type="button" className="btn green" onClick={escanear} disabled={escaneando}>
              {escaneando ? "Leyendo carnet…" : "Escanear carnet"}
            </button>
            <div>
              <label htmlFor="sel-socio">O elegí el socio</label>
              <select id="sel-socio" value={sel.socio ?? ""} onChange={(e) => elegirSocio(e.target.value ? +e.target.value : null)}>
                <option value="">Elegí un socio…</option>
                <optgroup label="Socios con historia">
                  {destacados.map((x) => <option key={x.n} value={x.n}>#{x.n} · {x.nombre}</option>)}
                </optgroup>
                <optgroup label="Resto del padrón">
                  {resto.map((x) => <option key={x.n} value={x.n}>#{x.n} · {x.nombre}</option>)}
                </optgroup>
              </select>
            </div>
          </div>
        </div>

        <div className="divider" />

        <label>Genética (stock disponible)</label>
        <div className="chips" style={{ marginBottom: 12 }}>
          {GENETICAS_DISPONIBLES.map((g) => (
            <button key={g.id} type="button" className={`chip ${sel.gen === g.id ? "on" : ""}`} onClick={() => setSel({ ...sel, gen: g.id })} disabled={stock[g.id] <= 0} style={sel.gen === g.id ? { borderColor: g.color, color: tintaGen(g.color), background: "transparent" } : undefined}>
              <span className="swatch" style={{ background: g.color }} />{g.nombre} <span className="muted mono">{stock[g.id]} g</span>
            </button>
          ))}
        </div>

        <label>Gramos</label>
        <div className="row" style={{ marginBottom: 14 }}>
          <div className="chips">
            {GRAMOS.map((g) => (
              <button key={g} type="button" className={`chip ${sel.gramos === g ? "on" : ""}`} onClick={() => setSel({ ...sel, gramos: g })}>{g} g</button>
            ))}
          </div>
          <input type="number" min={1} max={40} value={sel.gramos} onChange={(e) => setSel({ ...sel, gramos: Math.max(0, Math.round(+e.target.value)) })} style={{ width: 84 }} aria-label="Gramos" />
        </div>

        {socio ? (
          <>
            <label>Chequeos en vivo</label>
            <div className={s.checks} key={`${socio.n}-${sel.gen}-${sel.gramos}`}>
              {checks.map((c, i) => (
                <div key={c.texto} className={`${s.check} ${c.ok ? s.ok : s.fail}`} style={{ animationDelay: `${i * 70}ms` }}>
                  <span className={s.checkIco}>{c.ok ? "✓" : "✕"}</span>
                  <span className="small">{c.texto}</span>
                </div>
              ))}
            </div>
            {enCola > 0 && <p className="tiny warn-text" style={{ marginTop: 6 }}>Cuenta también {enCola} g que este socio tiene en la cola sin sincronizar.</p>}

            {fallas.length > 0 ? (
              <div className={`${s.bloqueo} mt`}>
                <b>Retiro bloqueado.</b>{" "}
                <span className="small">{fallas.map((f) => f.texto).join(". ")}.</span>
                {fallas.some((f) => f.texto.startsWith("Supera el cupo")) && quedan === 0 && (
                  <p className="tiny muted" style={{ margin: "6px 0 0" }}>Su cupo se renueva el 1/12. El sistema le avisa por WhatsApp ese día.</p>
                )}
                {fallas.some((f) => f.texto.startsWith("Cuota")) && (
                  <p className="tiny muted" style={{ margin: "6px 0 0" }}>Puede pagar ahora con el link de MercadoPago y retirar en el momento.</p>
                )}
              </div>
            ) : (
              <>
                <p className="tiny muted" style={{ margin: "10px 0 6px" }}>
                  Sale de {fifo.length ? fifo.slice(0, 2).map((l) => `${l.id} (envasado ${l.envasado ? fechaDiaMes(l.envasado) : "—"})`).join(" y luego ") : "—"}: siempre el lote más viejo primero.
                </p>
                <div className="row between" style={{ marginTop: 6 }}>
                  <label style={{ margin: 0 }}>Firma digital del socio</label>
                  <div className="row" style={{ gap: 6 }}>
                    <IdeaTag>Firma digital del retiro</IdeaTag>
                    <button type="button" className="btn ghost sm" onClick={limpiarFirma}>Borrar</button>
                  </div>
                </div>
                <div style={{ marginTop: 6 }}>
                  <FirmaCanvas firmado={firmado} onChange={setFirmado} limpiarKey={firmaKey} />
                </div>
                <button type="button" className="btn green mt" style={{ width: "100%" }} disabled={!todoOk || !firmado} onClick={confirmar}>
                  {!firmado ? "Falta la firma del socio" : offline ? `Guardar en la tablet: ${sel.gramos} g de ${GEN[sel.gen].nombre}` : `Confirmar retiro: ${sel.gramos} g de ${GEN[sel.gen].nombre}`}
                </button>
              </>
            )}
          </>
        ) : (
          <div className="empty">Escaneá el carnet o elegí un socio para ver los chequeos.</div>
        )}
      </div>

      {/* ---------- Columna derecha: ficha del socio, cupo en vivo y comprobante ---------- */}
      <div className="stack">
        <div className="card">
          <div className="card-head">
            <h2>{socio ? socio.nombre : "Socio"}</h2>
            <IdeaTag>Cupo que se ve en vivo</IdeaTag>
          </div>
          {socio ? (
            <div className="stack">
              <div className="row small" style={{ gap: 6 }}>
                <span className="pill">#{socio.n}</span>
                <span className="pill info">Nivel {socio.nivel}</span>
                <span className={`pill ${socio.cuota === "Al día" ? "ok" : socio.cuota === "Debe 1 mes" ? "warn" : "crit"}`}>Cuota: {socio.cuota.toLowerCase()}</span>
                <span className={`pill ${reprocannDias < 0 ? "crit" : reprocannDias <= 30 ? "warn" : "ok"}`}>REPROCANN hasta {fechaCorta(socio.vence)}</span>
                {socio.cuidador && <span className="pill violeta">Cuidador: {socio.cuidador}</span>}
              </div>
              <div className={s.cupo}>
                <div>
                  <div className={s.cupoNum} style={{ color: quedan === 0 ? "var(--crit)" : quedan <= 5 ? "var(--warn)" : "var(--verde)" }}>{quedan} g</div>
                  <div className="tiny muted">le quedan este mes</div>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row between small" style={{ marginBottom: 4 }}>
                    <span>Usó {socio.usado + enCola} de {socio.cupo} g</span>
                    <span className="muted">se renueva el 1/12</span>
                  </div>
                  <Bar value={socio.usado + enCola} max={socio.cupo} color={quedan === 0 ? "var(--crit)" : quedan <= 5 ? "var(--warn)" : "var(--verde)"} />
                </div>
              </div>
              <p className="tiny muted" style={{ margin: 0 }}>
                Es el mismo número que ve el socio en su app. Favoritas: {socio.fav.map((g) => GEN[g].nombre).join(" y ")}. Último retiro: {fechaCorta(socio.ultimoRetiro)}.
              </p>
            </div>
          ) : (
            <div className="empty small">Todavía no hay un socio en el mostrador.</div>
          )}
        </div>

        {comprobante && comp ? (
          <div className={`${s.recibo} ${comprobante.pendiente ? s.pend : ""}`}>
            <div className="row between" style={{ marginBottom: 8 }}>
              <b>{comprobante.pendiente ? "Guardado en la tablet" : "Comprobante de retiro"}</b>
              <span className={`pill ${comprobante.pendiente ? "warn" : "ok"}`}>{comprobante.pendiente ? "Pendiente de sincronizar" : "Enviado por WhatsApp"}</span>
            </div>
            <div className={s.reciboFila}><span>Socio</span><span>{comp.nombre} (#{comp.n})</span></div>
            <div className={s.reciboFila}><span>Genética</span><span><span className="swatch" style={{ background: GEN[comprobante.gen].color }} />{GEN[comprobante.gen].nombre}</span></div>
            <div className={s.reciboFila}><span>Gramos</span><span>{comprobante.gramos} g</span></div>
            <div className={s.reciboFila}><span>Lote</span><span className="mono">{comprobante.lotes.join(" + ") || "—"}</span></div>
            <div className={s.reciboFila}><span>Hora</span><span className="mono">{comprobante.hora}</span></div>
            <div className={s.reciboFila}><span>Firma</span><span className="ok-text">✓ Firmado en la tablet</span></div>
            <p className="tiny muted" style={{ margin: "8px 0 0" }}>
              {comprobante.pendiente ? "Cuando vuelva internet se descuenta el stock y se envía el comprobante." : `Le llegó a ${comp.telefono} con el detalle y el QR del lote.`}
            </p>
          </div>
        ) : (
          <div className="card flat">
            <h2>Cómo funciona</h2>
            <ol className="small muted" style={{ margin: 0, paddingLeft: 18 }}>
              <li>El socio reserva desde la app y llega con su carnet en el celular.</li>
              <li>Escaneás el QR: identidad, REPROCANN, cuota, cupo y stock en dos segundos.</li>
              <li>Firma en la tablet, se descuenta del lote más viejo y le llega el comprobante.</li>
            </ol>
            <p className="tiny muted" style={{ margin: "10px 0 0" }}>Para la demo: el primer escaneo trae a Diego A. (#1062), que ya usó todo su cupo.</p>
          </div>
        )}
      </div>
    </div>
  );
}
