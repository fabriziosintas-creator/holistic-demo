"use client";

// Retiro express: el mostrador de la sede.
// Lector de carnet (línea láser que barre el visor) → pedido → mesada con la
// balanza (gramos que ruedan) y el cupo del socio como bidón que se vacía →
// chequeos en vivo → bandera roja que flamea si está bloqueado, o firma digital
// y confirmación con descuento FIFO del lote más viejo.

import { useEffect, useRef, useState } from "react";
import { Bandera } from "@/components/carrera";
import { CarnetDigital, tintaGen } from "@/components/club/piezas";
import { Icono } from "@/components/Icono";
import { Balanza, BidonCupo } from "@/components/marca2/Instrumentos";
import { IdeaTag, QR } from "@/components/ui";
import { GEN, GENETICAS_DISPONIBLES, type GeneticaId, type Socio } from "@/lib/data";
import { DEMO_ESCANEO } from "@/lib/data/operacion";
import { HOY, dias, fechaCorta, fechaDiaMes, horaAhora, mesNombre } from "@/lib/format";
import { useStore, type Chequeo } from "@/lib/store";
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

/** El motivo del bloqueo dicho como se lo diría el operador al socio. */
function enPalabras(c: Chequeo, x: { socio: Socio; quedan: number; gramos: number; gen: GeneticaId; stockGen: number }): string {
  const t = c.texto;
  if (t.startsWith("REPROCANN vencido")) return `Su REPROCANN venció el ${fechaCorta(x.socio.vence)}. Sin la autorización vigente no puede retirar.`;
  if (t.startsWith("Cuota")) return "Debe dos meses de cuota. Tiene que ponerse al día antes de retirar.";
  if (t.startsWith("Supera el cupo")) {
    return x.quedan === 0
      ? `Ya retiró los ${x.socio.cupo} g de su cupo de ${mesNombre(+HOY.slice(5, 7))}.`
      : `Pide ${x.gramos} g y le quedan ${x.quedan} g este mes.`;
  }
  if (t.startsWith("Stock insuficiente")) return `No alcanza el stock de ${GEN[x.gen].nombre}: quedan ${x.stockGen} g.`;
  if (t.startsWith("Indicá")) return "Falta indicar cuántos gramos retira.";
  return t;
}

/* ---------- Lector de carnet ---------- */
/** Visor de cámara: mientras lee, una línea láser roja barre el QR de arriba abajo. */
function Lector({ escaneando, entrante, socioN, porQr }: { escaneando: boolean; entrante?: number; socioN?: number; porQr: boolean }) {
  const leido = !escaneando && socioN != null;
  return (
    <div className={s.lector}>
      <div className={`${s.scanner} ${leido ? s.scanOk : ""}`}>
        <span className={s.scanMarco} aria-hidden="true" />
        {escaneando ? (
          <>
            {entrante != null && (
              <span className={s.scanQr}>
                <QR value={`HOLISTIC-CARNET-${entrante}`} size={92} />
              </span>
            )}
            <span className={s.laser} aria-hidden="true" />
          </>
        ) : leido ? (
          <span className={s.scanLeido}>
            <Icono nombre="check" size={22} />
            <span className={`numero ${s.scanNum}`}>#{socioN}</span>
          </span>
        ) : (
          <span className={s.scanIdle}>Apuntá la cámara al carnet del socio</span>
        )}
      </div>
      <span className={`rotulo ${s.lectorEstado}`} role="status" aria-live="polite">
        {escaneando ? "Leyendo carnet…" : leido ? (porQr ? `Carnet #${socioN} leído` : `Socio #${socioN} cargado a mano`) : "Lector listo"}
      </span>
    </div>
  );
}

/* ---------- Cupo como bidón ---------- */
// Geometría del cuerpo del bidón en el SVG de BidonCupo (viewBox 100 x 120): de y=28 a y=114.
const nivelY = (v: number) => Math.round(((114 - 86 * Math.max(0, Math.min(1, v)) + 2) / 120) * 10000) / 100;

/** El cupo del socio dentro del bidón. La raya punteada es lo que tiene hoy; el líquido baja
 *  a lo que le quedaría con este retiro y la franja rayada es lo que sale. */
