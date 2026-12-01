"use client";

// Carrito del growshop: usa el carrito del store, muestra el total con precios
// de ejemplo y los Holistic Points que suma (1 punto cada $ 12.000).
// El carrito es un bidón que se llena por capas: cada producto que falta para
// terminar el ciclo es una capa de su color (las partes de Race son los cuatro
// colores de la marca). Lleno = el ciclo está cubierto hasta la cosecha.

import { useEffect, useId, useState, type CSSProperties } from "react";
import { Bandera } from "@/components/carrera";
import { BarraLiquida, Odometro } from "@/components/marca2/Instrumentos";
import { Modal } from "@/components/ui";
import { PROD } from "@/lib/data";
import { CANALES, PUNTOS_CADA, puntosPor, tamTxt, type Canal } from "@/lib/data/marca";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import { codigoSku } from "./codigos";
import g from "./growshop.module.css";
import s from "./marca.module.css";

export interface Capa {
  id: string;
  color: string;
  /** Parte del ciclo que cubre esta capa (0 a 1). */
  valor: number;
  titulo: string;
}

export interface Ciclo {
  /** De abajo hacia arriba, en el orden en que se usan en el plan. */
  capas: Capa[];
  /** 0 a 1: cuánto de lo que falta para terminar el ciclo ya está en el carrito. */
  cubre: number;
  /** Plata que falta para terminar el ciclo (0: ya tiene todo). */
  falta: number;
  linea: string;
}

const OLA = "M0 4Q12.5 0 25 4T50 4T75 4T100 4T125 4T150 4T175 4T200 4V100H0Z";
const CRESTA = "M0 4Q12.5 0 25 4T50 4T75 4T100 4T125 4T150 4T175 4T200 4";
// El cuerpo del bidón va de y=28 a y=114 (86 de alto), como el cupo de la dispensa.
const FONDO = 114;
const ALTO = 86;

/** Bidón de 20 L con las capas del carrito adentro y las marcas de volumen en la pared. */
function BidonCarrito({ capas, titulo }: { capas: Capa[]; titulo: string }) {
  const clip = `carrito-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [listo, setListo] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setListo(true));
    return () => cancelAnimationFrame(r);
  }, []);
  // Tope de cada capa: la suma de las de abajo más la suya
  const topes = capas.map((_, i) => Math.min(1, capas.slice(0, i + 1).reduce((a, c) => a + c.valor, 0)));
  const pintadas = capas.map((c, i) => ({ c, tope: topes[i], i })).reverse();
  return (
    <span className={g.bidon} role="img" aria-label={titulo}>
      <svg viewBox="0 0 100 120" aria-hidden="true">
        <defs>
          <clipPath id={clip}><rect x="9" y="28" width="82" height="86" rx="13" /></clipPath>
        </defs>
        <path d="M44 27V14a8 8 0 0 1 8-8h18a8 8 0 0 1 8 8v13" fill="none" stroke="var(--line-2)" strokeWidth="5" />
        <rect x="15" y="12" width="20" height="16" rx="3" fill="var(--panel-3)" stroke="var(--line-2)" strokeWidth="1.5" />
        <rect x="9" y="28" width="82" height="86" rx="13" fill="var(--panel)" stroke="var(--line-2)" strokeWidth="1.5" />
        <g clipPath={`url(#${clip})`}>
          {/* Se pintan de la capa más alta a la más baja: cada una tapa la parte de abajo de la anterior */}
          {pintadas.map(({ c, tope, i }) => (
            <g key={c.id} className={g.nivel} style={{ transform: `translateY(${(FONDO - ALTO * (listo ? tope : 0)).toFixed(2)}px)` }}>
              <g className={g.olaCapa} style={{ animationDelay: `-${(i * 0.9).toFixed(1)}s` }}>
                <path d={OLA} fill={c.color} />
                <path d={CRESTA} fill="none" stroke="rgba(251,250,246,.75)" strokeWidth="1" />
              </g>
            </g>
          ))}
        </g>
        {/* Marcas de volumen en la pared, como el bidón real: 5, 10 y 15 L */}
        {[0.25, 0.5, 0.75].map((k) => (
          <g key={k}>
            <line x1="80" x2="88" y1={FONDO - ALTO * k} y2={FONDO - ALTO * k} stroke="var(--fg)" strokeOpacity=".35" strokeWidth="1" />
            <text x="78" y={FONDO - ALTO * k + 2.6} textAnchor="end" fontSize="7" fill="var(--fg)" fillOpacity=".5" fontFamily="var(--f-mono)">{k * 20}</text>
          </g>
        ))}
        <rect x="9" y="28" width="82" height="86" rx="13" fill="none" stroke="var(--fg)" strokeOpacity=".18" strokeWidth="1.5" />
      </svg>
    </span>
  );
}

