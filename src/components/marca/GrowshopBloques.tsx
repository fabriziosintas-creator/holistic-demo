"use client";

// Bloques del growshop: recompra, suscripción, stock único, compras a
// proveedores, diagnóstico por foto, kits, mayoristas, reseñas y puntos.

import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { Bandera } from "@/components/carrera";
import { Odometro } from "@/components/marca2/Instrumentos";
import { Bar, IdeaTag, Kpi, Pill, Toggle } from "@/components/ui";
import { GEN, PROD, planNutricion, presentacionesPara, totalPorProducto, type Etapa, type TipoCultivo } from "@/lib/data";
import {
  CANALES, CLIENTES_RECOMPRA, DESCUENTO_KIT, ETAPA_COLOR, DIAGNOSTICOS, KITS, LINEAS, LINEA_INFO, PEDIDOS_MAYORISTAS, PUNTOS_CADA, RESENAS, TIPOS, TRAMOS,
  fechaFin, nombreSocio, puntosPor, tamTxt, type Canal, type LineaNutri, type PerfilKit, type Sintoma, type Sku,
} from "@/lib/data/marca";
import { HOY, dias, fechaDiaMes, fmt, money, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import { codigoSku } from "./codigos";
import { FotoCosecha, HojaFoto } from "./Visuales";
import g from "./growshop.module.css";
import s from "./marca.module.css";

const canalNombre = (c: Canal) => CANALES.find((x) => x.id === c)!.nombre;

/* =========================================================================
   Recompra automática
   ========================================================================= */

export function Recompra() {
  const { toast, agregarAlCarrito } = useStore();
  const [enviados, setEnviados] = useState<Record<number, boolean>>({});
  const [auto, setAuto] = useState(true);
  const filas = CLIENTES_RECOMPRA.map((c) => ({ ...c, fin: fechaFin(c), quedan: dias(fechaFin(c)), consumo: c.dosis * c.litros })).sort((a, b) => a.quedan - b.quedan);
  const [sel, setSel] = useState(filas[0].socio);
  const f = filas.find((x) => x.socio === sel) ?? filas[0];
  const precio = PROD[f.prodId].presentaciones.find((p) => p.tam === f.tam)?.precio ?? 0;
  const poco = filas.filter((x) => x.quedan <= 10).length;

  const mandar = (n: number) => {
    const c = filas.find((x) => x.socio === n)!;
    setEnviados((e) => ({ ...e, [n]: true }));
    toast(`Link de pago enviado por WhatsApp a ${nombreSocio(n)}: ${PROD[c.prodId].nombre} ${tamTxt(c.prodId, c.tam)}`);
  };

  return (
    <section className={`etq ${g.bloque}`}>
      <div className="card-head">
        <h2>Recompra automática</h2>
        <IdeaTag>Recompra automática</IdeaTag>
      </div>
      <p className="muted small">Con lo que compró y su dosis, el sistema calcula cuándo se le termina el envase y le manda el link de pago antes. {poco} clientes se quedan sin producto en los próximos 10 días.</p>
      <div className={s.cmpGrid}>
        <div className="tablewrap">
          <table>
            <thead><tr><th>Cliente</th><th>Último envase</th><th>Se termina</th><th>Estado</th></tr></thead>
            <tbody>
              {filas.map((c) => (
                <tr key={c.socio} className={`click ${sel === c.socio ? "sel" : ""}`} onClick={() => setSel(c.socio)}>
                  <td>{nombreSocio(c.socio)}<div className="tiny muted">{canalNombre(c.canal)} · {fechaDiaMes(c.compra)}</div></td>
                  <td>{PROD[c.prodId].nombre} {tamTxt(c.prodId, c.tam)}<div className="tiny muted">usa <span className="mono">{fmt(c.consumo, 1)} {PROD[c.prodId].unidad}</span> por semana · <span className={g.sku}>{codigoSku(c.prodId, c.tam)}</span></div></td>
                  <td>{fechaDiaMes(c.fin)}<div className="tiny muted">en {c.quedan} días</div></td>
                  <td>
                    <div className="row nowrap" style={{ gap: 6 }}>
                      {enviados[c.socio] ? <Pill tone="info">Link enviado</Pill> : c.quedan <= 7 ? <Pill tone="crit">Le queda poco</Pill> : c.quedan <= 14 ? <Pill tone="warn">Pronto</Pill> : <Pill tone="ok">Le alcanza</Pill>}
                      {!enviados[c.socio] && c.quedan <= 14 && <button type="button" className={s.mini} onClick={(e) => { e.stopPropagation(); mandar(c.socio); }}>Mandar link</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="stack">
          <div className={s.phone}>
            <div className={s.phoneHead}><span className={s.dot} />WhatsApp a {nombreSocio(f.socio)}</div>
            <div className={s.bubble}>
              {`Hola ${nombreSocio(f.socio).split(" ")[0]}, te queda poco ${PROD[f.prodId].nombre.replace(/^(Pro|Race|Elite) /, "")}: según tu dosis (${fmt(f.dosis, 2)} ${PROD[f.prodId].unidad}/L en ${f.litros} L por semana) se termina el ${fechaDiaMes(f.fin)}.\n\nPara no cortar el plan, reponé acá: `}
              <a href="#calculadora">mpago.la/holistic-ejemplo</a>
              {`\n${PROD[f.prodId].nombre} ${tamTxt(f.prodId, f.tam)} · ${money(precio)} · envío gratis en 24 h`}
              <small>{fechaDiaMes(sumarDias(f.fin, -7) < HOY ? HOY : sumarDias(f.fin, -7))} · 10:00</small>
            </div>
          </div>
          <div className="row">
            <button type="button" className="btn green sm" onClick={() => mandar(f.socio)} disabled={enviados[f.socio]}>{enviados[f.socio] ? "Enviado" : "Mandar ahora"}</button>
            <button type="button" className="btn ghost sm" onClick={() => { agregarAlCarrito([{ prodId: f.prodId, tam: f.tam, precio, unidades: 1 }]); toast("Reposición agregada al carrito"); }}>Agregar al carrito</button>
          </div>
          <div className="toggle small">
            <span>Mandar solo, 7 días antes de que se termine</span>
            <Toggle on={auto} onClick={() => { setAuto(!auto); toast(auto ? "Recompra automática en pausa" : "Recompra automática activada"); }} label="Recompra automática" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   Suscripción (growshop: "de nutrientes"; fertilizantes: "por ciclo")
   ========================================================================= */

export function Suscripcion({ modo }: { modo: "cliente" | "marca" }) {
  const { toast } = useStore();
  const [linea, setLinea] = useState<LineaNutri>("Race");
  const [tipo, setTipo] = useState<TipoCultivo>("fotoperiodica");
  const [litros, setLitros] = useState(20);
  const [pago, setPago] = useState<"mensual" | "ciclo">("ciclo");
  const [abonados, setAbonados] = useState(148);
  const [activa, setActiva] = useState(false);
  const desc = pago === "ciclo" ? 0.15 : 0.1;

  const plan = planNutricion(linea, tipo);
  const etapas: { etapa: Etapa; desde: number; semanas: number; items: { id: string; tam: number; unidades: number; precio: number }[]; precio: number }[] = [];
  for (const w of plan) {
    const ult = etapas[etapas.length - 1];
    if (ult && ult.etapa === w.etapa) ult.semanas++;
    else etapas.push({ etapa: w.etapa, desde: w.semana, semanas: 1, items: [], precio: 0 });
  }
  for (const e of etapas) {
    const tot = totalPorProducto(plan.slice(e.desde - 1, e.desde - 1 + e.semanas), litros);
    e.items = Object.entries(tot).flatMap(([id, q]) => presentacionesPara(id, q).map((p) => ({ id, tam: p.tam, unidades: p.unidades, precio: p.precio })));
    e.precio = e.items.reduce((a, i) => a + i.precio * i.unidades, 0);
  }
  const lista = etapas.reduce((a, e) => a + e.precio, 0);
  const conDesc = Math.round(lista * (1 - desc));
  const meses = Math.max(1, Math.round((plan.length * 7) / 30));
  const mrr = Math.round((abonados * conDesc) / meses);

  const activar = () => {
    if (modo === "marca") {
      setAbonados((a) => a + 1);
      toast(`Nuevo abono por ciclo: ${etapas.length} cajas, ahorra ${money(lista - conDesc)}`);
    } else {
      setActiva(true);
      toast(`Suscripción activa: ${etapas.length} cajas, la primera sale hoy. Ahorrás ${money(lista - conDesc)}`);
    }
  };

  return (
    <div className="card">
      <div className="card-head">
        <h2>{modo === "marca" ? "Suscripción por ciclo" : "Suscripción de nutrientes"}</h2>
        <IdeaTag>{modo === "marca" ? "Suscripción por ciclo" : "Suscripción de nutrientes"}</IdeaTag>
      </div>
      {modo === "marca" && (
        <div className={`grid g3 ${s.fit}`} style={{ marginBottom: 12 }}>
          <Kpi lab="Abonados activos" val={abonados} sub="+12 este mes" tone="ok" />
          <Kpi lab="Ingreso recurrente" val={`$ ${fmt(mrr / 1e6, 1)} M`} sub="por mes, de ejemplo" />
          <Kpi lab="Siguen al 3.er ciclo" val="82%" sub="no se van a otra marca" />
        </div>
      )}
      <div className="stack">
        <div className="row" style={{ gap: 6 }}>
          {LINEAS.map((l) => <button key={l} type="button" className={`chip ${linea === l ? "on" : ""}`} onClick={() => setLinea(l)}><span className={s.dot} style={{ background: LINEA_INFO[l].color, marginRight: 6 }} />{l}</button>)}
          <span className="muted">·</span>
          {TIPOS.map((t) => <button key={t.id} type="button" className={`chip ${tipo === t.id ? "on" : ""}`} onClick={() => setTipo(t.id)}>{t.nombre}</button>)}
        </div>
        <div className={`grid g2 ${s.fit}`}>
          <div>
            <label htmlFor={`lt-${modo}`}>Riego por semana: <b style={{ color: "var(--fg)" }}>{litros} L</b></label>
            <input id={`lt-${modo}`} type="range" min={5} max={120} step={5} value={litros} onChange={(e) => setLitros(+e.target.value)} />
          </div>
          <div>
            <label>Forma de pago</label>
            <div className="chips">
              <button type="button" className={`chip ${pago === "mensual" ? "on" : ""}`} onClick={() => setPago("mensual")}>Mes a mes · 10% off</button>
              <button type="button" className={`chip ${pago === "ciclo" ? "on" : ""}`} onClick={() => setPago("ciclo")}>Ciclo completo · 15% off</button>
            </div>
          </div>
        </div>
        <div className="stack tight">
          {etapas.map((e, i) => {
            const sale = i === 0 ? HOY : sumarDias(HOY, (e.desde - 1) * 7 - 3);
            return (
              <div key={e.etapa} className="row nowrap small" style={{ borderLeft: `3px solid ${ETAPA_COLOR[e.etapa]}`, paddingLeft: 10, alignItems: "flex-start" }}>
                <div style={{ minWidth: 92 }}><b>Caja {i + 1}</b><div className="tiny muted">sale {fechaDiaMes(sale)}</div></div>
                <div style={{ flex: 1, minWidth: 0 }}>{e.etapa} · {e.semanas} {e.semanas === 1 ? "semana" : "semanas"}<div className="tiny muted">{e.items.map((it) => `${it.unidades > 1 ? it.unidades + " × " : ""}${PROD[it.id].nombre} ${tamTxt(it.id, it.tam)}`).join(", ")}</div></div>
                <span className="mono">{money(e.precio * (1 - desc))}</span>
              </div>
            );
          })}
        </div>
        <div className="row between" style={{ borderTop: "1px solid var(--line)", paddingTop: 10 }}>
          <div>
            <div className="small muted"><s>{money(lista)}</s> precio de lista</div>
            <div className={s.bigNum}>{money(conDesc)}</div>
            <div className="tiny ok-text">Ahorra {money(lista - conDesc)} ({Math.round(desc * 100)}%) · precios de ejemplo</div>
          </div>
          <button type="button" className="btn green" onClick={activar} disabled={modo === "cliente" && activa}>{modo === "marca" ? "Sumar abono de ejemplo" : activa ? "Suscripción activa" : "Suscribirme"}</button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   Stock único en todos los canales
   ========================================================================= */

type Filtro = "top" | "Pro" | "Elite" | "Race" | "Complementos" | "Accesorios";

export function StockUnico({ skus, ventas, ultimo, onVender }: { skus: Sku[]; ventas: Record<Canal, number>; ultimo: { id: string; n: number; canal: Canal } | null; onVender: (id: string, canal: Canal) => void }) {
  const [filtro, setFiltro] = useState<Filtro>("top");
  const lista = filtro === "top" ? [...skus].sort((a, b) => b.ventasSemana - a.ventasSemana).slice(0, 8) : skus.filter((x) => x.linea === filtro);
  const u = ultimo ? skus.find((x) => x.id === ultimo.id) : undefined;
  const codigo = (x: Sku) => (x.prodId && x.tam ? codigoSku(x.prodId, x.tam) : `HL-ACC-${x.id.replace("acc-", "").slice(0, 4).toUpperCase()}`);
  return (
    <section className={`etq ${g.bloque}`}>
      <div className="card-head">
        <h2>Stock único en todos los canales</h2>
        <IdeaTag>Stock único en todos los canales</IdeaTag>
      </div>
      {/* Los cuatro canales venden del mismo inventario: cada caja cuenta las unidades de hoy */}
      <div className={g.canales} role="list" aria-label="Ventas de hoy por canal">
        {CANALES.map((c) => {
          const vendio = ultimo?.canal === c.id;
          return (
            <div key={c.id} role="listitem" className={`${g.canal} ${vendio ? (ultimo!.n % 2 ? g.canalVenta1 : g.canalVenta2) : ""}`} style={{ "--c": c.color } as CSSProperties}>
              <span className="rotulo">{c.nombre}</span>
              <span className="numero"><Odometro valor={ventas[c.id]} /></span>
              <span className={g.canalPie}>{vendio ? "vendió recién" : "unidades hoy"}</span>
            </div>
          );
        })}
      </div>
      <div className="chips" style={{ marginBottom: 10 }}>
        {(["top", "Pro", "Elite", "Race", "Complementos", "Accesorios"] as Filtro[]).map((f) => (
          <button key={f} type="button" className={`chip ${filtro === f ? "on" : ""}`} onClick={() => setFiltro(f)}>{f === "top" ? "Más vendidos" : f}</button>
        ))}
      </div>
      {u && ultimo && (
        <div className="alert ok" style={{ marginBottom: 10 }}>
          <div><b>Venta en {canalNombre(ultimo.canal)}: 1 × {u.nombre}</b><span>Web, MercadoLibre, Local y WhatsApp ya muestran {u.stock} {u.stock === 1 ? "unidad" : "unidades"}. Nadie vende lo que no hay.</span></div>
        </div>
      )}
      <div className="tablewrap">
        <table>
          <thead>
            <tr><th>Producto</th><th>Inventario único</th>{CANALES.map((c) => <th key={c.id}><span className={g.rayaFila} style={{ "--c": c.color } as CSSProperties} />{c.nombre}</th>)}</tr>
          </thead>
          <tbody>
            {lista.map((x) => (
              <tr key={x.id + (ultimo?.id === x.id ? `-${ultimo.n}` : "")} className={ultimo?.id === x.id ? s.flash : undefined}>
                <td>
                  <span className={g.rayaFila} style={{ "--c": x.color } as CSSProperties} />{x.nombre}
                  <div className="tiny muted"><span className={g.sku}>{codigo(x)}</span> · <span className="mono">{money(x.precio)}</span></div>
                </td>
                <td><b className="mono" style={{ color: x.stock <= 3 ? "var(--crit)" : x.stock <= 6 ? "var(--warn)" : undefined }}>{x.stock}</b> u.</td>
                {CANALES.map((c) => (
                  <td key={c.id}>
                    <div className={s.chCell}>
                      <span className="mono">{x.stock}</span>
                      <button type="button" className={s.mini} disabled={x.stock <= 0} onClick={() => onVender(x.id, c.id)} title={`Simular una venta en ${c.nombre}`}>Vender 1</button>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted tiny" style={{ marginTop: 8 }}>Tocá &quot;Vender 1&quot; en cualquier canal: el inventario es uno solo y baja en los cuatro al mismo tiempo. Stock y precios de ejemplo.</p>
    </section>
  );
}

/* =========================================================================
   Compras a proveedores sugeridas
   ========================================================================= */

export function Proveedores({ skus, onRecibir }: { skus: Sku[]; onRecibir: (items: { id: string; unidades: number }[]) => void }) {
  const { toast } = useStore();
  const [ordenes, setOrdenes] = useState<Record<string, string>>({});
  const sug = skus
    .map((x) => {
      const porDia = x.ventasSemana / 7;
      const diasStock = porDia ? x.stock / porDia : 99;
      const pedir = Math.max(0, Math.ceil(porDia * (x.entregaDias + 14)) - x.stock);
      return { ...x, diasStock, pedir, urgente: diasStock < x.entregaDias + 2 };
    })
    .filter((x) => x.pedir > 0)
    .sort((a, b) => a.diasStock - b.diasStock);
  const porProv = [...new Set(sug.map((x) => x.proveedor))].map((p) => ({ prov: p, items: sug.filter((x) => x.proveedor === p) }));

  const generar = (prov: string, items: typeof sug) => {
    const id = `OC-${2400 + Object.keys(ordenes).length + 1}`;
    setOrdenes((o) => ({ ...o, [prov]: id }));
    toast(`Orden ${id} enviada a ${prov}: ${items.reduce((a, i) => a + i.pedir, 0)} unidades`);
  };

  return (
    <div className="card">
      <div className="card-head">
        <h2>Compras a proveedores sugeridas</h2>
        <IdeaTag>Compras a proveedores sugeridas</IdeaTag>
      </div>
      <p className="muted small">Qué y cuánto reponer según lo que se vende por semana y lo que tarda cada proveedor, para cubrir la entrega más 2 semanas.</p>
      <div className="stack">
        {porProv.map(({ prov, items }) => (
          <div key={prov} className="card flat">
            <div className="row between" style={{ marginBottom: 6 }}>
              <div><b>{prov}</b> <span className="muted small">· entrega en {items[0].entregaDias} días</span></div>
              {ordenes[prov] ? (
                <div className="row" style={{ gap: 6 }}>
                  <Pill tone="info"><span className="mono">{ordenes[prov]}</span> en camino</Pill>
                  <button type="button" className="btn ghost sm" onClick={() => { onRecibir(items.map((i) => ({ id: i.id, unidades: i.pedir }))); setOrdenes((o) => { const n = { ...o }; delete n[prov]; return n; }); toast(`Mercadería de ${prov} recibida: el stock subió en los 4 canales`); }}>Recibir</button>
                </div>
              ) : (
                <button type="button" className="btn sm" onClick={() => generar(prov, items)}>Generar orden</button>
              )}
            </div>
            <div className="stack tight">
              {items.slice(0, 5).map((i) => (
                <div key={i.id} className="row between small nowrap">
                  <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{i.nombre}</span>
                  <span className="row nowrap" style={{ gap: 8 }}>
                    <span className={i.urgente ? "crit-text tiny" : "muted tiny"}>{i.stock} u. · {Math.round(i.diasStock)} días</span>
                    <b className="mono">+{i.pedir}</b>
                  </span>
                </div>
              ))}
              {items.length > 5 && <div className="tiny muted">y {items.length - 5} productos más</div>}
            </div>
          </div>
        ))}
        {!porProv.length && <div className="empty small">Todo el stock cubre la entrega de cada proveedor.</div>}
      </div>
    </div>
  );
}

/* =========================================================================
   Diagnóstico por foto que vende
   ========================================================================= */

const SINTOMAS: Sintoma[] = ["nitrogeno", "exceso", "calmag", "sana"];
const CORTO: Record<Sintoma, string> = { nitrogeno: "Amarillas", exceso: "Quemadas", calmag: "Óxido", sana: "Sana" };

export function Diagnostico() {
  const { agregarAlCarrito, toast } = useStore();
  const [sel, setSel] = useState<Sintoma>("nitrogeno");
  const [foto, setFoto] = useState<string | null>(null);
  const [analizando, setAnalizando] = useState(false);
  const urlRef = useRef<string | null>(null);
  const d = DIAGNOSTICOS[sel];
  const pres = PROD[d.prodId].presentaciones.find((p) => p.tam === d.tam)!;

  const analizar = (x: Sintoma, conFoto: string | null) => {
    setSel(x);
    setFoto(conFoto);
    setAnalizando(true);
    setTimeout(() => setAnalizando(false), 1300);
  };

  const subir = (file: File | undefined) => {
    if (!file) return;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const url = URL.createObjectURL(file);
    urlRef.current = url;
    analizar("nitrogeno", url);
  };

  return (
    <div className="card">
      <div className="card-head">
        <h2>Diagnóstico por foto</h2>
        <IdeaTag>Diagnóstico por foto que vende</IdeaTag>
      </div>
      <div className={`grid g2 ${s.fit}`}>
        <div className="stack">
          <div className={analizando ? s.scan : undefined}>
            {foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={foto} alt="Foto subida por el cliente" style={{ width: "100%", borderRadius: 6, display: "block", aspectRatio: "6 / 5", objectFit: "cover" }} />
            ) : (
              <HojaFoto sintoma={sel} className="" />
            )}
          </div>
          <div className={s.thumbs}>
            {SINTOMAS.map((x) => (
              <button key={x} type="button" className={`${s.thumb} ${sel === x && !foto ? s.on : ""}`} onClick={() => analizar(x, null)}>
                <HojaFoto sintoma={x} />
                {CORTO[x]}
              </button>
            ))}
          </div>
          <label className={s.upload}>
            <input type="file" accept="image/*" onChange={(e) => subir(e.target.files?.[0])} />
            Subí una foto de tu planta
          </label>
        </div>
        <div className="stack">
          {analizando ? (
            <div className="empty"><span className={s.spin} /> Analizando la foto…</div>
          ) : (
            <>
              <div>
                <div className="tiny muted">Lo que ve la IA · {d.foto}</div>
                <h3 style={{ margin: "2px 0 6px" }}>{d.hallazgo}</h3>
                <div className="row small" style={{ gap: 8 }}>
                  <span className="muted">Confianza</span>
                  <Bar value={d.confianza} color={d.confianza >= 85 ? "var(--ok)" : "var(--warn)"} width={120} />
                  <b className="mono">{d.confianza}%</b>
                </div>
              </div>
              <p className="small">{d.accion}</p>
              <div className="card flat">
                <div className="tiny muted">Producto recomendado</div>
                <div className="row between">
                  <b><span className={s.dot} style={{ background: PROD[d.prodId].color, marginRight: 6 }} />{PROD[d.prodId].nombre} {tamTxt(d.prodId, d.tam)}</b>
                  <span className="mono">{money(pres.precio)}</span>
                </div>
                <button type="button" className="btn green sm mt" onClick={() => { agregarAlCarrito([{ prodId: d.prodId, tam: d.tam, precio: pres.precio, unidades: 1 }]); toast(`${PROD[d.prodId].nombre} agregado al carrito`); }}>Agregar al carrito</button>
              </div>
              <p className="muted tiny">Resultado de ejemplo. Si la confianza baja de 80%, la foto pasa al ingeniero agrónomo.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   Kits armados por la IA
   ========================================================================= */

export function Kits() {
  const { agregarAlCarrito, toast } = useStore();
  const [perfil, setPerfil] = useState<PerfilKit>("indoor");
  const [plantas, setPlantas] = useState(4);
  const k = KITS[perfil];
  const tot = totalPorProducto(planNutricion(k.linea, k.tipo), plantas * k.litrosPlanta);
  const items = Object.entries(tot).flatMap(([id, q]) => presentacionesPara(id, q).map((p) => ({ prodId: id, tam: p.tam, precio: p.precio, unidades: p.unidades })));
  const lista = items.reduce((a, i) => a + i.precio * i.unidades, 0);
  const kit = Math.round(lista * (1 - DESCUENTO_KIT));
  return (
    <div className="card">
      <div className="card-head">
        <h2>Kits armados por la IA</h2>
        <IdeaTag>Kits armados por la IA</IdeaTag>
      </div>
      <div className="stack">
        <div className="chips">
          {(Object.keys(KITS) as PerfilKit[]).map((p) => <button key={p} type="button" className={`chip ${perfil === p ? "on" : ""}`} onClick={() => setPerfil(p)}>{KITS[p].nombre}</button>)}
        </div>
        <div className="alert info"><div><b>Por qué este kit</b><span>{k.motivo}. Línea {k.linea}, {TIPOS.find((t) => t.id === k.tipo)?.nombre.toLowerCase()}.</span></div></div>
        <div>
          <label htmlFor="kit-pl">Plantas: <b style={{ color: "var(--fg)" }}>{plantas}</b></label>
          <input id="kit-pl" type="range" min={1} max={12} value={plantas} onChange={(e) => setPlantas(+e.target.value)} />
        </div>
        <div className="stack tight">
          {items.map((i) => (
            <div key={i.prodId + i.tam} className="row between small nowrap">
              <span><span className={s.dot} style={{ background: PROD[i.prodId].color, marginRight: 6 }} />{i.unidades} × {PROD[i.prodId].nombre} {tamTxt(i.prodId, i.tam)}</span>
              <span className="mono muted">{money(i.precio * i.unidades)}</span>
            </div>
          ))}
        </div>
        <div className="row between" style={{ borderTop: "1px solid var(--line)", paddingTop: 10 }}>
          <div>
            <div className="small muted"><s>{money(lista)}</s></div>
            <div className={s.bigNum}>{money(kit)}</div>
            <div className="tiny ok-text">Precio de kit: {Math.round(DESCUENTO_KIT * 100)}% menos · de ejemplo</div>
          </div>
          <button type="button" className="btn green" onClick={() => { agregarAlCarrito(items.map((i) => ({ ...i, precio: Math.round(i.precio * (1 - DESCUENTO_KIT)) }))); toast(`Kit ${k.nombre} para ${plantas} plantas agregado al carrito`); }}>Agregar kit</button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   Mayoristas y revendedores
   ========================================================================= */

export function Mayoristas() {
  const { toast } = useStore();
  const paso = { Preparando: 1, Despachado: 2, Entregado: 3 } as const;
  return (
    <div className="card">
      <div className="card-head">
        <h2>Mayoristas y revendedores</h2>
        <IdeaTag>Mayoristas y revendedores</IdeaTag>
      </div>
      <p className="muted small">Portal propio para los growshops que revenden Holistic: lista de precios por volumen, pedidos y seguimiento.</p>
      <div className={`grid g4 ${s.fit}`} style={{ marginBottom: 12 }}>
        {TRAMOS.map((t) => (
          <div key={t.nombre} className={s.ideaVis} style={{ textAlign: "center" }}>
            <div className="tiny muted">{t.min}+ u.</div>
            <b>{t.desc ? `−${Math.round(t.desc * 100)}%` : "Lista"}</b>
            <div className="tiny muted">{t.nombre}</div>
          </div>
        ))}
      </div>
      <div className="stack tight">
        {PEDIDOS_MAYORISTAS.map((p) => (
          <div key={p.id} className="card flat" style={{ padding: 10 }}>
            <div className="row between small">
              <span><b className="mono">{p.id}</b> · {p.local}</span>
              <span className="mono">{money(p.total)}</span>
            </div>
            <div className="row between tiny muted" style={{ margin: "4px 0" }}>
              <span>{p.unidades} unidades · {fechaDiaMes(p.fecha)}</span>
              <span>{p.estado}</span>
            </div>
            {/* Despachado = bandera azul (en camino); entregado = bandera a cuadros */}
            <div className={g.trackB}>
              {[1, 2, 3].map((i) => <i key={i} className={i <= paso[p.estado] ? g.on : ""} />)}
              {p.estado === "Entregado" ? (
                <span role="img" aria-label="Bandera a cuadros: entregado" style={{ lineHeight: 0 }}><Bandera tipo="cuadros" size={15} /></span>
              ) : p.estado === "Despachado" ? (
                <span role="img" aria-label="Bandera azul: en camino" style={{ lineHeight: 0 }}><Bandera tipo="azul" size={15} /></span>
              ) : <span style={{ width: 15 }} />}
            </div>
          </div>
        ))}
      </div>
      <div className="row mt">
        <button type="button" className="btn ghost sm" onClick={() => toast("Pedido PM-3322 armado: lo mismo que el mes pasado para Local aliado Palermo")}>Repetir el último pedido</button>
        <Link href="/fertilizantes" className="small muted">Programa de aliados →</Link>
      </div>
    </div>
  );
}

/* =========================================================================
   Reseñas con fotos de cosecha
   ========================================================================= */

export function Resenas() {
  const { toast } = useStore();
  const [publicadas, setPublicadas] = useState<Record<number, boolean>>({ 1117: true });
  return (
    <div className="card">
      <div className="card-head">
        <h2>Reseñas con fotos de cosecha</h2>
        <div className="row"><span className="small muted"><span className={s.stars}>★★★★★</span> 4,8 · 126 reseñas con foto</span><IdeaTag>Reseñas con fotos de cosecha</IdeaTag></div>
      </div>
      <div className={`grid g4 ${s.fit}`}>
        {RESENAS.map((r) => (
          <div key={r.socio} className="card flat" style={{ padding: 10 }}>
            <div className={s.photo}>
              <FotoCosecha color={GEN[r.gen].color} semilla={r.socio} />
              <span className={s.photoTag}>{GEN[r.gen].nombre}</span>
            </div>
            <div className="row between" style={{ marginTop: 8 }}>
              <span className={s.stars}>{"★".repeat(r.estrellas)}<span style={{ color: "var(--line-2)" }}>{"★".repeat(5 - r.estrellas)}</span></span>
              <span className="tiny muted">Línea {r.linea}</span>
            </div>
            <p className="small" style={{ margin: "6px 0" }}>&ldquo;{r.texto}&rdquo;</p>
            <div className="tiny muted">{nombreSocio(r.socio)} · {r.rinde} g por planta · {r.semanas} semanas</div>
            <div className="toggle small" style={{ marginTop: 6 }}>
              <span>{publicadas[r.socio] ? "Publicada en redes" : "Publicar en redes"}</span>
              <Toggle on={!!publicadas[r.socio]} onClick={() => { setPublicadas((p) => ({ ...p, [r.socio]: !p[r.socio] })); if (!publicadas[r.socio]) toast(`Reseña de ${nombreSocio(r.socio)} lista para Instagram, con su permiso`); }} label="Publicar reseña" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================================
   Holistic Points sin fricción
   ========================================================================= */

const CANJES = [
  { puntos: 100, desc: 5 },
  { puntos: 250, desc: 10 },
  { puntos: 500, desc: 20 },
  { puntos: 800, desc: 30 },
  { puntos: 1200, desc: 40 },
];

export function Puntos() {
  const { socios, sumarPuntos, toast } = useStore();
  const clientes = socios.filter((x) => x.destacado);
  const [canal, setCanal] = useState<Canal>("ml");
  const [cli, setCli] = useState(1041);
  const [monto, setMonto] = useState(54000);
  const [movs, setMovs] = useState<{ id: number; canal: Canal; cli: number; monto: number; pts: number }[]>([
    { id: 3, canal: "local", cli: 1023, monto: 38900, pts: 3 },
    { id: 2, canal: "wa", cli: 1102, monto: 72000, pts: 6 },
    { id: 1, canal: "web", cli: 1090, monto: 29500, pts: 2 },
  ]);
  const c = socios.find((x) => x.n === cli);
  const pts = puntosPor(monto);

  const registrar = () => {
    if (pts <= 0) {
      toast(`Las compras de menos de ${money(PUNTOS_CADA)} no suman puntos`);
      return;
    }
    sumarPuntos(cli, pts, `compra de ${money(monto)} por ${canalNombre(canal)}, sin códigos`);
    setMovs((m) => [{ id: Date.now(), canal, cli, monto, pts }, ...m].slice(0, 5));
  };

  return (
    <div className="card">
      <div className="card-head">
        <h2>Holistic Points sin fricción</h2>
        <IdeaTag>Holistic Points sin fricción</IdeaTag>
      </div>
      <p className="muted small">Los puntos se suman solos en todos los canales con el DNI o el teléfono. Nadie carga códigos.</p>
      <div className="stack">
        <div className="chips">
          {CANALES.map((x) => <button key={x.id} type="button" className={`chip ${canal === x.id ? "on" : ""}`} onClick={() => setCanal(x.id)}>{x.nombre}</button>)}
        </div>
        <div className={`grid g2 ${s.fit}`}>
          <div>
            <label htmlFor="pt-cli">Cliente</label>
            <select id="pt-cli" value={cli} onChange={(e) => setCli(+e.target.value)}>
              {clientes.map((x) => <option key={x.n} value={x.n}>{x.nombre}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="pt-monto">Monto de la compra</label>
            <input id="pt-monto" type="number" min={0} step={1000} value={monto} onChange={(e) => setMonto(Math.max(0, +e.target.value || 0))} />
          </div>
        </div>
        <div className="row between small">
          <span className="muted">Identificado por teléfono {c?.telefono} · DNI {c?.dni}</span>
          <span>Saldo: <b style={{ color: "var(--violeta)" }}>{c?.puntos ?? 0} pts</b></span>
        </div>
        <button type="button" className="btn green" onClick={registrar}>Registrar compra · suma {pts} {pts === 1 ? "punto" : "puntos"}</button>
        <div className="stack tight">
          {movs.map((m) => (
            <div key={m.id} className="row between small nowrap">
              <span><span className={s.dot} style={{ background: CANALES.find((x) => x.id === m.canal)!.color, marginRight: 6 }} />{nombreSocio(m.cli)} · {canalNombre(m.canal)}</span>
              <span className="mono">{money(m.monto)} · <b style={{ color: "var(--violeta)" }}>+{m.pts}</b></span>
            </div>
          ))}
        </div>
        <div>
          <div className="tiny muted" style={{ marginBottom: 4 }}>Canje (de ejemplo): de 5% a 40% de descuento</div>
          <div className="row" style={{ gap: 6 }}>
            {CANJES.map((x) => <span key={x.puntos} className={`pill ${c && c.puntos >= x.puntos ? "violeta" : ""}`}>{x.puntos} pts → {x.desc}%</span>)}
          </div>
        </div>
      </div>
    </div>
  );
}
