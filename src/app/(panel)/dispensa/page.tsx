"use client";

// Dispensa = el mostrador de la sede. Arriba, el tablero del día con
// instrumentos (odómetros, aguja, líquido); después el retiro express con el
// lector, la balanza y el cupo como bidón; la planilla de retiros de hoy y los
// bloques de preparación, depósito y sede.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Bandera } from "@/components/carrera";
import { BarraLiquida, Liquido, Odometro, Reloj } from "@/components/marca2/Instrumentos";
import { ControlCurado, InventarioCiclico, PreArmado, PuntoOffline, StockMinimo, Turnos, VitrinaCard } from "@/components/operacion/DispensaBloques";
import { RetiroExpress, genSugerida, type ItemCola, type Seleccion } from "@/components/operacion/RetiroExpress";
import { RetirosHoy } from "@/components/operacion/RetirosHoy";
import s from "@/components/operacion/operacion.module.css";
import { PageHead, Toggle } from "@/components/ui";
import { GEN, GENETICAS_DISPONIBLES } from "@/lib/data";
import { RESERVAS_HOY, UMBRAL_STOCK, type Reserva } from "@/lib/data/operacion";
import { HOY, fmt, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import d from "./dispensa.module.css";

/* Un instrumento del tablero: rótulo, número de odómetro, su indicador y el detalle. */
function Instrumento({ rotulo, valor, indicador, detalle, i }: { rotulo: string; valor: ReactNode; indicador: ReactNode; detalle: ReactNode; i: number }) {
  return (
    <div className={d.instr} style={{ animationDelay: `${120 + i * 70}ms` }}>
      <span className="rotulo">{rotulo}</span>
      <span className={d.instrCuerpo}>
        <span className={`numero ${d.instrVal}`}>{valor}</span>
        <span className={d.instrInd}>{indicador}</span>
      </span>
      <span className={d.instrDet}>{detalle}</span>
    </div>
  );
}

export default function Dispensa() {
  const store = useStore();
  const { retiros, stock, toast } = store;
  const [sel, setSel] = useState<Seleccion>({ socio: null, gen: "northern", gramos: 5 });
  const [expressKey, setExpressKey] = useState(0);
  const [offline, setOfflineState] = useState(false);
  const [cola, setCola] = useState<ItemCola[]>([]);
  const [sincronizando, setSincronizando] = useState(false);

  // Referencia a la última versión del store para la sincronización diferida
  const storeRef = useRef(store);
  useEffect(() => {
    storeRef.current = store;
  });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Atajo para la demo: /dispensa?socio=1062 abre la ficha de ese socio
  useEffect(() => {
    const t = setTimeout(() => {
      const n = Number(new URLSearchParams(window.location.search).get("socio"));
      const so = n ? storeRef.current.socio(n) : undefined;
      if (so) setSel({ socio: so.n, gen: genSugerida(so.fav, storeRef.current.stock), gramos: 5 });
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const setOffline = (v: boolean) => {
    setOfflineState(v);
    if (v) {
      toast("Sin internet: la tablet sigue registrando los retiros");
      return;
    }
    if (!cola.length) {
      toast("Conexión restablecida");
      return;
    }
    setSincronizando(true);
    const pendientes = [...cola];
    pendientes.forEach((it, i) => {
      timers.current.push(
        setTimeout(() => {
          const r = storeRef.current.registrarRetiro(it.socio, it.gen, it.gramos);
          setCola((c) => c.filter((x) => x.id !== it.id));
          if (!r.ok) storeRef.current.toast(`No se pudo sincronizar #${it.socio}: ${r.error}`);
          if (i === pendientes.length - 1) {
            setSincronizando(false);
            storeRef.current.addAudit("Sincronización", `${pendientes.length} ${pendientes.length === 1 ? "retiro cargado" : "retiros cargados"} sin internet ya se sincronizaron`);
          }
        }, 800 * (i + 1)),
      );
    });
  };

  const atender = (r: Reserva) => {
    setSel({ socio: r.socio, gen: r.gen, gramos: r.gramos });
    setExpressKey((k) => k + 1);
    document.getElementById("retiro-express")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const validos = retiros.filter((r) => !r.anulado);
  const hoy = validos.filter((r) => r.fecha === HOY);
  const totalHoy = hoy.length + cola.length;
  const gHoy = hoy.reduce((a, r) => a + r.gramos, 0) + cola.reduce((a, c) => a + c.gramos, 0);
  const stockTot = Object.values(stock).reduce((a, b) => a + b, 0);
  const bajos = GENETICAS_DISPONIBLES.filter((g) => stock[g.id] < UMBRAL_STOCK[g.id]).length;
  const atendidas = RESERVAS_HOY.filter((r) => retiros.some((x) => x.fecha === HOY && x.socio === r.socio && x.gen === r.gen && !x.anulado)).length;

  // Promedio diario de retiros de los 13 días anteriores (la aguja marca hoy contra ese promedio)
  const dias13 = Array.from({ length: 13 }, (_, k) => sumarDias(HOY, k - 13));
  const promedio = dias13.reduce((a, f) => a + validos.filter((r) => r.fecha === f).length, 0) / 13;

  // Cada retiro de hoy es una tira (alto = gramos, color = genética); los de la cola, amarillos.
  const tiras = [
    ...[...hoy].sort((a, b) => a.hora.localeCompare(b.hora)).map((r) => ({ id: r.id, g: r.gramos, color: GEN[r.gen].color, cola: false, titulo: `${r.hora} · ${r.gramos} g de ${GEN[r.gen].nombre}` })),
    ...[...cola].reverse().map((c) => ({ id: c.id, g: c.gramos, color: "var(--amarilla)", cola: true, titulo: `${c.hora} · ${c.gramos} g de ${GEN[c.gen].nombre}, en cola` })),
  ];
  const maxTira = Math.max(10, ...tiras.map((t) => t.g));

  return (
    <div className={d.dispensa}>
      <PageHead fase="Club · Stock y dispensa" titulo="Dispensa" lead="El socio muestra su carnet, el sistema chequea todo en dos segundos, firma en la tablet y se descuenta del lote más viejo.">
        <div className="row nowrap" style={{ gap: 8 }}>
          <span className="small">Simular sin internet</span>
          <Toggle on={offline} onClick={() => setOffline(!offline)} label="Simular sin internet" />
        </div>
        <a href="/vitrina" target="_blank" rel="noreferrer" className="btn ghost sm">Vitrina ↗</a>
      </PageHead>

      {offline && (
        // Sin internet = bandera amarilla: se sigue andando, con precaución.
        <div className={s.offline} role="status">
          <Bandera tipo="amarilla" size={24} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>Sin internet.</b> <span className="small muted">La tablet sigue validando y guarda los retiros. Hay {cola.length} en cola; se sincronizan solos cuando vuelve la conexión.</span>
          </div>
          <button type="button" className="btn sm" onClick={() => setOffline(false)}>Volvió internet</button>
        </div>
      )}

      {/* ---------- Tablero del día ---------- */}
      <section className={`etq ${d.tablero}`} aria-label="Indicadores de la dispensa">
        <Instrumento i={0} rotulo="Retiros hoy"
          valor={<Odometro valor={totalHoy} />}
          indicador={<Reloj valor={promedio ? totalHoy / (promedio * 2) : 0} zona={[0.4, 0.6]} etiqueta="Retiros de hoy contra el promedio diario" />}
          detalle={<>{cola.length ? <span className="warn-text">{cola.length} en cola sin sincronizar</span> : "sábado 28/11"} · promedio <b>{fmt(promedio, 1)}</b></>} />
        <Instrumento i={1} rotulo="Gramos dispensados hoy"
          valor={<Odometro valor={gHoy} suf="g" />}
          indicador={
            <span className={d.tiras} role="img" aria-label={`${totalHoy} retiros hoy, ${gHoy} g en total`}>
              {tiras.map((t, k) => (
                <i key={t.id} title={t.titulo} className={t.cola ? d.tiraCola : ""} style={{ height: `${Math.round((t.g / maxTira) * 100)}%`, "--c": t.color, animationDelay: `${300 + k * 60}ms` } as CSSProperties} />
              ))}
            </span>
          }
          detalle="contando los de la cola" />
        <Instrumento i={2} rotulo="Stock disponible"
          valor={<Odometro valor={stockTot} suf="g" />}
          indicador={
            <Liquido alto={48} items={GENETICAS_DISPONIBLES.map((g) => {
              const bajo = stock[g.id] < UMBRAL_STOCK[g.id];
              return { id: g.id, valor: stock[g.id] / (UMBRAL_STOCK[g.id] * 2.2), color: bajo ? "var(--crit)" : g.color, titulo: `${g.nombre}: ${fmt(stock[g.id])} g${bajo ? ", bajo el mínimo" : ""}` };
            })} />
          }
          detalle={bajos ? <span className="warn-text">{bajos} genéticas bajo el mínimo</span> : "todas sobre el mínimo"} />
        <Instrumento i={3} rotulo="Reservas de hoy"
          valor={<><Odometro valor={atendidas} /><span className={d.instrDe}>/ {RESERVAS_HOY.length}</span></>}
          indicador={<BarraLiquida valor={atendidas / RESERVAS_HOY.length} titulo={`${atendidas} de ${RESERVAS_HOY.length} reservas atendidas`} alto={16} />}
          detalle="atendidas, el resto ya está armado" />
      </section>

      {/* ---------- El mostrador ---------- */}
      <div id="retiro-express" className={d.ancla}>
        <RetiroExpress key={expressKey} sel={sel} setSel={setSel} offline={offline} cola={cola} onEncolar={(it) => setCola((c) => [it, ...c])} />
      </div>

      <RetirosHoy cola={cola} />

      <div className="grid g2">
        <PreArmado onCargar={atender} />
        <div className="stack">
          <Turnos />
          <PuntoOffline offline={offline} setOffline={setOffline} cola={cola} sincronizando={sincronizando} />
        </div>
      </div>

      <div className="grid g3">
        <StockMinimo />
        <InventarioCiclico />
        <ControlCurado />
      </div>

      <div className="grid g2">
        <VitrinaCard />
        <div className="card flat">
          <h2>Lo que queda registrado</h2>
          <p className="small muted">
            Cada retiro suma una línea al registro inalterable con hora, operador, lote y firma. Las anulaciones no borran nada: quedan tachadas y con el motivo. El stock, el cupo del socio y la trazabilidad del lote se actualizan con la misma carga.
          </p>
          <div className="row small" style={{ gap: 6 }}>
            <span className="pill ok">Stock por lote (FIFO)</span>
            <span className="pill ok">Cupo del socio</span>
            <span className="pill ok">Registro inalterable</span>
            <span className="pill ok">Comprobante por WhatsApp</span>
          </div>
        </div>
      </div>
    </div>
  );
}
