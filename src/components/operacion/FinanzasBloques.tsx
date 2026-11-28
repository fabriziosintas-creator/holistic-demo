"use client";

// Bloques de Finanzas: costo real por gramo, cuotas con débito automático,
// gastos con una foto, conciliación, presupuesto por sala, simulador de cuota,
// tablero de la comisión, balance para el contador, fondo de reserva y aportes.

import { useEffect, useRef, useState } from "react";
import { CUOTA_MENSUAL, FINANZAS_MESES, GEN, totalGastos, type Socio } from "@/lib/data";
import {
  COLOR_CATEGORIA, FONDO_RESERVA, GASTOS_RECIENTES, MES_ACTUAL, MES_ANTERIOR, MOVIMIENTOS, PRESUPUESTO_SALAS,
  PROYECTOS_APORTE, SOCIOS_QUE_PAGAN, TICKETS_DEMO, costoPorGramo, type Gasto,
} from "@/lib/data/operacion";
import { HOY, fechaDiaMes, fmt, horaAhora, money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Bar, IdeaTag } from "@/components/ui";
import s from "./operacion.module.css";

export const CATEGORIAS_LOCALES = [...Object.keys(COLOR_CATEGORIA), "Gastos bancarios"];
export const colorCategoria = (c: string) => COLOR_CATEGORIA[c] ?? "#5e6661";

const deudaDe = (x: Socio) => (x.cuota === "Debe 2 meses" ? 2 : x.cuota === "Debe 1 mes" ? 1 : 0) * CUOTA_MENSUAL;
export const deudaTotal = (socios: Socio[]) => socios.reduce((a, x) => a + deudaDe(x), 0);

function Delta({ actual, anterior, invertir }: { actual: number; anterior: number; invertir?: boolean }) {
  const d = anterior ? ((actual - anterior) / anterior) * 100 : 0;
  const bueno = invertir ? d <= 0 : d >= 0;
  return <span className={s.delta} style={{ color: Math.abs(d) < 0.05 ? "var(--muted)" : bueno ? "var(--ok)" : "var(--crit)" }}>{d >= 0 ? "▲" : "▼"} {fmt(Math.abs(d), 1)}%</span>;
}

/* ---------- Costo real por gramo ---------- */
const PARTES = [
  { k: "energia", label: "Energía", color: COLOR_CATEGORIA["Energía eléctrica"] },
  { k: "insumos", label: "Sustratos y fertilizantes", color: COLOR_CATEGORIA["Sustratos y fertilizantes Holistic"] },
  { k: "sueldos", label: "Sueldos", color: COLOR_CATEGORIA["Sueldos y honorarios"] },
  { k: "alquiler", label: "Alquiler", color: COLOR_CATEGORIA.Alquiler },
  { k: "otros", label: "Laboratorio y mantenimiento", color: COLOR_CATEGORIA.Mantenimiento },
] as const;

