"use client";

// Carrito del growshop: usa el carrito del store, muestra el total con precios
// de ejemplo y los Holistic Points que suma (1 punto cada $ 12.000).

import { useState } from "react";
import { Modal } from "@/components/ui";
import { PROD } from "@/lib/data";
import { CANALES, PUNTOS_CADA, puntosPor, tamTxt, type Canal } from "@/lib/data/marca";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import s from "./marca.module.css";

export default function Carrito({ onPagar }: { onPagar: (canal: Canal, socio: number) => void }) {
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

  return (
    <div className="card hl">
      <div className="card-head">
        <h2>Tu carrito</h2>
        <span className="pill">{unidades} {unidades === 1 ? "envase" : "envases"}</span>
      </div>

      {carrito.length === 0 ? (
        <div className="empty small">Todavía está vacío. Tocá <b>Comprá lo que te falta</b> y la calculadora lo arma sola.</div>
      ) : (
        <div>
          {carrito.map((it, i) => (
            <div key={`${it.prodId}-${it.tam}`} className={s.cartItem}>
              <span className={s.dot} style={{ background: PROD[it.prodId]?.color ?? "var(--muted)" }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{PROD[it.prodId]?.nombre ?? it.prodId} · {tamTxt(it.prodId, it.tam)}</div>
                <div className="row tiny muted" style={{ gap: 6 }}>
                  <span>{it.unidades} × {money(it.precio)}</span>
                  <button type="button" className={s.mini} onClick={() => agregarAlCarrito([{ ...it, unidades: 1 }])} aria-label="Sumar uno">+1</button>
                  <button type="button" className={s.mini} onClick={() => quitarDelCarrito(i)} aria-label="Quitar">Quitar</button>
                </div>
              </div>
              <span className="mono">{money(it.precio * it.unidades)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="divider" />
      <div className="row between small"><span className="muted">Envío</span><span className="ok-text">Gratis en 24 h a todo el país</span></div>
      <div className="row between" style={{ alignItems: "flex-end", marginTop: 6 }}>
        <span className="muted small">Total</span>
        <span className={s.total}>{money(total)}</span>
      </div>
      <div className="muted tiny" style={{ textAlign: "right" }}>Precios de ejemplo · hasta 6 cuotas con MercadoPago</div>

      <div className={s.pts} style={{ marginTop: 12 }}>
        <b>+{puntos}</b>
        <div className="small" style={{ lineHeight: 1.3 }}>
          Holistic Points con esta compra
          <div className="tiny" style={{ color: "var(--muted)" }}>1 punto cada {money(PUNTOS_CADA)}{total > 0 ? ` · te faltan ${money(faltaProximo)} para el próximo` : ""}</div>
        </div>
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
    </div>
  );
}
