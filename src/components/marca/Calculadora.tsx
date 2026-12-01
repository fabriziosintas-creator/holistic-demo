"use client";

// Calculadora de dosis con carrito ★ y Plan de cultivo personalizado.
// Usa planNutricion, totalPorProducto y presentacionesPara de data.ts.

import { useMemo, useState, type ReactNode } from "react";
import { IdeaTag, Modal } from "@/components/ui";
import { PROD, planNutricion, presentacionesPara, totalPorProducto, type Etapa, type TipoCultivo } from "@/lib/data";
import { ETAPA_COLOR, LINEAS, LINEA_INFO, TIPOS, tamTxt, type LineaNutri } from "@/lib/data/marca";
import { HOY, fechaCorta, fechaDiaMes, fmt, money, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import s from "./marca.module.css";

/** Color de la etapa para usar como texto: el ámbar de Preflora no se lee chico sobre claro. */
const tintaEtapa = (e: Etapa) => (e === "Preflora" ? "var(--warn)" : ETAPA_COLOR[e]);
const unidad = (id: string) => PROD[id].unidad;
const cant = (id: string, v: number) => `${fmt(v, v < 10 ? 1 : 0)} ${unidad(id)}`;

export default function Calculadora({ carrito }: { carrito: ReactNode }) {
  const { agregarAlCarrito, toast } = useStore();
  const [linea, setLinea] = useState<LineaNutri>("Pro");
  const [tipo, setTipo] = useState<TipoCultivo>("fotoperiodica");
  const [litros, setLitros] = useState(20);
  const [semanaSel, setSemana] = useState(6);
  const [tengo, setTengo] = useState<Record<string, number>>({});
  const [wa, setWa] = useState(false);
  const [tel, setTel] = useState("11 5555 0000");

  const plan = useMemo(() => planNutricion(linea, tipo), [linea, tipo]);
  const semana = Math.min(semanaSel, plan.length);
  const actual = plan[semana - 1];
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
      <div className={s.calcGrid} id="calculadora">
        <div className="card">
          <div className="card-head">
            <h2>Calculadora de dosis</h2>
            <IdeaTag>Calculadora de dosis con carrito</IdeaTag>
          </div>

          <div className="stack">
            <div>
              <label>Línea</label>
              <div className={s.opts}>
                {LINEAS.map((l) => (
                  <button key={l} type="button" className={`${s.opt} ${linea === l ? s.on : ""}`} onClick={() => setLinea(l)} aria-pressed={linea === l}>
                    <b><span className={s.dot} style={{ background: LINEA_INFO[l].color, marginRight: 6 }} />Línea {l}</b>
                    <span>{LINEA_INFO[l].desc}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label>Tipo de planta</label>
              <div className={s.opts}>
                {TIPOS.map((t) => (
                  <button key={t.id} type="button" className={`${s.opt} ${tipo === t.id ? s.on : ""}`} onClick={() => setTipo(t.id)} aria-pressed={tipo === t.id}>
                    <b>{t.nombre}</b>
                    <span>{t.desc} · {planNutricion(linea, t.id).length} semanas</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="grid g2">
              <div>
                <label htmlFor="litros">Litros de riego por semana: <b style={{ color: "var(--fg)" }}>{litros} L</b></label>
                <input id="litros" type="range" min={5} max={200} step={5} value={litros} onChange={(e) => setLitros(+e.target.value)} />
                <div className="row between tiny muted"><span>5 L · 1 maceta</span><span>200 L · cultivo grande</span></div>
              </div>
              <div>
                <label htmlFor="semana">Semana actual: <b style={{ color: "var(--fg)" }}>{semana} de {plan.length}</b> · <span style={{ color: tintaEtapa(actual.etapa) }}>{actual.etapa}</span></label>
                <input id="semana" type="range" min={1} max={plan.length} value={semana} onChange={(e) => setSemana(+e.target.value)} />
                <div style={{ display: "flex", gap: 2, marginTop: 4 }}>
                  {plan.map((w) => (
                    <i key={w.semana} title={`Semana ${w.semana}: ${w.etapa}`} style={{ flex: 1, height: 5, borderRadius: 2, background: ETAPA_COLOR[w.etapa], opacity: w.semana === semana ? 1 : w.semana < semana ? 0.3 : 0.6 }} />
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className="row between" style={{ marginBottom: 8 }}>
                <b>Dosis de esta semana</b>
                <span className="muted small">Semana {semana}, desde el {fechaDiaMes(fechaSemana(semana))} · dosis de ejemplo</span>
              </div>
              <div className={s.doseGrid}>
                {actual.productos.map((p) => (
                  <div key={p.id} className={s.dose} style={{ borderTopColor: PROD[p.id].color }}>
                    <div className="small muted">{PROD[p.id].nombre}</div>
                    <div className={s.big}>{cant(p.id, p.dosis * litros)}</div>
                    <div className="small">en {litros} L · <span className="mono">{fmt(p.dosis, 2)} {unidad(p.id)}/L</span></div>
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
                          <span className={s.dot} style={{ background: PROD[f.id].color, marginRight: 6 }} />{PROD[f.id].nombre}
                          <div className="tiny muted mono">{f.min === f.max ? fmt(f.min, 2) : `${fmt(f.min, 2)} a ${fmt(f.max, 2)}`} {unidad(f.id)}/L</div>
                        </td>
                        <td className="mono">{cant(f.id, f.resto)}<div className="tiny muted">de {cant(f.id, f.total)} del ciclo</div></td>
                        <td>
                          <input type="number" min={0} className={s.inputSm} value={tengo[f.id] ?? 0} aria-label={`${PROD[f.id].nombre} que ya tenés`}
                            onChange={(e) => setTengo((t) => ({ ...t, [f.id]: Math.max(0, +e.target.value || 0) }))} />
                        </td>
                        <td className="mono">{f.falta > 0 ? cant(f.id, f.falta) : <span className="ok-text">Cubierto</span>}</td>
                        <td className="small">{f.pres.map((p) => `${p.unidades} × ${tamTxt(f.id, p.tam)}`).join(" + ") || "—"}</td>
                        <td className="mono" style={{ textAlign: "right" }}>{f.sub ? money(f.sub) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="row between" style={{ borderTop: "1px solid var(--line)", paddingTop: 12 }}>
              <div>
                <div className="muted small">Para terminar el ciclo te faltan</div>
                <div className={s.total}>{money(totalCompra)}</div>
                <div className="muted tiny">{envases} {envases === 1 ? "envase" : "envases"} · combinación más barata · precios de ejemplo</div>
              </div>
              <button type="button" className="btn green" onClick={comprar}>Comprá lo que te falta</button>
            </div>
          </div>
        </div>

        <div className={s.sticky}>{carrito}</div>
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
        <div className={s.cal}>
          {plan.map((w) => (
            <button key={w.semana} type="button" className={`${s.week} ${w.semana === semana ? s.now : ""}`} style={{ borderTopColor: ETAPA_COLOR[w.etapa], textAlign: "left", opacity: w.semana < semana ? 0.55 : 1 }} onClick={() => setSemana(w.semana)} title="Tocá para ver la dosis de esta semana">
              <div className={s.wk}><span>Sem {w.semana}</span><span>{fechaDiaMes(fechaSemana(w.semana))}</span></div>
              <div className="small" style={{ color: tintaEtapa(w.etapa), fontWeight: 600 }}>{w.etapa}{w.semana === semana ? " · hoy" : ""}</div>
              <ul>
                {w.productos.map((p) => (
                  <li key={p.id}><span>{PROD[p.id].nombre.replace("Línea ", "")}</span><span className="mono">{cant(p.id, p.dosis * litros)}</span></li>
                ))}
              </ul>
            </button>
          ))}
        </div>
        <p className="muted tiny" style={{ marginTop: 10 }}>Las cantidades son para {litros} L de riego por semana. Dosis de ejemplo: reemplazar por la tabla oficial de Holistic.</p>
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