function CupoBidon({ socio, quedan, gramos }: { socio?: Socio; quedan: number; gramos: number }) {
  if (!socio) {
    return (
      <span className={s.bidonMarco}>
        <BidonCupo valor={0} titulo="Cupo del socio: todavía no hay un socio en el mostrador" />
      </span>
    );
  }
  const excede = gramos > quedan;
  // Si no alcanza, el retiro no sale: el bidón queda como está.
  const despues = excede ? quedan : quedan - gramos;
  const sale = quedan - despues;
  const vAntes = quedan / (socio.cupo || 1);
  const vDespues = despues / (socio.cupo || 1);
  const color = quedan === 0 || excede ? "var(--crit)" : despues <= 5 ? "var(--warn)" : "var(--verde)";
  const titulo = excede
    ? `Cupo de ${socio.nombre}: le quedan ${quedan} g de ${socio.cupo}, no alcanza para ${gramos} g`
    : `Cupo de ${socio.nombre}: le quedan ${quedan} g de ${socio.cupo}; después de este retiro, ${despues} g`;
  return (
    <span className={s.bidonMarco}>
      <BidonCupo valor={vDespues} color={color} titulo={titulo} />
      {quedan > 0 && <span className={s.bidonAntes} style={{ top: `${nivelY(vAntes)}%` }} aria-hidden="true" />}
      {/* Siempre montada: así baja y sube con el líquido cuando cambian los gramos */}
      <span className={s.bidonSale} style={{ top: `${nivelY(vAntes)}%`, height: `${Math.round((nivelY(vDespues) - nivelY(vAntes)) * 100) / 100}%` }} aria-hidden="true">
        {sale > 0 && <b>−{sale} g</b>}
      </span>
    </span>
  );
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
  const [leidoQr, setLeidoQr] = useState<number | null>(null);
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
      setLeidoQr(n);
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

  const proximoDemo = DEMO_ESCANEO[idxDemo % DEMO_ESCANEO.length];
  const destacados = socios.filter((x) => x.destacado);
  const resto = socios.filter((x) => !x.destacado);
  const quedan = socio ? Math.max(0, socio.cupo - socio.usado - enCola) : 0;
  const excede = socio != null && sel.gramos > quedan;
  const reprocannDias = socio ? dias(socio.vence) : 0;
  const comp = comprobante ? socios.find((x) => x.n === comprobante.socio) : undefined;

  return (
    <div className={s.retiro}>
      {/* ---------- El mostrador: lector, pedido, balanza y bidón, chequeos, firma ---------- */}
      <section className={`etq ${s.mostrador}`} aria-label="Mostrador de retiro">
        <header className={s.mostradorHead}>
          <div>
            <span className="rotulo">Mostrador · tablet de la sede</span>
            <h2>Retiro express</h2>
          </div>
          <div className={s.mostradorTags}>
            <IdeaTag>Retiro express con QR</IdeaTag>
            <IdeaTag>Cupo que se ve en vivo</IdeaTag>
          </div>
        </header>

        {/* 1 · Carnet */}
        <div className={s.paso}><b>1</b>Carnet</div>
        <div className={s.lectorFila}>
          <Lector escaneando={escaneando} entrante={proximoDemo} socioN={socio?.n} porQr={socio != null && leidoQr === socio.n} />
          <div className={s.lectorAcciones}>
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

        {/* 2 · Pedido */}
        <div className={s.paso}><b>2</b>Pedido</div>
        <label>Genética (stock disponible)</label>
        <div className="chips" style={{ marginBottom: 12 }}>
          {GENETICAS_DISPONIBLES.map((g) => (
            <button key={g.id} type="button" className={`chip ${sel.gen === g.id ? "on" : ""}`} aria-pressed={sel.gen === g.id} onClick={() => setSel({ ...sel, gen: g.id })} disabled={stock[g.id] <= 0} style={sel.gen === g.id ? { borderColor: g.color, color: tintaGen(g.color), background: "transparent", boxShadow: `inset 0 0 0 1px ${g.color}` } : undefined}>
              <span className="swatch" style={{ background: g.color }} />{g.nombre} <span className="muted mono">{stock[g.id]} g</span>
            </button>
          ))}
        </div>

        <label>Gramos</label>
        <div className="row" style={{ marginBottom: 4 }}>
          <div className="chips">
            {GRAMOS.map((g) => (
              <button key={g} type="button" className={`chip ${sel.gramos === g ? "on" : ""}`} aria-pressed={sel.gramos === g} onClick={() => setSel({ ...sel, gramos: g })}>{g} g</button>
            ))}
          </div>
          <input type="number" min={1} max={40} value={sel.gramos} onChange={(e) => setSel({ ...sel, gramos: Math.max(0, Math.round(+e.target.value)) })} style={{ width: 84 }} aria-label="Gramos" />
        </div>

        {/* La mesada: lo que sale (balanza) y lo que queda (bidón del cupo) */}
        <div className={s.mesada}>
          <div className={s.mesadaInstr}>
            <Balanza gramos={sel.gramos} estado={sel.gramos > 0 ? "Estable" : undefined} className={s.balanza} />
          </div>
          <div className={s.mesadaInstr}>
            <CupoBidon key={socio?.n ?? "nadie"} socio={socio} quedan={quedan} gramos={sel.gramos} />
          </div>
          <div className={s.mesadaPie}>
            <span className="rotulo">Sale</span>
            <span className={s.pieGen}><span className="swatch" style={{ background: GEN[sel.gen].color }} />{GEN[sel.gen].nombre}</span>
            <span className={s.pieLote}>lote {fifo[0]?.id ?? "—"}</span>
          </div>
          <div className={s.mesadaPie}>
            <span className="rotulo">Queda</span>
            {socio ? (
              <>
                <span className={s.pieCupo}>
                  <span className="numero">{excede ? quedan : quedan - sel.gramos} g</span> <span className="mono">de {socio.cupo}</span>
                </span>
                <span className={`${s.pieSub} ${excede ? "crit-text" : ""}`}>
                  {quedan === 0 ? "Usó todo el cupo del mes" : excede ? `No alcanza para ${sel.gramos} g` : "después de este retiro"}
                </span>
              </>
            ) : (
              <span className={s.pieSub}>Escaneá un carnet</span>
            )}
          </div>
        </div>

        {socio ? (
          <>
            {/* 3 · Chequeos */}
            <div className={s.paso}><b>3</b>Chequeos en vivo</div>
            <ol className={s.checks} key={`${socio.n}-${sel.gen}-${sel.gramos}`}>
              {checks.map((c, i) => (
                <li key={c.texto} className={`${s.check} ${c.ok ? s.ok : s.fail}`} style={{ animationDelay: `${i * 70}ms` }}>
                  <span className={s.checkN}>{String(i + 1).padStart(2, "0")}</span>
                  <span className={s.checkTxt}>{c.texto}</span>
                  <span className={s.checkIco}>{c.ok ? "OK" : "NO"}</span>
                </li>
              ))}
            </ol>
            {enCola > 0 && <p className="tiny warn-text" style={{ marginTop: 6 }}>Cuenta también {enCola} g que este socio tiene en la cola sin sincronizar.</p>}

            {fallas.length > 0 ? (
              // Retiro bloqueado: la bandera roja flamea, como el comisario de pista que para la carrera.
              <div className={s.bloqueo} role="alert">
                <span className={s.bloqueoBandera}><Bandera tipo="roja" size={52} /></span>
                <div className={s.bloqueoTexto}>
                  <b className={s.bloqueoTitulo}>Retiro bloqueado.</b>
                  <ul>
                    {fallas.map((f) => (
                      <li key={f.texto}>{enPalabras(f, { socio, quedan, gramos: sel.gramos, gen: sel.gen, stockGen: stock[sel.gen] })}</li>
                    ))}
                  </ul>
                  {fallas.some((f) => f.texto.startsWith("Supera el cupo")) && quedan === 0 && (
                    <p className={s.bloqueoPaso}>Su cupo se renueva el 1/12. El sistema le avisa por WhatsApp ese día.</p>
                  )}
                  {fallas.some((f) => f.texto.startsWith("Cuota")) && (
                    <p className={s.bloqueoPaso}>Puede pagar ahora con el link de MercadoPago y retirar en el momento.</p>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* 4 · Firma */}
                <div className={s.firmaHead}>
                  <div className={s.paso} style={{ margin: 0 }}><b>4</b>Firma digital del socio</div>
                  <div className="row" style={{ gap: 6 }}>
                    <IdeaTag>Firma digital del retiro</IdeaTag>
                    <button type="button" className="btn ghost sm" onClick={limpiarFirma}>Borrar</button>
                  </div>
                </div>
                <p className={s.fifo}>
                  Sale de{" "}
                  {fifo.length
                    ? fifo.slice(0, 2).map((l, i) => (
                        <span key={l.id}>
                          {i > 0 && " y luego "}
                          <b className="mono">{l.id}</b> (envasado {l.envasado ? fechaDiaMes(l.envasado) : "—"})
                        </span>
                      ))
                    : "—"}
                  : siempre el lote más viejo primero.
                </p>
                <FirmaCanvas firmado={firmado} onChange={setFirmado} limpiarKey={firmaKey} />
                <button type="button" className={`btn green ${s.confirmar}`} disabled={!todoOk || !firmado} onClick={confirmar}>
                  {!firmado ? "Falta la firma del socio" : offline ? `Guardar en la tablet: ${sel.gramos} g de ${GEN[sel.gen].nombre}` : `Confirmar retiro: ${sel.gramos} g de ${GEN[sel.gen].nombre}`}
                </button>
              </>
            )}
          </>
        ) : (
          <div className={`empty ${s.mostradorVacio}`}>Escaneá el carnet o elegí un socio para ver los chequeos.</div>
        )}
      </section>

      {/* ---------- Al costado: la licencia del socio y el comprobante ---------- */}
      <div className={s.retiroLado}>
        <section className={`card etq ${s.ficha}`} aria-label="Socio en el mostrador">
          <div className="card-head">
            <h2>{socio ? socio.nombre : "Socio"}</h2>
            {socio && <span className="rotulo">Último retiro {fechaCorta(socio.ultimoRetiro)}</span>}
          </div>
          {socio ? (
            <div className="stack">
              <CarnetDigital socio={socio} compact qrSize={84} />
              <div className="row small" style={{ gap: 6 }}>
                <span className="pill">#{socio.n}</span>
                <span className="pill info">Nivel {socio.nivel}</span>
                <span className={`pill ${socio.cuota === "Al día" ? "ok" : socio.cuota === "Debe 1 mes" ? "warn" : "crit"}`}>Cuota: {socio.cuota.toLowerCase()}</span>
                <span className={`pill ${reprocannDias < 0 ? "crit" : reprocannDias <= 30 ? "warn" : "ok"}`}>REPROCANN hasta {fechaCorta(socio.vence)}</span>
                {socio.cuidador && <span className="pill violeta">Cuidador: {socio.cuidador}</span>}
              </div>
              <div className={s.fichaCupo}>
                <span>Usó <b>{socio.usado + enCola}</b> de {socio.cupo} g</span>
                <span>se renueva el 1/12</span>
              </div>
              <p className="tiny muted" style={{ margin: 0 }}>
                Es el mismo número que ve el socio en su app. Favoritas: {socio.fav.map((g) => GEN[g].nombre).join(" y ")}.
              </p>
            </div>
          ) : (
            <div className={s.fichaVacia}>
              <span className="rotulo">Licencia de socio</span>
              <span className="small">Todavía no hay un socio en el mostrador.</span>
            </div>
          )}
        </section>

        {comprobante && comp ? (
          <div className={`${s.recibo} ${comprobante.pendiente ? s.pend : ""}`} key={`${comprobante.socio}-${comprobante.hora}-${comprobante.gramos}`}>
            <div className={s.reciboHead}>
              <span className="rotulo">{comprobante.pendiente ? "Guardado en la tablet" : "Comprobante de retiro"}</span>
              {comprobante.pendiente ? (
                <span className={`pill warn ${s.reciboEstado}`}><Bandera tipo="amarilla" size={13} />Pendiente de sincronizar</span>
              ) : (
                <span className="pill ok">Enviado por WhatsApp</span>
              )}
            </div>
            <div className={s.reciboGramos}>
              <span className="numero">{comprobante.gramos} g</span>
              <span><span className="swatch" style={{ background: GEN[comprobante.gen].color }} />{GEN[comprobante.gen].nombre}</span>
            </div>
            <div className={s.reciboFila}><span>Socio</span><span>{comp.nombre} (#{comp.n})</span></div>
            <div className={s.reciboFila}><span>Lote</span><span className="mono">{comprobante.lotes.join(" + ") || "—"}</span></div>
            <div className={s.reciboFila}><span>Hora</span><span className="mono">{comprobante.hora}</span></div>
            <div className={s.reciboFila}><span>Firma</span><span className={s.firmado}><Icono nombre="check" size={14} />Firmado en la tablet</span></div>
            <p className="tiny muted" style={{ margin: "10px 0 0" }}>
              {comprobante.pendiente ? "Cuando vuelva internet se descuenta el stock y se envía el comprobante." : `Le llegó a ${comp.telefono} con el detalle y el QR del lote.`}
            </p>
          </div>
        ) : (
          <div className="card flat">
            <h2>Cómo funciona</h2>
            <ol className={s.pasos}>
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
