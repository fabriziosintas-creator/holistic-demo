"use client";

// Growshop Holistic: calculadora de dosis con carrito ★, plan de cultivo,
// recompra, suscripción, stock único, compras, diagnóstico, kits, mayoristas,
// reseñas y Holistic Points. Precios, dosis y stock de ejemplo.

import { useState } from "react";
import Calculadora from "@/components/marca/Calculadora";
import Carrito from "@/components/marca/Carrito";
import { Diagnostico, Kits, Mayoristas, Proveedores, Puntos, Recompra, Resenas, StockUnico, Suscripcion } from "@/components/marca/GrowshopBloques";
import s from "@/components/marca/marca.module.css";
import { Kpi, PageHead } from "@/components/ui";
import { CANALES, CLIENTES_RECOMPRA, SKUS_INICIALES, fechaFin, puntosPor, skuId, type Canal, type Sku } from "@/lib/data/marca";
import { dias, money } from "@/lib/format";
import { useStore } from "@/lib/store";

function Seccion({ num, titulo, children }: { num: string; titulo: string; children: React.ReactNode }) {
  return (
    <section className={s.section}>
      <div className={s.sectionHead}>
        <span className={s.sectionNum}>{num}</span>
        <h2>{titulo}</h2>
      </div>
      {children}
    </section>
  );
}

export default function Growshop() {
  const { carrito, vaciarCarrito, sumarPuntos, toast, socios } = useStore();
  const [skus, setSkus] = useState<Sku[]>(SKUS_INICIALES);
  const [ventas, setVentas] = useState<Record<Canal, number>>({ web: 14, ml: 9, local: 6, wa: 11 });
  const [facturado, setFacturado] = useState(1386000);
  const [ultimo, setUltimo] = useState<{ id: string; n: number; canal: Canal } | null>(null);

  const canalNombre = (c: Canal) => CANALES.find((x) => x.id === c)!.nombre;

  const vender = (id: string, canal: Canal) => {
    const sku = skus.find((x) => x.id === id);
    if (!sku || sku.stock <= 0) return;
    setSkus((l) => l.map((x) => (x.id === id ? { ...x, stock: x.stock - 1 } : x)));
    setVentas((v) => ({ ...v, [canal]: v[canal] + 1 }));
    setFacturado((f) => f + sku.precio);
    setUltimo((u) => ({ id, n: (u?.n ?? 0) + 1, canal }));
    toast(`Venta en ${canalNombre(canal)}: quedan ${sku.stock - 1} de ${sku.nombre} en los 4 canales`);
  };

  const recibir = (items: { id: string; unidades: number }[]) => {
    setSkus((l) => l.map((x) => {
      const it = items.find((i) => i.id === x.id);
      return it ? { ...x, stock: x.stock + it.unidades } : x;
    }));
  };

  const pagar = (canal: Canal, socioN: number) => {
    const total = carrito.reduce((a, i) => a + i.precio * i.unidades, 0);
    const unidades = carrito.reduce((a, i) => a + i.unidades, 0);
    setSkus((l) => l.map((x) => {
      const u = carrito.filter((i) => skuId(i.prodId, i.tam) === x.id).reduce((a, i) => a + i.unidades, 0);
      return u ? { ...x, stock: Math.max(0, x.stock - u) } : x;
    }));
    setVentas((v) => ({ ...v, [canal]: v[canal] + unidades }));
    setFacturado((f) => f + total);
    vaciarCarrito();
    toast(`Pago aprobado por MercadoPago: ${money(total)} por ${canalNombre(canal)}. El stock bajó en los 4 canales`);
    const pts = puntosPor(total);
    const socio = socios.find((x) => x.n === socioN);
    if (pts > 0 && socio) sumarPuntos(socioN, pts, `compra de ${socio.nombre}, sin cargar códigos`);
  };

  const totalCarrito = carrito.reduce((a, i) => a + i.precio * i.unidades, 0);
  const porReponer = CLIENTES_RECOMPRA.filter((c) => dias(fechaFin(c)) <= 10).length;
  const bajos = skus.filter((x) => x.stock <= Math.ceil((x.ventasSemana / 7) * (x.entregaDias + 2))).length;
  const vendidasHoy = Object.values(ventas).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHead
        fase="Marca Holistic · Growshop"
        titulo="El growshop que vende solo"
        lead="El cliente calcula su dosis, arma el carrito en un toque y vuelve solo cuando se le termina el producto. Un solo stock para la web, MercadoLibre, el local y WhatsApp."
      />

      <div className="grid g4">
        <Kpi lab="Ventas de hoy" val={money(facturado)} sub={`${vendidasHoy} unidades en 4 canales`} />
        <Kpi lab="Tu carrito" val={money(totalCarrito)} sub={`suma ${puntosPor(totalCarrito)} Holistic Points`} tone={totalCarrito ? "ok" : undefined} />
        <Kpi lab="Clientes por reponer" val={porReponer} sub="se quedan sin producto en 10 días" tone="warn" />
        <Kpi lab="Productos para pedir" val={bajos} sub="no cubren la entrega del proveedor" tone={bajos ? "crit" : "ok"} />
      </div>

      <Seccion num="01" titulo="Calculadora y carrito">
        <Calculadora carrito={<Carrito onPagar={pagar} />} />
      </Seccion>

      <Seccion num="02" titulo="Clientes que vuelven solos">
        <Recompra />
        <div className="grid g2 mt">
          <Suscripcion modo="cliente" />
          <Puntos />
        </div>
      </Seccion>

      <Seccion num="03" titulo="Stock y abastecimiento">
        <StockUnico skus={skus} ventas={ventas} ultimo={ultimo} onVender={vender} />
        <div className="grid g2 mt">
          <Proveedores skus={skus} onRecibir={recibir} />
          <Mayoristas />
        </div>
      </Seccion>

      <Seccion num="04" titulo="IA y comunidad">
        <div className="grid g2">
          <Diagnostico />
          <Kits />
        </div>
        <div className="mt">
          <Resenas />
        </div>
      </Seccion>
    </>
  );
}
