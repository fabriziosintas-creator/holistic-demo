"use client";

import { useEffect, useRef, useState } from "react";
import { BlockHead, Franjas, IdeaCard, LoteTimeline, css } from "@/components/cultivo/piezas";
import { useOrigen } from "@/components/cultivo/useOrigen";
import { GenDot, GenTag, Kpi, PageHead, Pill, QR } from "@/components/ui";
import { GEN, type Lote } from "@/lib/data";
import { CLIMA_LOTE, RANGO_ENVASADO, RANGO_SECO, ZONAS, firma, insumosLote, merma, pesajesLote, selloLote, tonoEstado } from "@/lib/data/cultivo";
import { fechaCorta, fmt } from "@/lib/format";
import { useStore } from "@/lib/store";

export default function TrazabilidadPage() {
  const { lotes, retiros } = useStore();
  const [sel, setSel] = useState("L-2610-GG");
  const lote = lotes.find((l) => l.id === sel) ?? lotes[0];
  const alcanzados = new Set(retiros.filter((r) => !r.anulado).map((r) => r.socio)).size;

  return (
    <>
      <PageHead
        fase="Cultivo · trazabilidad"
        titulo="Trazabilidad de semilla a socio"
        lead="Cada lote con su historia completa: quién hizo qué y cuándo, cuánto pesó en cada paso y a qué socios llegó. Tocá un lote para ver su detalle."
      >
        <a className="btn ghost sm" href={`/lote/${lote.id}`} target="_blank" rel="noreferrer">Pasaporte de {lote.id} ↗</a>
      </PageHead>

      <div className="grid g4">
        <Kpi lab="Lotes registrados" val={lotes.length} sub={`${lotes.filter((l) => l.estado === "Disponible").length} disponibles para dispensa`} />
        <Kpi lab="En cuarentena" val={lotes.filter((l) => l.estado === "Cuarentena").length} sub="Bloqueados para dispensa" tone={lotes.some((l) => l.estado === "Cuarentena") ? "crit" : "ok"} />
        <Kpi lab="En curado" val={lotes.filter((l) => l.estado === "En curado").length} sub="Sala 4" tone="info" />
        <Kpi lab="Socios alcanzados" val={alcanzados} sub="Con al menos un retiro trazado" />
      </div>

      <div className="card mt">
        <BlockHead titulo="Lotes" />
        <div className="tablewrap">
          <table>
            <thead><tr><th>Lote</th><th>Genética</th><th>Estado</th><th>Plantas</th><th>Cosecha</th><th>Stock</th><th>Precinto</th><th>Sello</th></tr></thead>
            <tbody>
              {lotes.map((l) => (
                <tr key={l.id} className={`click ${l.id === lote.id ? "sel" : ""}`} onClick={() => setSel(l.id)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setSel(l.id)}>
                  <td className="mono">{l.id}</td>
                  <td><GenDot gen={l.gen} />{GEN[l.gen].nombre}</td>
                  <td><Pill tone={tonoEstado(l.estado)}>{l.estado}</Pill></td>
                  <td>{l.plantas}</td>
                  <td>{fechaCorta(l.cosecha)}</td>
                  <td className="mono">{fmt(l.stock)} g</td>
                  <td className="mono">{l.precinto}</td>
                  <td>{selloLote(l).ok ? <span className="ok-text small">Sí</span> : <span className="muted small">No</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid g2 mt">
        <Linea lote={lote} />
        <div className="stack">
          <Merma lote={lote} />
          <Pesajes key={lote.id} lote={lote} />
        </div>
      </div>

      <div className="mt"><Recall inicial={lote.id} /></div>

      <div className="grid g2 mt">
        <Etiqueta lote={lote} />
        <Precinto key={lote.id} lote={lote} />
      </div>

      <div className="grid g3 mt">
        <Insumos lote={lote} />
        <MapaLote lote={lote} />
        <Registro />
      </div>
    </>
  );
}

function Linea({ lote }: { lote: Lote }) {
  const { retiros } = useStore();
  const rs = retiros.filter((r) => r.lote === lote.id && !r.anulado);
  const socios = new Set(rs.map((r) => r.socio)).size;
  const extra = rs.length
    ? [{ fecha: rs[0].fecha, paso: "Dispensa", detalle: `${rs.length} retiros a ${socios} socios, ${fmt(rs.reduce((a, r) => a + r.gramos, 0))} g en total. Último: ${fechaCorta(rs[0].fecha)}`, responsable: "Dispensa" }]
    : [];
  return (
    <div className="card">
      <BlockHead titulo={`Línea de tiempo de ${lote.id}`} idea="Línea de tiempo de semilla a socio" />
      <div className="row small" style={{ marginTop: -4, marginBottom: 12, gap: 6 }}>
        <GenTag gen={lote.gen} /><Pill tone={tonoEstado(lote.estado)}>{lote.estado}</Pill><span className="muted">{lote.plan}</span>
      </div>
      <div className={css.scroll} style={{ maxHeight: 420 }}>
        <LoteTimeline eventos={lote.eventos} extra={extra} />
      </div>
    </div>
  );
}

function Merma({ lote }: { lote: Lote }) {
  const m = merma(lote);
  const pasos = [
    { lab: "Húmedo", g: lote.pesoHumedo, nota: "Al cortar" },
    { lab: "Seco", g: lote.pesoSeco, nota: m.seco !== null ? `${fmt(m.seco, 1)}% del húmedo (normal ${RANGO_SECO[0]} a ${RANGO_SECO[1]}%)` : "Todavía secando", ok: m.okSeco },
    { lab: "Envasado", g: lote.pesoEnvasado, nota: m.env !== null ? `${fmt(m.env, 1)}% del seco (normal ${fmt(RANGO_ENVASADO[0], 1)} a ${fmt(RANGO_ENVASADO[1], 1)}%)` : "Sin envasar", ok: m.okEnv },
  ];
  const fuera = !m.okSeco || !m.okEnv;
  return (
    <div className="card">
      <BlockHead titulo="Merma explicada" idea="Merma explicada" />
      <div className="stack tight">
        {pasos.map((p) => (
          <div key={p.lab}>
            <div className="row between small">
              <span><b>{p.lab}</b> <span className={p.ok === false ? "crit-text" : "muted"}>· {p.nota}</span></span>
              <span className="mono">{p.g ? `${fmt(p.g)} g` : "—"}</span>
            </div>
            <div className="bar" style={{ height: 10 }}><i style={{ width: `${Math.round((p.g / lote.pesoHumedo) * 1000) / 10}%`, background: p.ok === false ? "var(--crit)" : GEN[lote.gen].color }} /></div>
          </div>
        ))}
      </div>
      {fuera ? (
        <div className="alert crit mt"><div><b>Fuera de lo normal: revisar</b><span>{!m.okSeco ? "Secó de más: perdió más peso que lo esperado. " : ""}{!m.okEnv ? `Al envasar faltan ${m.perdidaEnvasado} g. Coincide con los cogollos descartados en el checklist.` : ""}</span></div></div>
      ) : (
        <p className="small ok-text" style={{ margin: "10px 0 0" }}>Todas las mermas están dentro de lo esperado.</p>
      )}
    </div>
  );
}

function Pesajes({ lote }: { lote: Lote }) {
  const { toast } = useStore();
  const [extra, setExtra] = useState<{ hora: string; g: number }[]>([]);
  return (
    <IdeaCard idea="Pesajes conectados" desc="Las balanzas de cosecha, secado y envasado mandan el peso directo al sistema. Nadie tipea números.">
      <div className="stack tight small">
        {pesajesLote(lote).map((p) => (
          <div key={p.balanza} className="row between">
            <span><span className="mono tiny muted">{fechaCorta(p.fecha)} {p.hora}</span> {p.balanza}</span>
            <b className="mono">{fmt(p.gramos)} g</b>
          </div>
        ))}
        {extra.map((e, i) => (
          <div key={i} className="row between info-text">
            <span><span className="mono tiny">hoy {e.hora}</span> Balanza de envasado B-03, frasco</span>
            <b className="mono">{fmt(e.g, 2)} g</b>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn ghost sm"
        style={{ alignSelf: "flex-start" }}
        onClick={() => {
          const g = 10 + Math.round((Math.random() - 0.3) * 8) / 100;
          const d = new Date();
          setExtra((x) => [...x, { hora: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`, g }]);
          toast(`Balanza B-03: ${fmt(g, 2)} g recibidos para ${lote.id}`);
        }}
      >
        Leer la balanza ahora
      </button>
    </IdeaCard>
  );
}

function Recall({ inicial }: { inicial: string }) {
  const { lotes, retiros, socios, toast, addAudit, setLoteEstado } = useStore();
  const [id, setId] = useState(inicial);
  const [bloquear, setBloquear] = useState(false);
  const [hecho, setHecho] = useState<{ n: number; seg: number } | null>(null);
  const inicio = useRef(0);
  useEffect(() => {
    inicio.current = Date.now();
  }, [id]);

  const lote = lotes.find((l) => l.id === id) ?? lotes[0];
  const rs = retiros.filter((r) => r.lote === lote.id && !r.anulado);
  const porSocio = new Map<number, { g: number; ultima: string; n: number }>();
  for (const r of rs) {
    const a = porSocio.get(r.socio) ?? { g: 0, ultima: r.fecha, n: 0 };
    porSocio.set(r.socio, { g: a.g + r.gramos, ultima: r.fecha > a.ultima ? r.fecha : a.ultima, n: a.n + 1 });
  }
  const lista = [...porSocio.entries()].map(([n, v]) => ({ socio: socios.find((s) => s.n === n), ...v })).sort((a, b) => b.ultima.localeCompare(a.ultima));

  const avisar = () => {
    const seg = Math.max(1, Math.round((Date.now() - inicio.current) / 1000));
    setHecho({ n: lista.length, seg });
    addAudit("Recall", `Lote ${lote.id}: aviso por WhatsApp a ${lista.length} socios que lo recibieron${bloquear ? ". Lote bloqueado" : ""}`, true);
    if (bloquear && lote.estado !== "Cuarentena") setLoteEstado(lote.id, "Cuarentena", "Recall preventivo: se avisó a todos los socios que lo recibieron");
    toast(`Aviso enviado por WhatsApp a ${lista.length} socios que recibieron ${lote.id}`);
  };

  return (
    <div className="card">
      <BlockHead titulo="Recall en un minuto" idea="Recall en un minuto" />
      <p className="muted small" style={{ marginTop: -4 }}>Si un lote tiene un problema, elegilo: el sistema dice exactamente qué socios lo recibieron y les avisa a todos juntos.</p>
      <div className="grid g2">
        <div className="stack" style={{ minWidth: 0 }}>
          <div>
            <label htmlFor="recall-lote">Lote con problema</label>
            <select id="recall-lote" value={lote.id} onChange={(e) => { setId(e.target.value); setHecho(null); }}>
              {lotes.map((l) => <option key={l.id} value={l.id}>{l.id} · {GEN[l.gen].nombre} · {l.estado}</option>)}
            </select>
          </div>
          <div className="card flat small">
            <div className="tiny muted" style={{ marginBottom: 4 }}>Mensaje que reciben por WhatsApp</div>
            Hola {lista[0]?.socio?.nombre.split(" ")[0] ?? "…"}, te escribimos del club. El lote {lote.id} de {GEN[lote.gen].nombre} que retiraste está en revisión. Por precaución no lo uses y acercalo a la sede: te lo cambiamos sin costo.
          </div>
          <label className="row nowrap" style={{ color: "var(--fg)", fontSize: 13 }}>
            <input type="checkbox" checked={bloquear} onChange={(e) => setBloquear(e.target.checked)} style={{ accentColor: "var(--crit)" }} />
            Además, bloquear el lote para dispensa (pasa a cuarentena)
          </label>
          <div className="row">
            <button type="button" className="btn danger" disabled={!lista.length} onClick={avisar}>Avisar a todos ({lista.length})</button>
            {hecho && <span className="small ok-text">Recall completo en {hecho.seg} s: {hecho.n} socios avisados.</span>}
          </div>
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="row between small" style={{ marginBottom: 6 }}>
            <b>{lista.length} socios lo recibieron</b>
            <span className="muted">{rs.length} retiros · {fmt(rs.reduce((a, r) => a + r.gramos, 0))} g</span>
          </div>
          {lista.length ? (
            <div className="tablewrap" style={{ maxHeight: 260, overflowY: "auto" }}>
              <table>
                <thead><tr><th>Socio</th><th>Gramos</th><th>Último retiro</th><th>Teléfono</th></tr></thead>
                <tbody>
                  {lista.map((x) => (
                    <tr key={x.socio?.n}>
                      <td>{x.socio?.nombre} <span className="muted tiny">#{x.socio?.n}</span></td>
                      <td className="mono">{x.g} g</td>
                      <td>{fechaCorta(x.ultima)}</td>
                      <td className="mono muted">{x.socio?.telefono}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">Este lote todavía no se dispensó a nadie.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function Etiqueta({ lote }: { lote: Lote }) {
  const origen = useOrigen();
  const { toast, addAudit } = useStore();
  const [peso, setPeso] = useState(5);
  const url = `${origen}/lote/${lote.id}`;
  return (
    <div className="card">
      <BlockHead titulo="Etiqueta del frasco" idea="Etiquetas que se imprimen solas" />
      <p className="muted small" style={{ marginTop: -4 }}>Al envasar sale sola, con QR al pasaporte del lote. Escaneala con el celular (misma red Wi-Fi).</p>
      <div className="row" style={{ alignItems: "flex-start" }}>
        <div className={css.etiqueta}>
          <div className="stack tight" style={{ minWidth: 0 }}>
            <Franjas />
            <span className={css.marca}>Holistic</span>
            <b style={{ fontSize: 17 }}>{GEN[lote.gen].nombre}</b>
            <span className="mono" style={{ fontSize: 12 }}>Lote {lote.id}</span>
            <span style={{ fontSize: 12 }}>{peso} g · Envasado {lote.envasado ? fechaCorta(lote.envasado) : "pendiente"}</span>
            {lote.analisis && <span style={{ fontSize: 12 }}>THC {fmt(lote.analisis.thc, 1)}% · CBD {fmt(lote.analisis.cbd, 1)}%</span>}
            <span className="mono" style={{ fontSize: 11 }}>Precinto {lote.precinto}</span>
            <span style={{ fontSize: 10, color: "var(--muted)" }}>Uso exclusivo de socios. Ley 27.350.</span>
          </div>
          <div style={{ textAlign: "center" }}>
            <QR value={url} size={104} />
            <div style={{ fontSize: 10 }}>Escaneá el pasaporte</div>
          </div>
        </div>
        <div className="stack" style={{ flex: "1 1 160px" }}>
          <div className="chips">
            {[5, 10].map((g) => <button key={g} type="button" className={`chip ${peso === g ? "on" : ""}`} onClick={() => setPeso(g)}>Frasco de {g} g</button>)}
          </div>
          <button
            type="button"
            className="btn"
            disabled={!lote.envasado}
            onClick={() => {
              addAudit("Etiqueta", `Impresa etiqueta de ${peso} g del lote ${lote.id}`);
              toast(`Etiqueta de ${lote.id} enviada a la impresora del envasado`);
            }}
          >
            Imprimir etiqueta
          </button>
          <a className="btn ghost sm" href={`/lote/${lote.id}`} target="_blank" rel="noreferrer">Abrir el pasaporte ↗</a>
          <span className="tiny muted mono" style={{ wordBreak: "break-all" }}>{url}</span>
        </div>
      </div>
    </div>
  );
}

function Precinto({ lote }: { lote: Lote }) {
  const { addAudit } = useStore();
  const [num, setNum] = useState("");
  const [res, setRes] = useState<null | boolean>(null);
  const verificar = (v: string) => {
    const ok = v.trim().toUpperCase() === lote.precinto;
    setNum(v);
    setRes(ok);
    if (!ok) addAudit("Precinto no coincide", `Lote ${lote.id}: se ingresó ${v.trim().toUpperCase() || "(vacío)"}, esperado ${lote.precinto}`, true);
  };
  return (
    <div className="card">
      <BlockHead titulo="Precinto de seguridad" idea="Precinto de seguridad" />
      <p className="muted small" style={{ marginTop: -4 }}>Cada frasco lleva un precinto numerado vinculado al QR. Si el número no coincide, se detecta.</p>
      {lote.precinto === "—" ? (
        <div className="empty">{lote.id} todavía no tiene precinto: está en curado.</div>
      ) : (
        <>
          <form className="row nowrap" onSubmit={(e) => { e.preventDefault(); verificar(num); }}>
            <input type="text" placeholder="Número del precinto, por ejemplo HC-000000" value={num} onChange={(e) => { setNum(e.target.value); setRes(null); }} aria-label="Número de precinto" />
            <button type="submit" className="btn sm">Verificar</button>
          </form>
          <div className="row mt" style={{ gap: 6 }}>
            <button type="button" className="btn ghost sm" onClick={() => verificar(lote.precinto)}>Probar con el del frasco</button>
            <button type="button" className="btn ghost sm" onClick={() => verificar(lote.precinto.slice(0, -1) + "9")}>Probar uno adulterado</button>
          </div>
          {res === true && <div className="alert ok mt"><div><b>Precinto original</b><span>{lote.precinto} corresponde al lote {lote.id} de {GEN[lote.gen].nombre}.</span></div></div>}
          {res === false && <div className="alert crit mt"><div><b>El precinto no coincide</b><span>Ese número no es de {lote.id}. Quedó registrado y se avisó a la directiva.</span></div></div>}
        </>
      )}
    </div>
  );
}

function Insumos({ lote }: { lote: Lote }) {
  return (
    <IdeaCard idea="Trazabilidad de insumos" desc={`Qué madre, sustrato, fertilizante y agua se usaron en ${lote.id}, para encontrar el origen de cualquier problema.`}>
      <div className="stack tight small">
        {insumosLote(lote).map((i) => (
          <div key={i.tipo} className="card flat" style={{ padding: "8px 10px" }}>
            <div className="row between"><b>{i.tipo}</b><span className="mono tiny muted">{i.codigo}</span></div>
            <div className="muted tiny">{i.detalle}</div>
          </div>
        ))}
      </div>
    </IdeaCard>
  );
}

function MapaLote({ lote }: { lote: Lote }) {
  const c = CLIMA_LOTE[lote.id];
  const cols = 6;
  const filas = 4;
  const z = ZONAS.s1;
  return (
    <IdeaCard idea="Mapa del lote" desc={`En qué lugar de la ${lote.sala} estuvo cada planta de ${lote.id}, cruzado con el clima que tuvo.`}>
      <svg viewBox="0 0 70 50" width="100%" style={{ background: "var(--panel-2)", borderRadius: 6, border: "1px solid var(--line)" }} role="img" aria-label="Mapa del lote en la sala">
        {z.map((zz, i) => (
          <rect key={i} x={5 + (zz.x0 + 0.5) * 10} y={5 + (zz.y0 + 0.5) * 10} width={(zz.x1 - zz.x0) * 10} height={(zz.y1 - zz.y0) * 10} rx="2" fill={zz.tipo === "caliente" ? "rgba(194, 59, 46,.15)" : "rgba(33, 127, 174,.14)"} stroke={zz.tipo === "caliente" ? "var(--crit)" : "var(--info)"} strokeDasharray="1.5 1" strokeWidth=".4" />
        ))}
        {Array.from({ length: cols * filas }, (_, i) => {
          const x = i % cols;
          const y = Math.floor(i / cols);
          const es = i < lote.plantas;
          return <circle key={i} cx={10 + x * 10} cy={10 + y * 10} r="3.2" fill={es ? GEN[lote.gen].color : "var(--line-2)"} opacity={es ? 1 : 0.6} />;
        })}
      </svg>
      <div className="row small" style={{ gap: 6 }}>
        <Pill>{fmt(c.t, 1)} °C</Pill><Pill>{c.h}% HR</Pill><Pill>VPD {fmt(c.vpd, 2)}</Pill><Pill>{c.co2} ppm</Pill>
      </div>
      <div className="tiny muted">{lote.plantas > 18 ? "Algunas plantas estuvieron en el rincón húmedo." : lote.plantas > 6 ? "Dos plantas estuvieron en el rincón con poca ventilación: se revisaron primero." : "Todas las plantas estuvieron en la zona central."}</div>
    </IdeaCard>
  );
}

function Registro() {
  const { auditoria } = useStore();
  const ult = auditoria.slice(0, 8);
  // Cadena de firmas: cada registro firma también al anterior
  const firmas: string[] = [];
  for (let i = ult.length - 1; i >= 0; i--) {
    const a = ult[i];
    firmas[i] = firma((firmas[i + 1] ?? "inicio") + a.fecha + a.hora + a.usuario + a.accion + a.detalle);
  }
  return (
    <div className="card">
      <BlockHead titulo="Registro inalterable" idea="Registro inalterable" />
      <p className="muted small" style={{ marginTop: -4 }}>Cada movimiento queda firmado con fecha y usuario. No se borra: solo se anula con motivo.</p>
      <div className={`stack tight ${css.scroll}`} style={{ maxHeight: 300 }}>
        {ult.map((a, i) => (
          <div key={a.id} className="small" style={{ borderBottom: "1px dashed var(--line)", paddingBottom: 6 }}>
            <div className="row between nowrap">
              <b style={{ minWidth: 0 }}>{a.accion}{a.sensible && <span className="warn-text"> · sensible</span>}</b>
              <span className="mono tiny muted">{a.hora}</span>
            </div>
            <div className="muted tiny">{a.detalle}</div>
            <div className="mono tiny" style={{ color: "var(--violeta)" }}>{a.usuario} · firma {firmas[i]}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
