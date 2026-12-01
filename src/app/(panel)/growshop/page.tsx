"use client";

// Growshop Holistic, "La etiqueta, con volumen": el local. Arriba el tablero
// (ventas por canal, carrito, recompras y faltantes como instrumentos); después
// la góndola con los envases sobre los estantes, la calculadora de dosis con la
// palanca PART 1-4 y el carrito pegado al costado, que se llena como un bidón.
// Más abajo: recompra, suscripción, stock único, compras, diagnóstico, kits,
// mayoristas, reseñas y Holistic Points. Precios, dosis y stock de ejemplo.

import { useState, type CSSProperties, type ReactNode } from "react";
import { Bandera } from "@/components/carrera";
import Calculadora from "@/components/marca/Calculadora";
import { Gondola } from "@/components/marca/Gondola";
import { Diagnostico, Kits, Mayoristas, Proveedores, Puntos, Recompra, Resenas, StockUnico, Suscripcion } from "@/components/marca/GrowshopBloques";
import g from "@/components/marca/growshop.module.css";
import { BarraLiquida, Odometro } from "@/components/marca2/Instrumentos";
import { PageHead } from "@/components/ui";
import { CANALES, CLIENTES_RECOMPRA, PUNTOS_CADA, SKUS_INICIALES, fechaFin, puntosPor, skuId, type Canal, type Sku } from "@/lib/data/marca";
import { dias, money } from "@/lib/format";
import { useStore } from "@/lib/store";

function Seccion({ num, titulo, children }: { num: string; titulo: string; children: ReactNode }) {
  return (
    <section className={g.seccion}>
      <div className={g.seccionHead}>
        <span className={g.seccionNum}>{num}</span>
        <h2>{titulo}</h2>
        <span className={g.seccionLinea} aria-hidden="true" />
      </div>
      {children}
    </section>
  );
}

/* Un instrumento del tablero: rótulo, número de odómetro, su indicador y el detalle. */
function Instrumento({ rotulo, valor, de, indicador, detalle, i }: { rotulo: string; valor: ReactNode; de?: ReactNode; indicador: ReactNode; detalle: ReactNode; i: number }) {
  return (
    <div className={g.instr} style={{ animationDelay: `${120 + i * 70}ms` }}>
      <span className="rotulo">{rotulo}</span>
      <span className={g.instrCuerpo}>
        <span className={`numero ${g.instrVal}`}>
          {valor}
          {de && <span className={g.instrDe}>{de}</span>}
        </span>
        <span className={g.instrInd}>{indicador}</span>
      </span>
      <span className={g.instrDet}>{detalle}</span>
    </div>
  );
}

const CORTO: Record<Canal, string> = { web: "WEB", ml: "ML", local: "LOC", wa: "WA" };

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
  const unidadesCarrito = carrito.reduce((a, i) => a + i.unidades, 0);
  const porReponer = CLIENTES_RECOMPRA.filter((c) => dias(fechaFin(c)) <= 10).length;
  const bajos = skus.filter((x) => x.stock <= Math.ceil((x.ventasSemana / 7) * (x.entregaDias + 2))).length;
  const vendidasHoy = Object.values(ventas).reduce((a, b) => a + b, 0);
  const maxCanal = Math.max(...Object.values(ventas), 1);

  return (
    <div className={g.pagina}>
      <PageHead
        fase="Marca Holistic · Growshop"
        titulo="El growshop que vende solo"
        lead="El cliente calcula su dosis, arma el carrito en un toque y vuelve solo cuando se le termina el producto. Un solo stock para la web, MercadoLibre, el local y WhatsApp."
      />

      {/* ---------- Tablero del día ---------- */}
      <section className={`etq ${g.tablero}`} aria-label="Indicadores del growshop">
        <Instrumento i={0} rotulo="Ventas de hoy"
          valor={<><span className={g.instrDe}>$</span><Odometro valor={Math.round(facturado / 1e4) / 100} dec={2} /></>} de="M"
          indicador={
            <span className={g.canalesMini} role="img" aria-label={`Unidades vendidas hoy por canal: ${CANALES.map((c) => `${c.nombre} ${ventas[c.id]}`).join(", ")}`}>
              {CANALES.map((c, k) => (
                <span key={c.id}>
                  <b>{ventas[c.id]}</b>
                  <i style={{ height: `${Math.round((ventas[c.id] / maxCanal) * 30)}px`, "--c": c.color, animationDelay: `${300 + k * 60}ms` } as CSSProperties} />
                  <small>{CORTO[c.id]}</small>
                </span>
              ))}
            </span>
          }
          detalle={<><span className="mono">{money(facturado)}</span> · {vendidasHoy} unidades en 4 canales</>} />
        <Instrumento i={1} rotulo="Tu carrito"
          valor={<Odometro valor={unidadesCarrito} />} de={unidadesCarrito === 1 ? "envase" : "envases"}
          indicador={
            <span className={g.puntosMini}>
              <b>+{puntosPor(totalCarrito)} pts</b>
              <BarraLiquida valor={(totalCarrito % PUNTOS_CADA) / PUNTOS_CADA} color="var(--violeta)" alto={10} titulo={`Hacia el próximo Holistic Point: faltan ${money(PUNTOS_CADA - (totalCarrito % PUNTOS_CADA))}`} />
            </span>
          }
          detalle={<><span className="mono">{money(totalCarrito)}</span> · suma {puntosPor(totalCarrito)} Holistic Points</>} />
        <Instrumento i={2} rotulo="Clientes por reponer"
          valor={<Odometro valor={porReponer} />}
          indicador={<Bandera tipo="amarilla" size={38} />}
          detalle="se quedan sin producto en 10 días" />
        <Instrumento i={3} rotulo="Productos para pedir"
          valor={<Odometro valor={bajos} />}
          indicador={<Bandera tipo={bajos ? "roja" : "verde"} size={38} />}
          detalle="no cubren la entrega del proveedor" />
      </section>

      <Seccion num="01" titulo="Góndola, calculadora y carrito">
        <Calculadora onPagar={pagar} gondola={<Gondola skus={skus} />} />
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
    </div>
  );
}
