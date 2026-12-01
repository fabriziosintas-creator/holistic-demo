"use client";

// Trazabilidad, "La etiqueta, con volumen": de semilla a socio. Los estados
// de los lotes son banderas de carrera; cada lote es una etiqueta de frasco
// con su QR al pasaporte; el recorrido del lote elegido baja con la ola como
// hilo (cada tramo en el color de su parte) hasta la bandera a cuadros.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Bandera, type TipoBandera } from "@/components/carrera";
import { Recorrido } from "@/components/cosecha2/Recorrido";
import { SelloLab } from "@/components/cosecha2/SelloLab";
import { flamea } from "@/components/cosecha2/Tablero";
import { BlockHead, Franjas, IdeaCard, tintaSobre } from "@/components/cultivo/piezas";
import { useOrigen } from "@/components/cultivo/useOrigen";
import { Balanza, BarraLiquida, Odometro } from "@/components/marca2/Instrumentos";
import { Ola } from "@/components/marca2/Ola";
import { GenTag, PageHead, Pill, QR } from "@/components/ui";
import { GEN, type EstadoLote, type Lote } from "@/lib/data";
import { CLIMA_LOTE, RANGO_ENVASADO, RANGO_SECO, ZONAS, firma, insumosLote, merma, pesajesLote, selloLote, tonoEstado } from "@/lib/data/cultivo";
import { fechaCorta, fmt, horaAhora } from "@/lib/format";
import { useStore } from "@/lib/store";
import t from "./trazabilidad.module.css";

// Cada estado del lote, una bandera: verde en orden, azul para tener en cuenta,
// roja bloqueado, a cuadros recorrido terminado.
const BANDERA_ESTADO: Record<EstadoLote, TipoBandera> = { Disponible: "verde", "En curado": "azul", Cuarentena: "roja", Agotado: "cuadros" };
const ESTADOS: { estado: EstadoLote; texto: string; sub: string }[] = [
  { estado: "Disponible", texto: "Disponibles", sub: "Para dispensa" },
  { estado: "En curado", texto: "En curado", sub: "Sala 4" },
  { estado: "Cuarentena", texto: "En cuarentena", sub: "Bloqueados para dispensa" },
  { estado: "Agotado", texto: "Agotados", sub: "Recorrido terminado" },
];