export default function Carrito({ onPagar, ciclo }: { onPagar: (canal: Canal, socio: number) => void; ciclo?: Ciclo }) {
  const { carrito, quitarDelCarrito, agregarAlCarrito, vaciarCarrito, socios } = useStore();
  const [abierto, setAbierto] = useState(false);
  const [canal, setCanal] = useState<Canal>("web");
  const [cliente, setCliente] = useState(1023);

  const total = carrito.reduce((a, i) => a + i.precio * i.unidades, 0);
  const unidades = carrito.reduce((a, i) => a + i.unidades, 0);
  const puntos = puntosPor(total);
  const faltaProximo = PUNTOS_CADA - (total % PUNTOS_CADA);
  const clientes = socios.filter((x) => x.destacado);
  const elegido = socios.find((x) => x.n === cliente);
  const cubre = Math.round((ciclo?.cubre ?? 0) * 100);
  const completo = !!ciclo && ciclo.cubre >= 0.995;

  return (
    <section id="carrito" className={`etq ${g.carrito}`} aria-labelledby="carrito-titulo">
      <div className={g.carritoHead}>
        <div>
          <span className="rotulo">Precios de ejemplo</span>
          <h2 id="carrito-titulo">Tu carrito</h2>
        </div>
        <span className={g.cuenta}>
          <Odometro valor={unidades} className="numero" />
          <small>{unidades === 1 ? "envase" : "envases"}</small>
        </span>
      </div>

      {ciclo && (
        <div className={g.ciclo}>
          <BidonCarrito
            capas={ciclo.capas}
            titulo={ciclo.falta ? `El carrito cubre el ${cubre}% de lo que te falta para terminar el ciclo` : "Ya tenés todo para terminar el ciclo"}
          />
          <div className={g.cicloTxt}>
            <span className="rotulo">Cubre el ciclo</span>
            <span className="numero"><Odometro valor={cubre} suf="%" /></span>
            {completo ? (
              <span className={g.cicloListo}><Bandera tipo="cuadros" size={16} />{ciclo.falta ? "Ciclo cubierto hasta la cosecha" : "No te falta nada para la cosecha"}</span>
            ) : (
              <p>
                De lo que te falta de Línea {ciclo.linea}: <b>{money(ciclo.falta)}</b>. Cada producto es una capa de su color.
              </p>
            )}
          </div>
        </div>
      )}

      {carrito.length === 0 ? (
        <div className={g.vacio}>Todavía está vacío. Tocá <b>Comprá lo que te falta</b> y la calculadora lo arma sola, o agregá desde la góndola.</div>
      ) : (
        <div className={g.items}>
          {carrito.map((it, i) => (
            <div key={`${it.prodId}-${it.tam}`} className={g.item}>
              <span className={g.raya} style={{ "--c": PROD[it.prodId]?.color ?? "var(--muted)" } as CSSProperties} />
              <div style={{ minWidth: 0 }}>
                <div className={g.itemNom}>{PROD[it.prodId]?.nombre ?? it.prodId} · {tamTxt(it.prodId, it.tam)}</div>
                <div className={g.itemSub}>
                  <span className="mono">{it.unidades} × {money(it.precio)}</span>
                  <span className={g.sku}>{codigoSku(it.prodId, it.tam)}</span>
                </div>
                <div className={g.itemSub} style={{ marginTop: 3 }}>
                  <button type="button" className={s.mini} onClick={() => agregarAlCarrito([{ ...it, unidades: 1 }])} aria-label={`Sumar uno de ${PROD[it.prodId]?.nombre ?? it.prodId}`}>+1</button>
                  <button type="button" className={s.mini} onClick={() => quitarDelCarrito(i)} aria-label={`Quitar ${PROD[it.prodId]?.nombre ?? it.prodId}`}>Quitar</button>
                </div>
              </div>
              <span className="mono">{money(it.precio * it.unidades)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="divider" />
      <div className="row between small"><span className="muted">Envío</span><span>Gratis en 24 h a todo el país</span></div>
      <div className={g.totalFila}>
        <span className="muted small">Total</span>
        <span className="numero"><span className={g.pesos}>$</span><Odometro valor={total} /></span>
      </div>
      <div className="muted tiny" style={{ textAlign: "right" }}>Precios de ejemplo · hasta 6 cuotas con MercadoPago</div>

      <div className={g.puntos}>
        <div className={g.puntosFila}>
          <b>+{puntos}</b>
          <div className="small" style={{ lineHeight: 1.3 }}>
            Holistic Points con esta compra
            <div className="tiny muted">1 punto cada {money(PUNTOS_CADA)}{total > 0 ? ` · te faltan ${money(faltaProximo)} para el próximo` : ""}</div>
          </div>
        </div>
        <BarraLiquida valor={(total % PUNTOS_CADA) / PUNTOS_CADA} color="var(--violeta)" alto={10} titulo={`Hacia el próximo Holistic Point: faltan ${money(faltaProximo)}`} />
      </div>

      <div className="row mt" style={{ gap: 8 }}>
        <button type="button" className="btn green" style={{ flex: 1 }} disabled={!carrito.length} onClick={() => setAbierto(true)}>Pagar con MercadoPago</button>
        {carrito.length > 0 && <button type="button" className="btn ghost" onClick={vaciarCarrito}>Vaciar</button>}
      </div>

      <Modal open={abierto} onClose={() => setAbierto(false)} title="Confirmar la compra">
        <div className="stack">
          <div>
            <label>Canal de la venta</label>
            <div className="chips">
              {CANALES.map((c) => (
                <button key={c.id} type="button" className={`chip ${canal === c.id ? "on" : ""}`} onClick={() => setCanal(c.id)}>{c.nombre}</button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="cli-pago">Cliente (se identifica por teléfono o DNI, sin códigos)</label>
            <select id="cli-pago" value={cliente} onChange={(e) => setCliente(+e.target.value)}>
              {clientes.map((c) => (
                <option key={c.n} value={c.n}>{c.nombre} · tel. {c.telefono}</option>
              ))}
            </select>
          </div>
          <div className="card flat">
            <div className="row between"><span>Total</span><b className="mono">{money(total)}</b></div>
            <div className="row between small"><span className="muted">Holistic Points de {elegido?.nombre}</span><span className="mono">{elegido?.puntos ?? 0} → <b style={{ color: "var(--violeta)" }}>{(elegido?.puntos ?? 0) + puntos}</b></span></div>
            <div className="row between small"><span className="muted">Stock</span><span>Baja en Web, MercadoLibre, Local y WhatsApp</span></div>
          </div>
          <button type="button" className="btn green" onClick={() => { onPagar(canal, cliente); setAbierto(false); }}>Confirmar pago de {money(total)}</button>
          <p className="muted tiny">Simulación: no se cobra nada. En producción abre el checkout de MercadoPago.</p>
        </div>
      </Modal>
    </section>
  );
}
