"use client";

// Fertilizantes · Infraestructura: centro de ensayos, control de calidad por
// lote, formatos a granel, investigación con universidades (interactivos) y
// el resto como tarjetas "así funcionaría". Todo con datos de ejemplo.

import { useState } from "react";
import { Bar, BarsH, IdeaTag, Pill, QR, Spark, Toggle } from "@/components/ui";
import { GEN, GENETICAS_DISPONIBLES, PROD, PRODUCTOS, planNutricion, presentacionesPara, totalPorProducto, type GeneticaId } from "@/lib/data";
import { CONVENIOS, FORMULAS, LOTES_FERT, REGISTROS_SENASA, tamTxt, type LoteFert } from "@/lib/data/marca";
import { dias, fechaCorta, fechaDiaMes, fmt, money, seeded } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Tarjeta } from "./Tarjeta";
import s from "./marca.module.css";

/* =========================================================================
   Centro de ensayos Holistic
   ========================================================================= */

interface EnsayoFila { id: string; que: string; gen: GeneticaId; donde: string; estado: "Terminado" | "En curso" | "Programado"; semana: number; de: number }

const CONTRA = ["Marca genérica", "Versión anterior de la fórmula", "Testigo sin fertilizar"];

function CentroEnsayos() {
  const { salas, historial, toast } = useStore();
  const [lista, setLista] = useState<EnsayoFila[]>([
    { id: "E-2611", que: "Línea Pro contra marca genérica", gen: "gorilla", donde: "Carpas gemelas 1 y 2", estado: "Terminado", semana: 16, de: 16 },
    { id: "E-2612", que: "Race 3A v3.3 contra v3.2", gen: "critical", donde: "Sala 1 del club", estado: "En curso", semana: 6, de: 9 },
    { id: "E-2613", que: "Elite A + B en coco contra testigo sin fertilizar", gen: "bluedream", donde: "Carpas gemelas 3 y 4", estado: "En curso", semana: 3, de: 15 },
  ]);
  const [prod, setProd] = useState("race-4");
  const [contra, setContra] = useState(CONTRA[0]);
  const [gen, setGen] = useState<GeneticaId>("northern");
  const s1 = salas[0];

  const programar = () => {
    const id = `E-26${14 + lista.length - 3}`;
    setLista((l) => [...l, { id, que: `${PROD[prod].nombre} contra ${contra.toLowerCase()}`, gen, donde: "Carpas gemelas 5 y 6", estado: "Programado", semana: 0, de: 16 }]);
    toast(`Ensayo ${id} programado: arranca el lunes con ${GEN[gen].nombre}`);
  };

  return (
    <div className="card">
      <div className="card-head">
        <h2>Centro de ensayos Holistic</h2>
        <IdeaTag>Centro de ensayos Holistic</IdeaTag>
      </div>
      <p className="muted small">Carpas gemelas monitoreadas para probar fórmulas nuevas y generar los datos comparativos para vender. Puede funcionar en las salas del club.</p>
      <div className="stack">
        {lista.map((e) => (
          <div key={e.id} className="card flat" style={{ padding: 10 }}>
            <div className="row between small">
              <span><b className="mono">{e.id}</b> · {e.que}</span>
              <Pill tone={e.estado === "Terminado" ? "ok" : e.estado === "En curso" ? "info" : undefined}>{e.estado}</Pill>
            </div>
            <div className="row between tiny muted" style={{ margin: "4px 0" }}>
              <span><span className="swatch" style={{ background: GEN[e.gen].color }} />{GEN[e.gen].nombre} · {e.donde}</span>
              <span>Semana {e.semana} de {e.de}</span>
            </div>
            <Bar value={e.semana} max={e.de} color={e.estado === "Terminado" ? "var(--ok)" : "var(--celeste)"} />
          </div>
        ))}
        <div className="row between small">
          <span className="muted">Sala 1 en vivo: {fmt(s1.t, 1)} °C · {s1.h}% HR · CO2 {s1.co2} ppm</span>
          <div style={{ width: 120 }}><Spark values={historial[s1.id]?.h ?? []} color="#217fae" height={26} /></div>
        </div>
        <div className="divider" style={{ margin: "4px 0" }} />
        <b className="small">Nuevo ensayo</b>
        <div className={`grid g3 ${s.fit}`}>
          <div>
            <label htmlFor="ce-p">Producto</label>
            <select id="ce-p" value={prod} onChange={(e) => setProd(e.target.value)}>
              {PRODUCTOS.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="ce-c">Contra</label>
            <select id="ce-c" value={contra} onChange={(e) => setContra(e.target.value)}>
              {CONTRA.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="ce-g">Genética</label>
            <select id="ce-g" value={gen} onChange={(e) => setGen(e.target.value as GeneticaId)}>
              {GENETICAS_DISPONIBLES.map((g) => <option key={g.id} value={g.id}>{g.nombre}</option>)}
            </select>
          </div>
        </div>
        <button type="button" className="btn green sm" style={{ alignSelf: "flex-start" }} onClick={programar}>Programar ensayo</button>
      </div>
    </div>
  );
}

/* =========================================================================
   Laboratorio de control de calidad por lote
   ========================================================================= */

function evaluar(l: LoteFert) {
  const npk = l.npk.map((v, i) => Math.abs(v - l.npkSpec[i]) <= Math.max(0.3, l.npkSpec[i] * 0.05));
  const ph = l.ph >= 5.5 && l.ph <= 6.5;
  const sol = l.solubilidad >= 98;
  return { npk, ph, sol, ok: npk.every(Boolean) && ph && sol };
}

function ControlCalidad() {
  const { toast } = useStore();
  const [sel, setSel] = useState(LOTES_FERT[0].id);
  const [decision, setDecision] = useState<Partial<Record<string, "Aprobado" | "Retenido">>>({});
  const l = LOTES_FERT.find((x) => x.id === sel)!;
  const ev = evaluar(l);
  const estado = (x: LoteFert) => decision[x.id] ?? (evaluar(x).ok ? "Aprobado" : "Revisar");
  const ok = (b: boolean) => (b ? <span className="ok-text">✓</span> : <span className="warn-text">!</span>);

  return (
    <div className="card">
      <div className="card-head">
        <h2>Control de calidad por lote</h2>
        <IdeaTag>Laboratorio de control de calidad por lote</IdeaTag>
      </div>
      <div className="tablewrap">
        <table>
          <thead><tr><th>Lote</th><th>NPK</th><th>pH</th><th>CE</th><th>Solub.</th><th>Estado</th></tr></thead>
          <tbody>
            {LOTES_FERT.map((x) => {
              const e = evaluar(x);
              const st = estado(x);
              return (
                <tr key={x.id} className={`click ${sel === x.id ? "sel" : ""}`} onClick={() => setSel(x.id)}>
                  <td><span className="mono">{x.id}</span><div className="tiny muted">{PROD[x.prodId].nombre}</div></td>
                  <td className="mono small">{x.npk.map((v, i) => <span key={i} className={e.npk[i] ? "" : "warn-text"}>{fmt(v, 1)}{i < 2 ? "-" : ""}</span>)}</td>
                  <td className="mono">{fmt(x.ph, 1)}</td>
                  <td className="mono">{fmt(x.ce, 2)}</td>
                  <td className={`mono ${e.sol ? "" : "warn-text"}`}>{fmt(x.solubilidad, 1)}%</td>
                  <td><Pill tone={st === "Aprobado" ? "ok" : st === "Retenido" ? "crit" : "warn"}>{st}</Pill></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="row nowrap mt" style={{ alignItems: "flex-start", gap: 14 }}>
        <div style={{ textAlign: "center" }}>
          <QR value={`https://holistic.example/lote/${l.id}`} size={96} />
          <div className="tiny muted">QR del envase</div>
        </div>
        <div className="stack tight small" style={{ flex: 1, minWidth: 0 }}>
          <b>Lo que ve el cliente al escanear {l.id}</b>
          <div className="row between"><span>NPK medido / declarado</span><span className="mono">{l.npk.map((v) => fmt(v, 1)).join("-")} / {l.npkSpec.join("-")} {ok(ev.npk.every(Boolean))}</span></div>
          <div className="row between"><span>pH en solución</span><span className="mono">{fmt(l.ph, 1)} {ok(ev.ph)}</span></div>
          <div className="row between"><span>Conductividad a 1 g/L</span><span className="mono">{fmt(l.ce, 2)} mS/cm</span></div>
          <div className="row between"><span>Solubilidad</span><span className="mono">{fmt(l.solubilidad, 1)}% {ok(ev.sol)}</span></div>
          <div className="row between"><span>Fraccionado</span><span className="mono">{fechaDiaMes(l.fecha)} · {fmt(l.unidades)} u.</span></div>
          {estado(l) === "Revisar" && (
            <div className="row" style={{ marginTop: 4 }}>
              <button type="button" className="btn green sm" onClick={() => { setDecision((d) => ({ ...d, [l.id]: "Aprobado" })); toast(`Lote ${l.id} aprobado con observación del laboratorio`); }}>Aprobar</button>
              <button type="button" className="btn danger sm" onClick={() => { setDecision((d) => ({ ...d, [l.id]: "Retenido" })); toast(`Lote ${l.id} retenido: no sale a la venta`); }}>Retener</button>
            </div>
          )}
        </div>
      </div>
      <p className="muted tiny" style={{ marginTop: 8 }}>Valores de ejemplo. Tolerancia de NPK: 5% de lo declarado.</p>
    </div>
  );
}

/* =========================================================================
   Formatos a granel para profesionales
   ========================================================================= */

const BOLSAS = [{ kg: 25, porKg: 85000 }, { kg: 10, porKg: 92000 }, { kg: 5, porKg: 99000 }];

function bolsasPara(kg: number) {
  let mejor: { n25: number; n10: number; n5: number; costo: number } | null = null;
  for (let a = 0; a <= Math.ceil(kg / 25); a++) {
    for (let b = 0; b <= 3; b++) {
      const c = Math.max(0, Math.ceil((kg - a * 25 - b * 10) / 5));
      const costo = a * 25 * BOLSAS[0].porKg + b * 10 * BOLSAS[1].porKg + c * 5 * BOLSAS[2].porKg;
      if (!mejor || costo < mejor.costo) mejor = { n25: a, n10: b, n5: c, costo };
    }
  }
  return mejor!;
}

function Granel() {
  const { toast } = useStore();
  const [plantas, setPlantas] = useState(400);
  const ciclos = 3;
  const tot = totalPorProducto(planNutricion("Pro", "fotoperiodica"), plantas * 3);
  const filas = Object.entries(tot)
    .filter(([id]) => id.startsWith("pro-"))
    .map(([id, g]) => {
      const q = g * ciclos;
      const kg = q / 1000;
      const retail = presentacionesPara(id, q).reduce((a, p) => a + p.precio * p.unidades, 0);
      const b = bolsasPara(kg);
      // Si para ese producto no conviene la bolsa, se queda con los envases comunes
      const usaGranel = b.costo < retail;
      return { id, kg, retail, b, usaGranel, costo: usaGranel ? b.costo : retail };
    });
  const retail = filas.reduce((a, f) => a + f.retail, 0);
  const granel = filas.reduce((a, f) => a + f.costo, 0);
  return (
    <div className="card">
      <div className="card-head">
        <h2>Formatos a granel</h2>
        <IdeaTag>Formatos a granel para profesionales</IdeaTag>
      </div>
      <p className="muted small">Bidones de 20 L y bolsas de 5 a 25 kg de Línea Pro para clubes y cultivadores grandes, con bomba dosificadora.</p>
      <div className="stack">
        <div>
          <label htmlFor="gr-pl">Plantas por ciclo: <b style={{ color: "var(--fg)" }}>{plantas}</b> · {ciclos} ciclos por año · 3 L por planta por semana</label>
          <input id="gr-pl" type="range" min={50} max={1500} step={50} value={plantas} onChange={(e) => setPlantas(+e.target.value)} />
        </div>
        <div className="tablewrap">
          <table>
            <thead><tr><th>Producto</th><th>Por año</th><th>Formato</th><th style={{ textAlign: "right" }}>Costo</th></tr></thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.id}>
                  <td>{PROD[f.id].nombre}</td>
                  <td className="mono">{fmt(f.kg, 1)} kg</td>
                  <td className="small">{f.usaGranel ? [f.b.n25 && `${f.b.n25} × 25 kg`, f.b.n10 && `${f.b.n10} × 10 kg`, f.b.n5 && `${f.b.n5} × 5 kg`].filter(Boolean).join(" + ") : <span className="muted">envases comunes</span>}</td>
                  <td className="mono" style={{ textAlign: "right" }}>{money(f.costo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={`grid g2 ${s.fit}`}>
          <div className={s.vsBox}><div className="tiny muted">En envases de 1 kg o menos</div><div className={s.big} style={{ color: "var(--muted)" }}>{money(retail)}</div></div>
          <div className={s.vsBox} style={{ borderColor: "var(--verde-line)" }}><div className="tiny ok-text">Con bolsas a granel</div><div className={s.big}>{money(granel)}</div><div className="tiny ok-text">Ahorra {Math.max(0, Math.round((1 - granel / retail) * 100))}% · {granel > 2500000 ? "incluye bomba dosificadora" : "bomba desde $ 2,5 M"}</div></div>
        </div>
        <button type="button" className="btn green sm" style={{ alignSelf: "flex-start" }} onClick={() => toast(`Cotización a granel enviada: ${plantas} plantas, ${money(granel)} por año`)}>Pedir cotización</button>
        <p className="muted tiny">Precios de ejemplo.</p>
      </div>
    </div>
  );
}

/* =========================================================================
   Investigación con universidades
   ========================================================================= */

function Universidades() {
  const { toast } = useStore();
  const [lista, setLista] = useState(CONVENIOS);
  const [tema, setTema] = useState("Race contra marca genérica en exterior");
  const proponer = () => {
    if (!tema.trim()) return;
    setLista((l) => [...l, { id: `U${l.length + 1}`, facultad: "Facultad de Agronomía (convenio de ejemplo)", ensayo: tema.trim(), estado: "Propuesto", avance: 0 }]);
    toast("Propuesta de ensayo independiente enviada a la facultad");
  };
  return (
    <div className="card">
      <div className="card-head">
        <h2>Investigación con universidades</h2>
        <IdeaTag>Investigación con universidades</IdeaTag>
      </div>
      <p className="muted small">Convenios con facultades de agronomía para ensayos independientes que validen los resultados. Es lo que habilita a publicar comparaciones.</p>
      <div className="stack">
        {lista.map((c) => (
          <div key={c.id} className="card flat" style={{ padding: 10 }}>
            <div className="row between small"><b>{c.ensayo}</b><Pill tone={c.estado === "Publicado" ? "ok" : c.estado === "En curso" ? "info" : "warn"}>{c.estado}</Pill></div>
            <div className="tiny muted" style={{ margin: "3px 0 6px" }}>{c.facultad}</div>
            <Bar value={c.avance} color={c.estado === "Publicado" ? "var(--ok)" : "var(--violeta)"} />
          </div>
        ))}
        <div>
          <label htmlFor="un-t">Proponer un ensayo independiente</label>
          <div className="row nowrap">
            <input id="un-t" type="text" value={tema} onChange={(e) => setTema(e.target.value)} />
            <button type="button" className="btn sm" onClick={proponer}>Proponer</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   Resto de la infraestructura (tarjetas)
   ========================================================================= */

function TarjetasInfra() {
  const { salas, toast } = useStore();
  const [integ, setInteg] = useState<Record<string, boolean>>({ goteo: true, fertirriego: true, wifi: false });
  const [demanda, setDemanda] = useState(1.6);
  const s1 = salas[0];
  // Receta del dosificador: semana 14 del plan Race fotoperiódico (Sala 1, flora semana 6)
  const receta = planNutricion("Race", "fotoperiodica")[13];
  const r = seeded(77);
  const temp = Array.from({ length: 30 }, (_, i) => Math.round((18 + Math.sin(i / 4) * 2.4 + r() * 0.8) * 10) / 10);
  const hum = Array.from({ length: 30 }, (_, i) => Math.round(48 + Math.cos(i / 5) * 4 + r() * 2));
  const capacidad = [
    { label: "1 turno", value: 18000 },
    { label: "2 turnos", value: 34000 },
    { label: "2 turnos + 2.ª línea", value: 60000 },
  ];
  const necesita = Math.round(14500 * demanda);
  const alcanza = capacidad.find((c) => c.value >= necesita);

  return (
    <div className={s.ideaGrid}>
      <Tarjeta titulo="Dosificador inteligente" idea="Dosificador inteligente Holistic" texto="Un equipo para cultivadores grandes que mezcla la solución exacta de la semana, conectado a la app." accion={<button type="button" className="btn ghost sm" onClick={() => toast("Receta de la semana enviada al dosificador de la Sala 1")}>Mandar receta</button>}>
        <div className="small muted">Tanque de 100 L · {s1.nombre} · {s1.detalleEtapa.toLowerCase()}</div>
        {receta.productos.map((p) => (
          <div key={p.id} className="row between small"><span><span className={s.dot} style={{ background: PROD[p.id].color, marginRight: 6 }} />{PROD[p.id].nombre}</span><b className="mono">{fmt(p.dosis * 100)} ml</b></div>
        ))}
        <div className="row between tiny muted" style={{ marginTop: 4 }}><span>Medido en la mezcla</span><span className="mono">pH {fmt(s1.ph, 1)} · EC {fmt(s1.ec, 1)}</span></div>
      </Tarjeta>

      <Tarjeta titulo="Planta de fraccionamiento" idea="Planta de fraccionamiento semiautomática" texto="Envasado y etiquetado con balanza conectada, de 25 g a 1 kg y de 250 ml a 20 L, con registro de lote automático.">
        {[["Línea 1", "Pro Flora 100 g", 1240, 1800, "100,4 g ± 0,6"], ["Línea 2", "Race 3A 500 ml", 860, 2400, "501 ml ± 2"]].map(([l, p, h, m, pe]) => (
          <div key={l as string} style={{ marginBottom: 6 }}>
            <div className="row between small"><span><b>{l}</b> · {p}</span><span className="mono">{fmt(h as number)} / {fmt(m as number)}</span></div>
            <Bar value={h as number} max={m as number} />
            <div className="tiny muted">Peso medio {pe} · lote automático HF-2611-0{l === "Línea 1" ? 8 : 9}</div>
          </div>
        ))}
      </Tarjeta>

      <Tarjeta titulo="ERP de producción" idea="ERP de producción" texto="Materias primas, fórmulas, órdenes de producción y costo por envase, integrado con el stock de venta.">
        <div className="row between small"><span>Orden OP-118 · Race 3A × 2.400</span><Pill tone="info">En mezcla</Pill></div>
        <div className="row between small"><span>Fosfato monopotásico</span><span className="mono warn-text">alcanza 9 días</span></div>
        <div className="row between small"><span>Nitrato de calcio</span><span className="mono">alcanza 41 días</span></div>
        <div className="row between small"><span>Costo por envase Pro Flora 100 g</span><span className="mono">{money(6120)}</span></div>
      </Tarjeta>

      <Tarjeta titulo="Recarga de envases" idea="Recarga de envases" texto="Estaciones de recarga en growshops aliados para Elite y Race: más barato y con menos plástico.">
        <div className={`grid g3 ${s.fit}`} style={{ textAlign: "center" }}>
          <div><div className={s.bigNum} style={{ fontSize: 22 }}>3</div><div className="tiny muted">estaciones</div></div>
          <div><div className={s.bigNum} style={{ fontSize: 22 }}>412 L</div><div className="tiny muted">recargados</div></div>
          <div><div className={s.bigNum} style={{ fontSize: 22 }}>1.648</div><div className="tiny muted">envases menos</div></div>
        </div>
        <div className="tiny ok-text" style={{ marginTop: 6, textAlign: "center" }}>La recarga cuesta 20% menos que el envase nuevo</div>
      </Tarjeta>

      <Tarjeta titulo="App del agrónomo" idea="App del agrónomo" texto="El equipo técnico ve el cultivo y el historial de compras de cada cliente antes de asesorar." accion={<button type="button" className="btn ghost sm" onClick={() => toast("Ficha abierta: el agrónomo responde con el historial a la vista")}>Abrir ficha</button>}>
        <div className="row between small"><b>Nicolás V.</b><span className="muted tiny">cliente desde 2025</span></div>
        <div className="tiny">Race · fotoperiódica · floración semana 3 · 6 plantas en coco</div>
        <div className="tiny muted">Compró Race 3A 500 ml hace 12 días · usa 2 ml/L</div>
        <div className="tiny warn-text" style={{ marginTop: 4 }}>Consulta abierta: puntas quemadas (foto adjunta)</div>
      </Tarjeta>

      <Tarjeta titulo="Registro SENASA al día" idea="Registro y habilitaciones al día" texto="Las inscripciones de cada producto ante SENASA y sus vencimientos, con alertas antes de que venzan." accion={<button type="button" className="btn ghost sm" onClick={() => toast("Renovación iniciada: checklist y documentos listos para presentar")}>Iniciar renovación</button>}>
        {REGISTROS_SENASA.map((x) => {
          const d = dias(x.vence);
          return (
            <div key={x.numero} className="row between small nowrap">
              <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{x.producto}</span>
              <Pill tone={d < 0 ? "crit" : d <= 30 ? "warn" : d <= 90 ? "info" : "ok"}>{d < 0 ? `venció hace ${-d} d` : `vence en ${d} d`}</Pill>
            </div>
          );
        })}
        <div className="tiny muted" style={{ marginTop: 4 }}>Números de inscripción de ejemplo</div>
      </Tarjeta>

      <Tarjeta titulo="Banco de fórmulas" idea="Banco de fórmulas versionado" texto="Cada cambio de fórmula queda documentado con fecha, motivo y resultado de ensayo.">
        {FORMULAS.map((f) => (
          <div key={f.version} className="row nowrap small" style={{ alignItems: "flex-start", marginBottom: 4 }}>
            <span className={`pill ${f.activa ? "ok" : ""}`}>{f.producto} {f.version}</span>
            <span style={{ minWidth: 0 }}>{f.motivo}<div className="tiny muted">{fechaCorta(f.fecha)} · {f.resultado}</div></span>
          </div>
        ))}
      </Tarjeta>

      <Tarjeta titulo="Sensores en depósito" idea="Sensores en depósito" texto="Temperatura y humedad del almacén monitoreadas para cuidar la vida útil (5 a 25 °C según su ficha).">
        <div className="row between small"><span>Temperatura</span><b className="mono ok-text">{fmt(temp[temp.length - 1], 1)} °C</b></div>
        <Spark values={temp} color="#258a4e" height={30} />
        <div className="tiny muted">Rango seguro: 5 a 25 °C · sin alertas en 30 días</div>
        <div className="row between small"><span>Humedad</span><b className="mono">{hum[hum.length - 1]}%</b></div>
        <Spark values={hum} color="#217fae" height={26} />
      </Tarjeta>

      <Tarjeta titulo="Controladores de terceros" idea="Integración con controladores de terceros" texto="Que los controladores de riego más usados en Argentina tengan las recetas Holistic precargadas.">
        {[["goteo", "Controladores de riego por goteo"], ["fertirriego", "Tableros de fertirriego"], ["wifi", "Controladores Wi-Fi caseros"]].map(([id, n]) => (
          <div key={id} className="toggle small">
            <span>{n}<div className="tiny muted">{integ[id] ? "Recetas Pro, Elite y Race precargadas" : "En prueba con el fabricante"}</div></span>
            <Toggle on={integ[id]} onClick={() => setInteg((x) => ({ ...x, [id]: !x[id] }))} label={n} />
          </div>
        ))}
      </Tarjeta>

      <Tarjeta titulo="API para growshops" idea="API para growshops" texto="Los locales aliados ven stock y precio Holistic en tiempo real desde su propio sistema o tienda online.">
        <pre className={s.code}>{`GET /api/v1/stock?sku=pro-flora-100

{
  "sku": "pro-flora-100",
  "nombre": "Pro Flora ${tamTxt("pro-flora", 100)}",
  "stock": 1240,
  "precio_aliado": 13260,
  "llega_en_horas": 24
}`}</pre>
      </Tarjeta>

      <Tarjeta titulo="Producción escalable" idea="Línea de producción escalable" texto="Planificar la capacidad para duplicar la producción sin frenar las ventas si el comparador y el canal mayorista funcionan.">
        <label htmlFor="esc-d">Demanda proyectada: <b style={{ color: "var(--fg)" }}>× {fmt(demanda, 1)}</b> · {fmt(necesita)} envases por mes</label>
        <input id="esc-d" type="range" min={1} max={4} step={0.1} value={demanda} onChange={(e) => setDemanda(+e.target.value)} />
        <BarsH rows={capacidad.map((c) => ({ label: c.label, value: c.value, color: c.value >= necesita ? "var(--verde)" : "var(--line-2)" }))} max={60000} unit=" u." height={7} />
        <div className={`tiny ${alcanza ? "ok-text" : "crit-text"}`} style={{ marginTop: 6 }}>{alcanza ? `Alcanza con ${alcanza.label.toLowerCase()}` : "Hace falta una planta nueva: planificar con 6 meses"}</div>
      </Tarjeta>
    </div>
  );
}

export default function Infraestructura() {
  return (
    <>
      <div className={`grid g2 ${s.fit}`}>
        <CentroEnsayos />
        <ControlCalidad />
      </div>
      <div className="grid g2 mt">
        <Granel />
        <Universidades />
      </div>
      <div className="mt">
        <TarjetasInfra />
      </div>
    </>
  );
}