export function CostoPorGramo() {
  const [mesIdx, setMesIdx] = useState(FINANZAS_MESES.length - 1);
  const mes = FINANZAS_MESES[mesIdx];
  const c = costoPorGramo(mes);
  const max = Math.max(...c.filas.map((f) => f.porGramo));
  const orden = [...c.filas].sort((a, b) => b.porGramo - a.porGramo);

  return (
    <div className="card hl">
      <div className="card-head">
        <h2>Costo real por gramo</h2>
        <IdeaTag>Costo real por gramo</IdeaTag>
      </div>
      <div className="row between" style={{ alignItems: "flex-end", marginBottom: 12 }}>
        <div>
          <div className="tiny muted">Promedio de {mes.mes.toLowerCase()}</div>
          <div className={s.bigNum}>{money(c.promedio)} <span className="small muted" style={{ fontFamily: "var(--f-body)", fontWeight: 400 }}>por gramo · {money(c.total)} de gastos y {fmt(mes.gramos)} g</span></div>
        </div>
        <div className="chips">
          {FINANZAS_MESES.map((m, i) => (
            <button key={m.mes} type="button" className={`chip ${i === mesIdx ? "on" : ""}`} onClick={() => setMesIdx(i)}>{m.mes.slice(0, 3)}</button>
          ))}
        </div>
      </div>

      <div className="grid g2">
        <div className="stack" style={{ minWidth: 0 }}>
          {orden.map((f) => (
            <div key={f.gen}>
              <div className="row between nowrap small" style={{ marginBottom: 4, alignItems: "flex-start" }}>
                <span style={{ minWidth: 0 }}><span className="swatch" style={{ background: GEN[f.gen].color }} />{GEN[f.gen].nombre} <span className="muted tiny">· {f.plantas} plantas · {GEN[f.gen].semanasFlora} sem. de flora</span></span>
                <b className="mono">{money(f.porGramo)}</b>
              </div>
              <div className={s.stack3} style={{ width: `${(f.porGramo / max) * 100}%`, gap: 2, background: "transparent" }}>
                {PARTES.map((p) => (
                  <i key={p.k} title={`${p.label}: ${money(f[p.k] / f.gramos)} por gramo`} style={{ flex: `${f[p.k]} 0 0`, background: p.color }} />
                ))}
              </div>
            </div>
          ))}
          <div className="legend" style={{ marginTop: 4 }}>
            {PARTES.map((p) => <span key={p.k}><i style={{ background: p.color }} />{p.label}</span>)}
          </div>
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="tablewrap">
            <table>
              <thead><tr><th>Genética</th><th>Gramos</th><th>Costo</th><th>Por gramo</th></tr></thead>
              <tbody>
                {orden.map((f) => (
                  <tr key={f.gen}>
                    <td><span className="swatch" style={{ background: GEN[f.gen].color }} />{GEN[f.gen].nombre}</td>
                    <td className="mono">{fmt(f.gramos)} g</td>
                    <td className="mono">{money(f.total)}</td>
                    <td className="mono"><b>{money(f.porGramo)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="note" style={{ marginTop: 12 }}>
            <b style={{ color: "var(--fg)" }}>Cómo se reparte.</b> Luz, sueldos y alquiler, según plantas × semanas de floración de cada genética (es lo que ocupa sala, luz y horas de trabajo). Sustratos y fertilizantes, según plantas × semanas de ciclo completo. Laboratorio y mantenimiento, en partes iguales. Los gramos del mes se reparten según plantas × rendimiento promedio. Por eso Amnesia, con 11 semanas de flora y menos rinde por planta, sale más cara.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Cuotas con débito automático ---------- */
const MOTIVOS_FALLO = ["Tarjeta rechazada por fondos", "Tarjeta vencida", "Sin tarjeta adherida, se envió el link", "Débito rechazado por el banco"];

export function CuotasDebito() {
  const { socios, pagarCuota } = useStore();
  const [cobrando, setCobrando] = useState<number | null>(null);
  const [cobrados, setCobrados] = useState<{ n: number; nombre: string; monto: number; hora: string }[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const deudores = socios.filter((x) => x.cuota !== "Al día");
  const adheridos = 71;

  const reintentar = (x: Socio) => {
    if (cobrando) return;
    setCobrando(x.n);
    timer.current = setTimeout(() => {
      pagarCuota(x.n);
      setCobrados((c) => [{ n: x.n, nombre: x.nombre, monto: deudaDe(x), hora: horaAhora() }, ...c]);
      setCobrando(null);
    }, 900);
  };

  return (
    <div className="card">
      <div className="card-head">
        <h2>Cuotas con débito automático</h2>
        <IdeaTag>Cuotas con débito automático</IdeaTag>
      </div>
      <div className="grid g3" style={{ gap: 8, marginBottom: 12 }}>
        <div className="card flat" style={{ padding: 10 }}><div className="tiny muted">Adheridos al débito</div><b className="mono">{adheridos} de {socios.length}</b></div>
        <div className="card flat" style={{ padding: 10 }}><div className="tiny muted">Pendientes</div><b className="mono" style={{ color: deudores.length ? "var(--warn)" : "var(--ok)" }}>{deudores.length} · {money(deudaTotal(socios))}</b></div>
        <div className="card flat" style={{ padding: 10 }}><div className="tiny muted">Próximo reintento</div><b className="mono">1/12</b></div>
      </div>
      {deudores.length === 0 ? (
        <div className="empty small">Todos los socios están al día.</div>
      ) : (
        <div className="stack tight">
          {deudores.map((x, i) => (
            <div key={x.n} className="row between nowrap small" style={{ padding: "6px 0", borderBottom: "1px solid var(--line)" }}>
              <div style={{ minWidth: 0 }}>
                <b>{x.nombre}</b> <span className="muted">#{x.n}</span>
                <div className="tiny muted">{MOTIVOS_FALLO[(x.n + i) % MOTIVOS_FALLO.length]} · {money(deudaDe(x))}</div>
              </div>
              <div className="row nowrap" style={{ gap: 6 }}>
                <span className={`pill ${x.cuota === "Debe 2 meses" ? "crit" : "warn"}`}>{x.cuota}</span>
                <button type="button" className="btn ghost sm" disabled={cobrando != null} onClick={() => reintentar(x)}>
                  {cobrando === x.n ? "Cobrando…" : "Reintentar cobro"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {cobrados.length > 0 && (
        <div className="stack tight" style={{ marginTop: 10 }}>
          {cobrados.map((c) => (
            <div key={`${c.n}-${c.hora}`} className="tiny ok-text">✓ {c.hora} · {c.nombre}: {money(c.monto)} cobrados por MercadoPago</div>
          ))}
        </div>
      )}
      <div className="note" style={{ marginTop: 12 }}>
        Aviso amable si falla: “Hola {deudores[0]?.nombre.split(" ")[0] ?? "Sofía"}, no pudimos cobrar la cuota de noviembre. Podés pagarla con este link de MercadoPago. Si necesitás un plan, escribinos.”
      </div>
    </div>
  );
}

/* ---------- Gastos con una foto ---------- */
export function GastosFoto({ extras, onAgregar }: { extras: Gasto[]; onAgregar: (g: Gasto) => void }) {
  const { addAudit, toast } = useStore();
  const [img, setImg] = useState<string | null>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [idx, setIdx] = useState(0);
  const [leido, setLeido] = useState<Omit<Gasto, "id" | "fecha" | "origen"> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const urlRef = useRef<string | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  const leer = (file?: File) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = file ? URL.createObjectURL(file) : null;
    setImg(urlRef.current);
    setLeido(null);
    setLeyendo(true);
    timer.current = setTimeout(() => {
      setLeido({ ...TICKETS_DEMO[idx % TICKETS_DEMO.length] });
      setIdx((i) => i + 1);
      setLeyendo(false);
    }, 1400);
  };

  const cargar = () => {
    if (!leido) return;
    const g: Gasto = { ...leido, id: `GX${extras.length + 1}-${idx}`, fecha: HOY, origen: "Foto" };
    onAgregar(g);
    addAudit("Gasto", `${leido.concepto}: ${money(leido.monto)} (${leido.categoria}), cargado con foto`);
    toast(`Gasto cargado: ${money(leido.monto)} en ${leido.categoria}`);
    setLeido(null);
    setImg(null);
  };

  const lista = [...extras, ...GASTOS_RECIENTES].slice(0, 7);
  const ticket = leido ?? TICKETS_DEMO[idx % TICKETS_DEMO.length];

  return (
    <div className="card">
      <div className="card-head">
        <h2>Gastos con una foto</h2>
        <IdeaTag>Gastos con una foto</IdeaTag>
      </div>
      <div className={s.ticketDrop}>
        <div className={leyendo ? s.leyendo : ""} style={{ flex: "none" }}>
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt="Foto del ticket" className={s.ticketImg} />
          ) : (
            <div className={s.ticketFake} aria-hidden="true">
              <b>{ticket.proveedor.toUpperCase()}</b>
              <br />{fechaDiaMes(HOY)} 2026
              <br />—————————
              <br />{ticket.concepto}
              <br />—————————
              <br /><b>TOTAL {money(ticket.monto)}</b>
            </div>
          )}
        </div>
        <div className="stack" style={{ flex: "1 1 200px", minWidth: 0 }}>
          {leyendo ? (
            <p className="small" style={{ margin: 0 }}>Leyendo el ticket: monto, proveedor y categoría…</p>
          ) : leido ? (
            <div className="stack tight small">
              <div className="row between"><span className="muted">Proveedor</span><b>{leido.proveedor}</b></div>
              <div className="row between"><span className="muted">Concepto</span><span>{leido.concepto}</span></div>
              <div className="row between nowrap" style={{ gap: 8 }}>
                <span className="muted">Categoría</span>
                <select value={leido.categoria} onChange={(e) => setLeido({ ...leido, categoria: e.target.value })} style={{ width: "auto", maxWidth: 210, padding: "4px 6px" }} aria-label="Categoría">
                  {CATEGORIAS_LOCALES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="row between"><span className="muted">Monto</span><b className="mono">{money(leido.monto)}</b></div>
              <div className="row" style={{ marginTop: 4 }}>
                <button type="button" className="btn green sm" onClick={cargar}>Cargar gasto</button>
                <button type="button" className="btn ghost sm" onClick={() => { setLeido(null); setImg(null); }}>Descartar</button>
              </div>
            </div>
          ) : (
            <>
              <p className="small muted" style={{ margin: 0 }}>Sacale una foto al ticket o la factura: el sistema lee el monto, el proveedor y la categoría y lo carga solo.</p>
              <div className="row">
                <label className="btn sm" style={{ margin: 0, color: "var(--bg)", cursor: "pointer" }}>
                  Sacar o subir foto
                  <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={(e) => { leer(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                <button type="button" className="btn ghost sm" onClick={() => leer()}>Probar con un ticket de ejemplo</button>
              </div>
            </>
          )}
        </div>
      </div>
      <div className="tablewrap" style={{ marginTop: 12 }}>
        <table>
          <thead><tr><th>Fecha</th><th>Gasto</th><th style={{ textAlign: "right" }}>Monto</th></tr></thead>
          <tbody>
            {lista.map((g) => (
              <tr key={g.id}>
                <td className="mono small">{fechaDiaMes(g.fecha)}</td>
                <td className="small" style={{ whiteSpace: "normal" }}>
                  {g.concepto}
                  <div className="tiny muted"><span className="swatch" style={{ background: colorCategoria(g.categoria) }} />{g.categoria} · {g.proveedor}</div>
                </td>
                <td style={{ textAlign: "right" }}>
                  <div className="mono">{money(g.monto)}</div>
                  <span className={`pill ${g.origen === "Foto" ? "info" : ""}`}>{g.origen === "Foto" ? "con foto" : g.origen.toLowerCase()}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- Conciliación bancaria ---------- */
export function Conciliacion({ onAgregar }: { onAgregar: (g: Gasto) => void }) {
  const { socios, pagarCuota, addAudit, toast } = useStore();
  const [resueltos, setResueltos] = useState<Record<string, string>>({});
  const [asignar, setAsignar] = useState<number | "">("");
  const deudores = socios.filter((x) => x.cuota === "Debe 1 mes");
  const ok = MOVIMIENTOS.filter((m) => !m.problema || resueltos[m.id]).length;

  const resolver = (id: string, texto: string) => setResueltos({ ...resueltos, [id]: texto });

  return (
    <div className="card">
      <div className="card-head">
        <h2>Conciliación bancaria</h2>
        <IdeaTag>Conciliación bancaria automática</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>
        Cruza el banco y MercadoPago con lo registrado en el club. <b style={{ color: ok === MOVIMIENTOS.length ? "var(--ok)" : "var(--warn)" }}>{ok} de {MOVIMIENTOS.length}</b> movimientos coinciden.
      </p>
      <div className="tablewrap">
        <table className="wrap">
          <thead><tr><th>Fecha</th><th>Origen</th><th>Movimiento</th><th>Monto</th><th>Estado</th></tr></thead>
          <tbody>
            {MOVIMIENTOS.map((m) => (
              <tr key={m.id}>
                <td className="mono small" style={{ minWidth: 0, whiteSpace: "nowrap" }}>{fechaDiaMes(m.fecha)}</td>
                <td className="small" style={{ minWidth: 0 }}>{m.origen}</td>
                <td className="small">{m.concepto}</td>
                <td className="mono" style={{ minWidth: 0, whiteSpace: "nowrap", color: m.monto >= 0 ? "var(--ok)" : undefined }}>{m.monto >= 0 ? "+" : "−"}{money(Math.abs(m.monto))}</td>
                <td className="small">
                  {!m.problema ? (
                    <span className="ok-text">✓ {m.registrado}</span>
                  ) : resueltos[m.id] ? (
                    <span className="ok-text">✓ {resueltos[m.id]}</span>
                  ) : m.problema === "sin-registrar" ? (
                    <div className="stack tight">
                      <span className="warn-text">No está registrado</span>
                      <button type="button" className="btn ghost sm" onClick={() => {
                        onAgregar({ id: `GB-${m.id}`, fecha: m.fecha, proveedor: "MercadoPago", concepto: "Comisión por cobros", categoria: "Gastos bancarios", monto: Math.abs(m.monto), origen: "Manual" });
                        addAudit("Conciliación", `Comisión de MercadoPago ${money(Math.abs(m.monto))} cargada como gasto bancario`);
                        resolver(m.id, "Cargado como gasto bancario");
                        toast("Comisión cargada como gasto bancario");
                      }}>Cargar como gasto</button>
                    </div>
                  ) : m.problema === "sin-identificar" ? (
                    <div className="stack tight">
                      <span className="warn-text">Parece una cuota: ¿de quién?</span>
                      <div className="row nowrap" style={{ gap: 6 }}>
                        <select value={asignar} onChange={(e) => setAsignar(e.target.value ? +e.target.value : "")} style={{ padding: "4px 6px", minWidth: 120 }} aria-label="Socio">
                          <option value="">Socio…</option>
                          {deudores.map((x) => <option key={x.n} value={x.n}>{x.nombre} #{x.n}</option>)}
                        </select>
                        <button type="button" className="btn ghost sm" disabled={asignar === ""} onClick={() => {
                          if (asignar === "") return;
                          const so = socios.find((x) => x.n === asignar);
                          pagarCuota(asignar);
                          resolver(m.id, `Cuota de ${so?.nombre ?? asignar}`);
                          setAsignar("");
                        }}>Asignar</button>
                      </div>
                    </div>
                  ) : (
                    <div className="stack tight">
                      <span className="warn-text">Registrado, pero no salió del banco</span>
                      <button type="button" className="btn ghost sm" onClick={() => {
                        addAudit("Conciliación", "Pago al laboratorio registrado sin débito bancario: queda en revisión");
                        resolver(m.id, "En revisión con el laboratorio");
                        toast("Marcado para revisar con el laboratorio");
                      }}>Marcar para revisar</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- Presupuesto por sala ---------- */
export function PresupuestoSala() {
  const { toast, addAudit } = useStore();
  const dia = +HOY.slice(8, 10);
  return (
    <div className="card">
      <div className="card-head">
        <h2>Presupuesto por sala</h2>
        <IdeaTag>Presupuesto por sala</IdeaTag>
      </div>
      <div className="stack">
        {PRESUPUESTO_SALAS.map((p) => {
          const proy = Math.round((p.gastado / dia) * 30);
          const pasa = proy > p.presupuesto;
          const pct = p.gastado / p.presupuesto;
          return (
            <div key={p.sala}>
              <div className="row between small" style={{ marginBottom: 4 }}>
                <span>{p.nombre}</span>
                <span className="mono">{money(p.gastado)} <span className="muted">de {money(p.presupuesto)}</span></span>
              </div>
              <Bar value={p.gastado} max={p.presupuesto} color={pasa ? "var(--crit)" : pct > 0.8 ? "var(--warn)" : "var(--verde)"} />
              <div className="row between tiny" style={{ marginTop: 3 }}>
                <span className={pasa ? "crit-text" : "muted"}>
                  {pasa ? `⚠ Al ritmo actual cierra en ${money(proy)}: se pasa ${money(proy - p.presupuesto)}` : `Proyección a fin de mes: ${money(proy)}`}
                </span>
                {pasa && (
                  <button type="button" className="btn ghost sm" onClick={() => { addAudit("Presupuesto", `${p.nombre} va a superar su presupuesto`); toast(`Aviso enviado al responsable de ${p.nombre.split(" · ")[0]}`); }}>Avisar</button>
                )}
              </div>
              {pasa && p.nota && <div className="tiny muted">{p.nota}.</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Simulador de cuota ---------- */
export function SimuladorCuota({ saldoFondo }: { saldoFondo: number }) {
  const [luz, setLuz] = useState(25);
  const [alq, setAlq] = useState(10);
  const g = MES_ACTUAL.gastos;
  const delta = g["Energía eléctrica"] * (luz / 100) + g.Alquiler * (alq / 100);
  const cuota = Math.ceil((CUOTA_MENSUAL + delta / SOCIOS_QUE_PAGAN) / 500) * 500;
  const subida = ((cuota - CUOTA_MENSUAL) / CUOTA_MENSUAL) * 100;
  const mesesFondo = delta > 0 ? saldoFondo / delta : Infinity;

  return (
    <div className="card">
      <div className="card-head">
        <h2>Simulador de cuota</h2>
        <IdeaTag>Simulador de cuota</IdeaTag>
      </div>
      <label htmlFor="sim-luz">Aumento de la luz: <b style={{ color: "var(--fg)" }}>{luz}%</b></label>
      <input id="sim-luz" type="range" min={0} max={100} step={5} value={luz} onChange={(e) => setLuz(+e.target.value)} />
      <label htmlFor="sim-alq" style={{ marginTop: 8 }}>Aumento del alquiler: <b style={{ color: "var(--fg)" }}>{alq}%</b></label>
      <input id="sim-alq" type="range" min={0} max={100} step={5} value={alq} onChange={(e) => setAlq(+e.target.value)} />
      <div className="divider" />
      <div className="tiny muted">Cuota necesaria para mantener el resultado</div>
      <div className={s.bigNum}>{money(cuota)} <span className="small" style={{ color: subida > 0 ? "var(--warn)" : "var(--muted)", fontFamily: "var(--f-body)" }}>{subida > 0 ? `+${fmt(subida, 1)}%` : "sin cambios"}</span></div>
      <p className="small muted" style={{ margin: "6px 0 0" }}>
        Hoy {money(CUOTA_MENSUAL)}. Los costos suben {money(delta)} por mes, repartidos entre los {SOCIOS_QUE_PAGAN} socios que pagan.
        {delta > 0 && ` Si no se ajusta, el fondo de reserva lo cubre ${mesesFondo >= 24 ? "más de dos años" : `${fmt(mesesFondo, 0)} meses`}.`}
      </p>
    </div>
  );
}

/* ---------- Fondo de reserva ---------- */
export function saldoFondo(): number {
  return FONDO_RESERVA.saldoPrevio + FINANZAS_MESES.reduce((a, m) => a + m.cuotas * (FONDO_RESERVA.porcentaje / 100), 0);
}

export function FondoReserva() {
  const [pct, setPct] = useState(FONDO_RESERVA.porcentaje);
  const saldo = saldoFondo();
  const objetivo = FONDO_RESERVA.objetivoMeses * (MES_ACTUAL.gastos["Sueldos y honorarios"] + MES_ACTUAL.gastos.Alquiler);
  const porMes = MES_ACTUAL.cuotas * (pct / 100);
  const meses = porMes > 0 ? Math.ceil(Math.max(0, objetivo - saldo) / porMes) : Infinity;

  return (
    <div className="card">
      <div className="card-head">
        <h2>Fondo de reserva</h2>
        <IdeaTag>Fondo de reserva</IdeaTag>
      </div>
      <div className="tiny muted">Saldo separado</div>
      <div className={s.bigNum}>{money(saldo)}</div>
      <Bar value={saldo} max={objetivo} color="var(--celeste)" />
      <p className="tiny muted" style={{ margin: "4px 0 10px" }}>Objetivo: {FONDO_RESERVA.objetivoMeses} meses de sueldos y alquiler ({money(objetivo)}). Va el {Math.round((saldo / objetivo) * 100)}%.</p>
      <label htmlFor="fondo-pct">Se separa de cada cuota: <b style={{ color: "var(--fg)" }}>{pct}%</b></label>
      <input id="fondo-pct" type="range" min={0} max={20} step={1} value={pct} onChange={(e) => setPct(+e.target.value)} />
      <p className="small muted" style={{ margin: "6px 0 0" }}>
        {porMes > 0 ? `${money(porMes)} por mes, automático. Llega al objetivo en ${meses} ${meses === 1 ? "mes" : "meses"}.` : "Sin aporte al fondo no se llega al objetivo."} Para emergencias o para invertir en equipos.
      </p>
    </div>
  );
}

/* ---------- Aportes voluntarios ---------- */
export function AportesVoluntarios() {
  const { toast, addAudit } = useStore();
  const [proy, setProy] = useState(PROYECTOS_APORTE);
  const aportar = (id: string, monto: number) => {
    const p = proy.find((x) => x.id === id);
    if (!p) return;
    setProy(proy.map((x) => (x.id === id ? { ...x, recaudado: x.recaudado + monto, socios: x.socios + 1 } : x)));
    addAudit("Aporte voluntario", `${money(monto)} para "${p.nombre}" por MercadoPago`);
    toast(`Gracias: aporte de ${money(monto)} para ${p.nombre.toLowerCase()}`);
  };
  return (
    <div className="card">
      <div className="card-head">
        <h2>Aportes voluntarios</h2>
        <IdeaTag>Aportes voluntarios y donaciones</IdeaTag>
      </div>
      <div className="stack">
        {proy.map((p) => {
          const pct = Math.min(100, (p.recaudado / p.meta) * 100);
          return (
            <div key={p.id}>
              <div className="small"><b>{p.nombre}</b></div>
              <div className="row between tiny muted" style={{ margin: "2px 0 4px" }}>
                <span>{money(p.recaudado)} de {money(p.meta)} · {p.socios} socios</span>
                <span className="mono">{Math.round(pct)}%</span>
              </div>
              <Bar value={p.recaudado} max={p.meta} color={p.color} />
              <div className="row" style={{ marginTop: 6, gap: 6 }}>
                <button type="button" className="btn ghost sm" onClick={() => aportar(p.id, 5000)}>Aportar $ 5.000</button>
                <button type="button" className="btn ghost sm" onClick={() => aportar(p.id, 20000)}>$ 20.000</button>
              </div>
            </div>
          );
        })}
      </div>
      <p className="tiny muted" style={{ margin: "10px 0 0" }}>El botón aparece en la app del socio; el pago va por MercadoPago y el avance se ve en vivo.</p>
    </div>
  );
}

/* ---------- Tablero para la comisión directiva ---------- */
const DEUDA_OCTUBRE = 396000;

export function TableroComision({ gastosExtra }: { gastosExtra: number }) {
  const { socios, toast, addAudit } = useStore();
  const ingresos = (m: typeof MES_ACTUAL) => m.cuotas + m.aportes;
  const gNov = totalGastos(MES_ACTUAL) + gastosExtra;
  const gOct = totalGastos(MES_ANTERIOR);
  const filas: { label: string; oct: number; nov: number; money?: boolean; invertir?: boolean; unidad?: string }[] = [
    { label: "Ingresos (cuotas y aportes)", oct: ingresos(MES_ANTERIOR), nov: ingresos(MES_ACTUAL), money: true },
    { label: "Gastos", oct: gOct, nov: gNov, money: true, invertir: true },
    { label: "Resultado", oct: ingresos(MES_ANTERIOR) - gOct, nov: ingresos(MES_ACTUAL) - gNov, money: true },
    { label: "Deuda de socios", oct: DEUDA_OCTUBRE, nov: deudaTotal(socios), money: true, invertir: true },
    { label: "Gramos dispensados", oct: MES_ANTERIOR.gramos, nov: MES_ACTUAL.gramos, unidad: " g" },
    { label: "Costo por gramo", oct: totalGastos(MES_ANTERIOR) / MES_ANTERIOR.gramos, nov: totalGastos(MES_ACTUAL) / MES_ACTUAL.gramos, money: true, invertir: true },
  ];
  return (
    <div className="card">
      <div className="card-head">
        <h2>Tablero para la comisión directiva</h2>
        <IdeaTag>Tablero para la comisión directiva</IdeaTag>
      </div>
      <div className="tablewrap">
        <table>
          <thead><tr><th /><th>Octubre</th><th>Noviembre</th><th>Cambio</th></tr></thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.label}>
                <td className="small">{f.label}</td>
                <td className="mono muted">{f.money ? money(f.oct) : fmt(f.oct) + (f.unidad ?? "")}</td>
                <td className="mono"><b>{f.money ? money(f.nov) : fmt(f.nov) + (f.unidad ?? "")}</b></td>
                <td><Delta actual={f.nov} anterior={f.oct} invertir={f.invertir} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row between" style={{ marginTop: 10 }}>
        <span className="tiny muted">Se actualiza solo. La deuda de socios es en vivo.</span>
        <button type="button" className="btn ghost sm" onClick={() => { addAudit("Tablero", "Resumen de noviembre enviado a la comisión directiva"); toast("Resumen enviado por WhatsApp a la comisión directiva"); }}>Enviar a la comisión</button>
      </div>
    </div>
  );
}

/* ---------- Balance listo para el contador ---------- */
export function BalanceContador({ extras }: { extras: Gasto[] }) {
  const { addAudit, toast } = useStore();
  const ingresos = [
    { fecha: "2026-11-30", concepto: "Cuotas sociales de noviembre", categoria: "Cuotas", monto: MES_ACTUAL.cuotas, origen: "MercadoPago" },
    { fecha: "2026-11-30", concepto: "Aportes de socios por retiros", categoria: "Aportes", monto: MES_ACTUAL.aportes, origen: "MercadoPago" },
  ];
  const egresos = [...GASTOS_RECIENTES, ...extras].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const totalIng = ingresos.reduce((a, x) => a + x.monto, 0);
  const totalEgr = egresos.reduce((a, x) => a + x.monto, 0);
  const lineas = [
    "Fecha;Tipo;Concepto;Categoría;Ingreso;Egreso;Origen",
    ...ingresos.map((x) => `${x.fecha};Ingreso;${x.concepto};${x.categoria};${x.monto};;${x.origen}`),
    ...egresos.map((x) => `${x.fecha};Egreso;${x.concepto} (${x.proveedor});${x.categoria};;${x.monto};${x.origen}`),
    `;;Totales;;${totalIng};${totalEgr};`,
    `;;Resultado;;${totalIng - totalEgr};;`,
  ];

  const descargar = () => {
    const blob = new Blob(["﻿" + lineas.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "balance-noviembre-2026-club-holistic.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    addAudit("Exportación", "Balance de noviembre descargado para el estudio contable");
    toast("Balance descargado (CSV para Excel)");
  };

  return (
    <div className="card">
      <div className="card-head">
        <h2>Balance para el contador</h2>
        <IdeaTag>Balance listo para el contador</IdeaTag>
      </div>
      <p className="small muted" style={{ marginTop: -4 }}>Todos los movimientos de noviembre en el formato que pide el estudio contable. {lineas.length - 3} movimientos, resultado {money(totalIng - totalEgr)}.</p>
      <div className={s.csv}>{lineas.slice(0, 6).join("\n")}{"\n"}…</div>
      <button type="button" className="btn green mt" onClick={descargar}>Descargar balance de noviembre (CSV)</button>
    </div>
  );
}

/* ---------- Columnas por mes ---------- */
export function ColumnasMes({ data, color, format, height = 190 }: { data: { label: string; value: number }[]; color: string; format: (v: number) => string; height?: number }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className={s.cols} style={{ height }} role="img" aria-label={data.map((d) => `${d.label}: ${format(d.value)}`).join(", ")}>
      {data.map((d, i) => {
        const h = (d.value / max) * 82;
        return (
          <div key={d.label} className={s.col} title={`${d.label}: ${format(d.value)}`}>
            <div className={s.colArea}>
              <i style={{ height: `${h}%`, background: color, opacity: i === data.length - 1 ? 1 : 0.5 }} />
              <span className={s.colVal} style={{ bottom: `calc(${h}% + 4px)` }}>{format(d.value)}</span>
            </div>
            <span className={s.colLab}>{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Evolución (datos para el gráfico) ---------- */
export function serieEvolucion(serie: "ingresos" | "gastos" | "resultado" | "costo") {
  return FINANZAS_MESES.map((m) => {
    const ing = m.cuotas + m.aportes;
    const gas = totalGastos(m);
    const value = serie === "ingresos" ? ing : serie === "gastos" ? gas : serie === "resultado" ? ing - gas : gas / m.gramos;
    return { label: m.mes.slice(0, 3), value };
  });
}