export default function TrazabilidadPage() {
  const { lotes, retiros } = useStore();
  const origen = useOrigen();
  const [sel, setSel] = useState("L-2610-GG");
  const lote = lotes.find((l) => l.id === sel) ?? lotes[0];
  const alcanzados = new Set(retiros.filter((r) => !r.anulado).map((r) => r.socio)).size;

  return (
    <div className={t.pagina}>
      <PageHead
        fase="Cultivo · trazabilidad"
        titulo="Trazabilidad de semilla a socio"
        lead="Cada lote con su historia completa: quién hizo qué y cuándo, cuánto pesó en cada paso y a qué socios llegó. Tocá un lote para ver su detalle."
      >
        <a className="btn ghost sm" href={`/lote/${lote.id}`} target="_blank" rel="noreferrer">Pasaporte de {lote.id} ↗</a>
      </PageHead>

      {/* ---------- Estados como banderas ---------- */}
      <section className={`etq ${t.banderas}`} aria-label="Lotes por estado">
        <div className={t.celda}>
          <span className="rotulo">Lotes registrados</span>
          <span className={t.celdaFila}><span className="numero"><Odometro valor={lotes.length} /></span></span>
          <span className={t.celdaTexto}>{lotes.filter((l) => l.estado === "Disponible").length} disponibles para dispensa</span>
        </div>
        {ESTADOS.map((e, i) => {
          const n = lotes.filter((l) => l.estado === e.estado).length;
          return (
            <div key={e.estado} className={t.celda} style={{ animationDelay: `${(i + 1) * 60}ms` }}>
              <span className="rotulo">{e.texto}</span>
              <span className={t.celdaFila}>
                <Bandera tipo={BANDERA_ESTADO[e.estado]} size={30} className={e.estado === "Cuarentena" && n ? flamea : undefined} />
                <span className={`numero ${e.estado === "Cuarentena" && n ? "crit-text" : ""}`}><Odometro valor={n} /></span>
              </span>
              <span className={t.celdaTexto}>{e.sub}</span>
            </div>
          );
        })}
        <div className={t.celda} style={{ animationDelay: "300ms" }}>
          <span className="rotulo">Socios alcanzados</span>
          <span className={t.celdaFila}><span className="numero"><Odometro valor={alcanzados} /></span></span>
          <span className={t.celdaTexto}>Con al menos un retiro trazado</span>
        </div>
      </section>

      {/* ---------- Lotes: cada uno con su QR ---------- */}
      <section className={`etq ${t.bloque}`} aria-labelledby="lotes-titulo">
        <div className={t.bloqueHead}>
          <h2 id="lotes-titulo">Lotes</h2>
          <span className="small muted">Tocá un lote para ver su recorrido. El QR es el mismo que lleva el frasco.</span>
        </div>
        <div className={t.lotes}>
          {lotes.map((l, i) => {
            const on = l.id === lote.id;
            const sello = selloLote(l).ok;
            return (
              <article key={l.id} className={`${t.lote} ${on ? t.loteOn : ""}`} style={{ "--c": GEN[l.gen].color, animationDelay: `${i * 45}ms` } as CSSProperties}>
                <span className={t.loteBanda} aria-hidden="true" />
                <button
                  type="button"
                  className={t.loteSel}
                  aria-pressed={on}
                  aria-label={`${l.id}, ${GEN[l.gen].nombre}, ${l.estado}${sello ? ", con sello de calidad" : ""}, ${fmt(l.stock)} g. Ver su recorrido.`}
                  onClick={() => setSel(l.id)}
                >
                  <span className={t.loteId}>{l.id}</span>
                  <span className={t.loteGen}>{GEN[l.gen].nombre}</span>
                  <span className={`${t.loteEstado} ${l.estado === "Cuarentena" ? t.loteCrit : ""}`}>
                    <Bandera tipo={BANDERA_ESTADO[l.estado]} size={15} />
                    {l.estado}{sello ? " · con sello" : ""}
                  </span>
                  <span className={t.loteDatos}>{fmt(l.stock)} g · {l.plantas} plantas · cosecha {fechaCorta(l.cosecha)}</span>
                  <span className={t.loteDatos}>Precinto {l.precinto}</span>
                </button>
                <span className={t.loteQR}>
                  <QR value={`${origen}/lote/${l.id}`} size={56} />
                  <span>Pasaporte</span>
                </span>
              </article>
            );
          })}
        </div>
      </section>

      <div className={t.recorridoFila}>
        <Linea lote={lote} origen={origen} />
        <div className="stack">
          <Merma lote={lote} />
          <Pesajes key={lote.id} lote={lote} />
        </div>
      </div>

      <Recall inicial={lote.id} />

      <div className="grid g2">
        <Etiqueta lote={lote} origen={origen} />
        <Precinto key={lote.id} lote={lote} />
      </div>

      <div className="grid g3">
        <Insumos lote={lote} />
        <MapaLote lote={lote} />
        <Registro />
      </div>
    </div>
  );
}

