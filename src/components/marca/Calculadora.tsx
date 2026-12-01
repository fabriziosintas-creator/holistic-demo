"use client";

// Calculadora de dosis con carrito ★ y Plan de cultivo personalizado.
// Usa planNutricion, totalPorProducto y presentacionesPara de data.ts.
// La palanca en H marca en qué PART del plan va la planta (1 raíz y vege,
// 2 vege y preflora, 3 floración, 4 engorde final) y el bloque toma el color
// de esa parte. A la derecha, pegado, el carrito: un bidón que se llena con lo
// que falta para terminar el ciclo.

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { CajaCambios, NOMBRE_MARCHA } from "@/components/carrera";
import { Odometro } from "@/components/marca2/Instrumentos";
import { IdeaTag, Modal } from "@/components/ui";
import { PROD, planNutricion, presentacionesPara, totalPorProducto, type DosisSemana, type TipoCultivo } from "@/lib/data";
import { LINEAS, LINEA_INFO, TIPOS, tamTxt, type Canal, type LineaNutri } from "@/lib/data/marca";
import { HOY, fechaCorta, fechaDiaMes, fmt, money, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import Carrito, { type Capa } from "./Carrito";
import g from "./growshop.module.css";
import s from "./marca.module.css";

type Parte = 1 | 2 | 3 | 4;

/** Las cuatro partes del plan = los cuatro colores de la marca. */
const COLOR_PARTE: Record<Parte, string> = { 1: "#258a4e", 2: "#217fae", 3: "#7356d0", 4: "#c8447e" };

/** En qué parte del plan cae cada semana, mirando la etapa y cuánto avanzó dentro de ella. */
function parteDe(plan: DosisSemana[], i: number): Parte {
  const etapa = plan[i].etapa;
  const desde = plan.findIndex((w) => w.etapa === etapa);
  const n = plan.filter((w) => w.etapa === etapa).length;
  const avance = n > 1 ? (i - desde) / (n - 1) : 1;
  switch (etapa) {
    case "Enraizamiento": return 1;
    case "Vegetativo": return avance > 0.5 ? 2 : 1;
    case "Preflora": return 2;
    case "Floración": return avance < 0.6 ? 3 : 4;
    case "Final": return 4;
  }
}

const unidad = (id: string) => PROD[id].unidad;
const cant = (id: string, v: number) => `${fmt(v, v < 10 ? 1 : 0)} ${unidad(id)}`;
/** El bloque toma el color de la parte (--part). La palanca pinta con --verde: se lo cambiamos solo a ella. */
const tinta = (parte: Parte) => ({ "--part": COLOR_PARTE[parte] }) as CSSProperties;
const palanca = (parte: Parte) => ({ "--verde": COLOR_PARTE[parte] }) as CSSProperties;

export default function Calculadora({ gondola, onPagar }: { gondola?: ReactNode; onPagar: (canal: Canal, socio: number) => void }) {
  const { agregarAlCarrito, toast, carrito } = useStore();
  const [linea, setLinea] = useState<LineaNutri>("Pro");
  const [tipo, setTipo] = useState<TipoCultivo>("fotoperiodica");
  const [litros, setLitros] = useState(20);
  const [semanaSel, setSemana] = useState(6);
  const [tengo, setTengo] = useState<Record<string, number>>({});
  const [wa, setWa] = useState(false);
  const [tel, setTel] = useState("11 5555 0000");

  const plan = useMemo(() => planNutricion(linea, tipo), [linea, tipo]);
  const partes = useMemo(() => plan.map((_, i) => parteDe(plan, i)), [plan]);
  const semana = Math.min(semanaSel, plan.length);
  const actual = plan[semana - 1];
  const parte = partes[semana - 1];
  // Hoy es la semana elegida: el ciclo arrancó (semana - 1) semanas atrás
  const inicio = sumarDias(HOY, -(semana - 1) * 7);

  const total = totalPorProducto(plan, litros);
  const resto = totalPorProducto(plan.slice(semana - 1), litros);
  const filas = Object.keys(total).map((id) => {
    const dosis = plan.flatMap((w) => w.productos.filter((p) => p.id === id).map((p) => p.dosis));
    const falta = Math.max(0, (resto[id] ?? 0) - (tengo[id] ?? 0));
    const pres = falta > 0 ? presentacionesPara(id, falta) : [];
    return { id, min: Math.min(...dosis), max: Math.max(...dosis), total: total[id], resto: resto[id] ?? 0, falta, pres, sub: pres.reduce((a, p) => a + p.precio * p.unidades, 0) };
  });
  const totalCompra = filas.reduce((a, f) => a + f.sub, 0);
  const envases = filas.reduce((a, f) => a + f.pres.reduce((b, p) => b + p.unidades, 0), 0);

  // El bidón del carrito: cada producto que falta es una capa del alto de lo que el carrito ya cubre
  const enCarrito = (id: string) => carrito.filter((i) => i.prodId === id).reduce((a, i) => a + i.tam * i.unidades, 0);
  const capas: Capa[] = totalCompra > 0
    ? filas
      .filter((f) => f.falta > 0 && f.sub > 0)
      .map((f) => {
        const cubre = Math.min(1, enCarrito(f.id) / f.falta);
        return { id: f.id, color: PROD[f.id].color, valor: (cubre * f.sub) / totalCompra, titulo: `${PROD[f.id].nombre}: ${Math.round(cubre * 100)}%` };
      })
      .filter((c) => c.valor > 0)
    : [{ id: "listo", color: LINEA_INFO[linea].color, valor: 1, titulo: "Ya tenés todo" }];
  const cubre = capas.reduce((a, c) => a + c.valor, 0);

  const comprar = () => {
    const items = filas.flatMap((f) => f.pres.map((p) => ({ prodId: f.id, tam: p.tam, precio: p.precio, unidades: p.unidades })));
    if (!items.length) {
      toast("Ya tenés todo lo que necesitás para terminar el ciclo");
      return;
    }
    agregarAlCarrito(items);
    toast(`Carrito armado: ${envases} ${envases === 1 ? "envase" : "envases"} por ${money(totalCompra)}`);
  };

  const fechaSemana = (n: number) => sumarDias(inicio, (n - 1) * 7);

  const descargar = () => {
    const lineas = ["Semana;Desde;Etapa;Producto;Dosis por litro;Cantidad de la semana"];
    for (const w of plan) for (const p of w.productos) lineas.push(`${w.semana};${fechaCorta(fechaSemana(w.semana))};${w.etapa};${PROD[p.id].nombre};${fmt(p.dosis, 2)} ${unidad(p.id)}/L;${fmt(p.dosis * litros, 1)} ${unidad(p.id)}`);
    lineas.push("", `Plan de ejemplo Holistic: Línea ${linea}, ${TIPOS.find((t) => t.id === tipo)?.nombre}, ${litros} L de riego por semana. Dosis de ejemplo.`);
    const blob = new Blob(["﻿" + lineas.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `plan-holistic-${linea.toLowerCase()}-${tipo}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast("Plan descargado: se abre en Excel o en Google Sheets");
  };

  const textoWa = [
    `Tu plan Holistic · Línea ${linea}, ${TIPOS.find((t) => t.id === tipo)?.nombre.toLowerCase()}, ${litros} L por semana`,
    "",
    ...plan.slice(semana - 1, semana + 2).map((w) => `Semana ${w.semana} (${w.etapa}, desde el ${fechaDiaMes(fechaSemana(w.semana))}): ${w.productos.map((p) => `${PROD[p.id].nombre} ${fmt(p.dosis, 2)} ${unidad(p.id)}/L`).join(" + ")}`),
    "",
    `Te faltan ${plan.length - semana + 1} semanas. El plan completo, en el link: holistic.example/plan`,
  ].join("\n");

  return (
    <>
      <div className={g.tienda}>
        <div className={g.tiendaIzq}>
          {gondola}

          <section className={`etq ${g.calc}`} id="calculadora" style={tinta(parte)} aria-labelledby="calc-titulo">
            <div className="card-head">
              <div>
                <span className="rotulo">Dosis de ejemplo</span>
                <h2 id="calc-titulo">Calculadora de dosis</h2>
              </div>
              <IdeaTag>Calculadora de dosis con carrito</IdeaTag>
            </div>

            <div className="stack" style={{ gap: 14 }}>
              <div>
                <label>Línea</label>
                <div className={g.opts}>
                  {LINEAS.map((l) => (
                    <button key={l} type="button" className={`${g.opt} ${linea === l ? g.optOn : ""}`} style={{ "--c": LINEA_INFO[l].color } as CSSProperties} onClick={() => setLinea(l)} aria-pressed={linea === l}>
                      <b>Línea {l}</b>
                      <span>{LINEA_INFO[l].desc}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label>Tipo de planta</label>
                <div className={g.opts}>
                  {TIPOS.map((t) => (
                    <button key={t.id} type="button" className={`${g.opt} ${tipo === t.id ? g.optOn : ""}`} onClick={() => setTipo(t.id)} aria-pressed={tipo === t.id}>
                      <b>{t.nombre}</b>
                      <span>{t.desc} · {planNutricion(linea, t.id).length} semanas</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className={g.calcFila}>
                <div className={g.litros}>
                  <label htmlFor="litros">Litros de riego por semana</label>
                  <div className={g.litrosVal}><span className="numero">{litros}</span><small>litros</small></div>
                  <input id="litros" type="range" min={5} max={200} step={5} value={litros} onChange={(e) => setLitros(+e.target.value)} />
                  <div className="row between tiny muted"><span>5 L · 1 maceta</span><span>200 L · cultivo grande</span></div>
                </div>

                {/* La marcha: la palanca hace el cambio con un "clac" cuando la semana pasa de parte */}
                <div className={g.marcha}>
                  <span className={g.palanca} style={palanca(parte)}><CajaCambios marcha={parte} size={86} /></span>
                  <div className={g.marchaTxt}>
                    <span className={g.part}>PART {parte}</span>
                    <span className="numero">{actual.etapa}</span>
                    <span className="small muted">{NOMBRE_MARCHA[parte].split(" · ")[1]} · semana {semana} de {plan.length}</span>
                  </div>
                  <div className={g.marchaSem}>
                    <label htmlFor="semana" style={{ marginBottom: 2 }}>Semana actual: <b style={{ color: "var(--fg)" }}>{semana} de {plan.length}</b></label>
                    <input id="semana" type="range" min={1} max={plan.length} value={semana} onChange={(e) => setSemana(+e.target.value)} />
                    <div className={g.tira} aria-hidden="true">
                      {plan.map((w, i) => (
                        <i key={w.semana} title={`Semana ${w.semana}: ${w.etapa} · Part ${partes[i]}`} className={w.semana === semana ? g.hoy : w.semana < semana ? g.pasada : ""} style={{ "--c": COLOR_PARTE[partes[i]] } as CSSProperties} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="row between" style={{ marginBottom: 8 }}>
                  <b>Dosis de esta semana</b>
                  <span className="muted small">Semana {semana}, desde el {fechaDiaMes(fechaSemana(semana))} · dosis de ejemplo</span>
                </div>
                <div className={g.doseGrid}>
                  {actual.productos.map((p) => (
                    <div key={`${semana}-${p.id}`} className={g.dose} style={{ "--c": PROD[p.id].color } as CSSProperties}>
                      <span className="rotulo">{PROD[p.id].nombre}</span>
                      <span className="numero">{cant(p.id, p.dosis * litros)}</span>
                      <span className="small">en {litros} L · <span className="mono">{fmt(p.dosis, 2)} {unidad(p.id)}/L</span></span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="row between" style={{ marginBottom: 6 }}>
                  <b>Plan completo y lo que te falta</b>
                  <span className="muted small">Desde la semana {semana} · cargá lo que ya tenés</span>
                </div>
                <div className="tablewrap">
                  <table>
                    <thead>
                      <tr><th>Producto</th><th>Necesitás</th><th>Ya tenés</th><th>Te falta</th><th>Llevás</th><th style={{ textAlign: "right" }}>Subtotal</th></tr>
                    </thead>
                    <tbody>
                      {filas.map((f) => (
                        <tr key={f.id}>
                          <td>
                            <span className={g.rayaFila} style={{ "--c": PROD[f.id].color } as CSSProperties} />{PROD[f.id].nombre}
                            <div className="tiny muted mono">{f.min === f.max ? fmt(f.min, 2) : `${fmt(f.min, 2)} a ${fmt(f.max, 2)}`} {unidad(f.id)}/L</div>
                          </td>
                          <td className="mono">{cant(f.id, f.resto)}<div className="tiny muted">de {cant(f.id, f.total)} del ciclo</div></td>
                          <td>
                            <input type="number" min={0} className={s.inputSm} value={tengo[f.id] ?? 0} aria-label={`${PROD[f.id].nombre} que ya tenés`}
                              onChange={(e) => setTengo((t) => ({ ...t, [f.id]: Math.max(0, +e.target.value || 0) }))} />
                          </td>
                          <td className="mono">{f.falta > 0 ? cant(f.id, f.falta) : <span>Cubierto</span>}</td>
                          <td className="small mono">{f.pres.map((p) => `${p.unidades} × ${tamTxt(f.id, p.tam)}`).join(" + ") || "—"}</td>
                          <td className="mono" style={{ textAlign: "right" }}>{f.sub ? money(f.sub) : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className={g.calcPie}>
                <div>
                  <div className="muted small">Para terminar el ciclo te faltan</div>
                  <div className="numero"><span className={g.pesos}>$</span> <Odometro valor={totalCompra} /></div>
                  <div className="muted tiny">{envases} {envases === 1 ? "envase" : "envases"} · combinación más barata · precios de ejemplo</div>
                </div>
                <button type="button" className="btn green" onClick={comprar}>Comprá lo que te falta</button>
              </div>
            </div>
          </section>
        </div>

        <div className={g.tiendaDer}>
          <Carrito onPagar={onPagar} ciclo={{ capas, cubre, falta: totalCompra, linea }} />
        </div>
      </div>

      <div className="card mt">
        <div className="card-head">
          <div>
            <h2>Tu plan de cultivo semana a semana</h2>
            <div className="muted small">Línea {linea} · {TIPOS.find((t) => t.id === tipo)?.nombre} · {litros} L por semana · del {fechaDiaMes(inicio)} al {fechaDiaMes(sumarDias(inicio, plan.length * 7 - 1))}</div>
          </div>
          <div className="row">
            <IdeaTag>Plan de cultivo personalizado</IdeaTag>
            <button type="button" className="btn ghost sm" onClick={descargar}>Descargar plan</button>
            <button type="button" className="btn sm" onClick={() => setWa(true)}>Mandar por WhatsApp</button>
          </div>
        </div>
        <div className={g.semanas}>
          {plan.map((w, i) => (
            <button
              key={w.semana}
              type="button"
              className={`${g.semana} ${w.semana === semana ? g.semanaHoy : ""}`}
              style={{ "--c": COLOR_PARTE[partes[i]], opacity: w.semana < semana ? 0.55 : 1 } as CSSProperties}
              onClick={() => setSemana(w.semana)}
              aria-pressed={w.semana === semana}
              title="Tocá para ver la dosis de esta semana"
            >
              <div className={g.semanaCab}><span>Sem {w.semana}</span><span>{fechaDiaMes(fechaSemana(w.semana))}</span></div>
              <div className={g.semanaEtapa}><i>P{partes[i]}</i>{w.etapa}{w.semana === semana ? " · hoy" : ""}</div>
              <ul>
                {w.productos.map((p) => (
                  <li key={p.id}><span>{PROD[p.id].nombre.replace("Línea ", "")}</span><span>{cant(p.id, p.dosis * litros)}</span></li>
                ))}
              </ul>
            </button>
          ))}
        </div>
        <p className="muted tiny" style={{ marginTop: 10 }}>Las cantidades son para {litros} L de riego por semana. Dosis de ejemplo: reemplazar por la tabla oficial de Holistic. El color de cada semana es su parte del plan: verde Part 1, celeste Part 2, violeta Part 3, rosa Part 4.</p>
      </div>

      <Modal open={wa} onClose={() => setWa(false)} title="Mandar el plan por WhatsApp">
        <div className="grid g2">
          <div className={s.phone}>
            <div className={s.phoneHead}><span className={s.dot} />Holistic · asistente</div>
            <div className={s.bubble}>{textoWa}<small>{fechaDiaMes(HOY)}</small></div>
          </div>
          <div className="stack">
            <div>
              <label htmlFor="tel-wa">Teléfono del cliente</label>
              <input id="tel-wa" type="tel" value={tel} onChange={(e) => setTel(e.target.value)} />
            </div>
            <p className="muted small">El mensaje lleva las próximas 3 semanas y el link al plan completo. Cada lunes le llega la dosis de la semana.</p>
            <a className="btn green" href={`https://wa.me/549${tel.replace(/\D/g, "")}?text=${encodeURIComponent(textoWa)}`} target="_blank" rel="noreferrer" onClick={() => { toast("Plan enviado por WhatsApp"); setWa(false); }}>Abrir WhatsApp</a>
          </div>
        </div>
      </Modal>
    </>
  );
}