function Linea({ lote, origen }: { lote: Lote; origen: string }) {
  const { retiros } = useStore();
  const rs = retiros.filter((r) => r.lote === lote.id && !r.anulado);
  const socios = new Set(rs.map((r) => r.socio)).size;
  const extra = rs.length
    ? [{ fecha: rs[0].fecha, paso: "Dispensa", detalle: `${rs.length} retiros a ${socios} socios, ${fmt(rs.reduce((a, r) => a + r.gramos, 0))} g en total. Último: ${fechaCorta(rs[0].fecha)}`, responsable: "Dispensa" }]
    : [];
  return (
    <section className={`etq ${t.bloque}`}>
      <div className={t.recHead}>
        <div style={{ minWidth: 0 }}>
          <BlockHead titulo={`Línea de tiempo de ${lote.id}`} idea="Línea de tiempo de semilla a socio" />
          <div className="row small" style={{ gap: 6 }}>
            <GenTag gen={lote.gen} /><Pill tone={tonoEstado(lote.estado)}>{lote.estado}</Pill><span className="muted">{lote.plan}</span>
          </div>
        </div>
        <a className={t.recQR} href={`/lote/${lote.id}`} target="_blank" rel="noreferrer" aria-label={`Pasaporte de ${lote.id}: escaneá el QR o tocalo para abrirlo`}>
          <QR value={`${origen}/lote/${lote.id}`} size={84} />
          <span>Escaneá el QR</span>
        </a>
      </div>
      <Recorrido lote={lote} extra={extra} />
    </section>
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
      <div className="stack">
        {pasos.map((p) => (
          <div key={p.lab}>
            <div className="row between small" style={{ marginBottom: 4 }}>
              <span><b>{p.lab}</b> <span className={p.ok === false ? "crit-text" : "muted"}>· {p.nota}</span></span>
              <span className="mono">{p.g ? `${fmt(p.g)} g` : "—"}</span>
            </div>
            {/* Lo que queda en cada paso, como líquido en el tubo */}
            <BarraLiquida valor={p.g / lote.pesoHumedo} color={p.ok === false ? "var(--crit)" : GEN[lote.gen].color} titulo={`${p.lab}: ${p.g ? `${fmt(p.g)} g` : "sin dato"}`} alto={12} />
          </div>
        ))}
      </div>
      {fuera ? (
        <div className={t.aviso}>
          <Bandera tipo="roja" size={22} />
          <div><b>Fuera de lo normal: revisar</b><span>{!m.okSeco ? "Secó de más: perdió más peso que lo esperado. " : ""}{!m.okEnv ? `Al envasar faltan ${m.perdidaEnvasado} g. Coincide con los cogollos descartados en el checklist.` : ""}</span></div>
        </div>
      ) : (
        <p className="small ok-text" style={{ margin: "12px 0 0" }}>Todas las mermas están dentro de lo esperado.</p>
      )}
    </div>
  );
}

function Pesajes({ lote }: { lote: Lote }) {
  const { toast } = useStore();
  const [extra, setExtra] = useState<{ hora: string; g: number }[]>([]);
  const lista = pesajesLote(lote);
  const ult = extra[extra.length - 1];
  const ultLista = lista[lista.length - 1];
  return (
    <IdeaCard idea="Pesajes conectados" desc="Las balanzas de cosecha, secado y envasado mandan el peso directo al sistema. Nadie tipea números.">
      <div className={t.pesajes}>
        {/* La última lectura en el display de la balanza (las cifras ruedan) */}
        <Balanza gramos={ult ? ult.g : ultLista.gramos} estado={ult ? `B-03 · hoy ${ult.hora}` : `${ultLista.etapa} · ${fechaCorta(ultLista.fecha)}`} />
        <div className="stack tight small">
          {lista.map((p) => (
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
      </div>
      <button
        type="button"
        className="btn ghost sm"
        style={{ alignSelf: "flex-start" }}
        onClick={() => {
          const g = 10 + Math.round((Math.random() - 0.3) * 8) / 100;
          setExtra((x) => [...x, { hora: horaAhora(), g }]);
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
    <section className={`etq ${t.bloque}`}>
      <BlockHead titulo="Recall en un minuto" idea="Recall en un minuto" />
      <p className="muted small" style={{ marginTop: -4 }}>Si un lote tiene un problema, elegilo: el sistema dice exactamente qué socios lo recibieron y les avisa a todos juntos.</p>
      <div className={t.recall}>
        <div className="stack" style={{ minWidth: 0 }}>
          <div>
            <label htmlFor="recall-lote">Lote con problema</label>
            <select id="recall-lote" value={lote.id} onChange={(e) => { setId(e.target.value); setHecho(null); }}>
              {lotes.map((l) => <option key={l.id} value={l.id}>{l.id} · {GEN[l.gen].nombre} · {l.estado}</option>)}
            </select>
          </div>
          <div className={t.mensaje}>
            <span className="rotulo">Mensaje que reciben por WhatsApp</span>
            Hola {lista[0]?.socio?.nombre.split(" ")[0] ?? "…"}, te escribimos del club. El lote {lote.id} de {GEN[lote.gen].nombre} que retiraste está en revisión. Por precaución no lo uses y acercalo a la sede: te lo cambiamos sin costo.
          </div>
          <label className="row nowrap" style={{ color: "var(--fg)", fontSize: 13 }}>
            <input type="checkbox" checked={bloquear} onChange={(e) => setBloquear(e.target.checked)} style={{ accentColor: "var(--crit)" }} />
            Además, bloquear el lote para dispensa (pasa a cuarentena)
          </label>
          <div className="row">
            <button type="button" className="btn danger" disabled={!lista.length} onClick={avisar}>Avisar a todos ({lista.length})</button>
            {hecho && (
              <span className={t.hecho}>
                <Bandera tipo="cuadros" size={20} />
                <span className="ok-text">Recall completo en <b>{hecho.seg} s</b>: {hecho.n} socios avisados.</span>
              </span>
            )}
          </div>
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="row between small" style={{ marginBottom: 6 }}>
            <b>{lista.length} socios lo recibieron</b>
            <span className="muted mono">{rs.length} retiros · {fmt(rs.reduce((a, r) => a + r.gramos, 0))} g</span>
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
                      <td className="mono">{fechaCorta(x.ultima)}</td>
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
    </section>
  );
}

function Etiqueta({ lote, origen }: { lote: Lote; origen: string }) {
  const { toast, addAudit } = useStore();
  const [peso, setPeso] = useState(5);
  const url = `${origen}/lote/${lote.id}`;
  const g = GEN[lote.gen];
  return (
    <div className="card">
      <BlockHead titulo="Etiqueta del frasco" idea="Etiquetas que se imprimen solas" />
      <p className="muted small" style={{ marginTop: -4 }}>Al envasar sale sola, con QR al pasaporte del lote. Escaneala con el celular (misma red Wi-Fi).</p>
      <div className={t.frascoFila}>
        {/* La etiqueta del bidón en chico: mitad color de la genética, mitad blanca, cortadas por la ola */}
        <div className={t.frasco} style={{ "--c": g.color, "--tc": tintaSobre(g.color) } as CSSProperties}>
          <div className={t.frascoColor}>
            <span className={t.frascoMarca}>Holistic</span>
            <b className={t.frascoGen}>{g.nombre}</b>
            <Ola className={t.frascoOla} color="#fff" respira={false} />
          </div>
          <div className={t.frascoDatos}>
            <Franjas />
            <b className="mono">Lote {lote.id}</b>
            <span>{peso} g · Envasado {lote.envasado ? fechaCorta(lote.envasado) : "pendiente"}</span>
            {lote.analisis && <span>THC {fmt(lote.analisis.thc, 1)}% · CBD {fmt(lote.analisis.cbd, 1)}%</span>}
            <span className="mono" style={{ fontSize: 11 }}>Precinto {lote.precinto}</span>
            <span className={t.frascoLegal}>Uso exclusivo de socios. Ley 27.350.</span>
          </div>
          <div className={t.frascoQR}>
            <QR value={url} size={92} />
            <span>Escaneá el pasaporte</span>
          </div>
        </div>
        <div className={t.frascoAcciones}>
          <div className={t.segmento} role="group" aria-label="Tamaño del frasco">
            {[5, 10].map((n) => (
              <button key={n} type="button" aria-pressed={peso === n} className={peso === n ? t.segOn : ""} onClick={() => setPeso(n)}>Frasco de {n} g</button>
            ))}
          </div>
          <button
            type="button"
            className="btn"
            style={{ alignSelf: "flex-start" }}
            disabled={!lote.envasado}
            onClick={() => {
              addAudit("Etiqueta", `Impresa etiqueta de ${peso} g del lote ${lote.id}`);
              toast(`Etiqueta de ${lote.id} enviada a la impresora del envasado`);
            }}
          >
            Imprimir etiqueta
          </button>
          <a className="btn ghost sm" style={{ alignSelf: "flex-start" }} href={`/lote/${lote.id}`} target="_blank" rel="noreferrer">Abrir el pasaporte ↗</a>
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
  const ingresado = num.trim().toUpperCase() || "vacío";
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
          {res === true && (
            <div className={`${t.resultado} ${t.resOk}`}>
              <SelloLab texto="Original" tono="ok" arriba="Precinto" abajo={lote.precinto} semilla={lote.precinto} ancho={150} />
              <div><b>Precinto original</b><span>{lote.precinto} corresponde al lote {lote.id} de {GEN[lote.gen].nombre}.</span></div>
            </div>
          )}
          {res === false && (
            <div className={`${t.resultado} ${t.resCrit}`}>
              <SelloLab texto="No coincide" tono="crit" arriba="Precinto" abajo={ingresado} semilla={ingresado} ancho={150} />
              <div><b>El precinto no coincide</b><span>Ese número no es de {lote.id}. Quedó registrado y se avisó a la directiva.</span></div>
            </div>
          )}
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
      <div className="stack tight" style={{ maxHeight: 300, overflowY: "auto", paddingRight: 4 }}>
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
