"use client";

import { useEffect, useRef, useState } from "react";
import { GENETICAS_DISPONIBLES } from "@/lib/data";
import { RESERVAS_HOY, UMBRAL_STOCK, type Reserva } from "@/lib/data/operacion";
import { HOY, fmt } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Kpi, PageHead, Toggle } from "@/components/ui";
import { ControlCurado, InventarioCiclico, PreArmado, PuntoOffline, StockMinimo, Turnos, VitrinaCard } from "@/components/operacion/DispensaBloques";
import { RetiroExpress, genSugerida, type ItemCola, type Seleccion } from "@/components/operacion/RetiroExpress";
import { RetirosHoy } from "@/components/operacion/RetirosHoy";
import s from "@/components/operacion/operacion.module.css";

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

  const hoy = retiros.filter((r) => r.fecha === HOY && !r.anulado);
  const gHoy = hoy.reduce((a, r) => a + r.gramos, 0) + cola.reduce((a, c) => a + c.gramos, 0);
  const stockTot = Object.values(stock).reduce((a, b) => a + b, 0);
  const bajos = GENETICAS_DISPONIBLES.filter((g) => stock[g.id] < UMBRAL_STOCK[g.id]).length;
  const atendidas = RESERVAS_HOY.filter((r) => retiros.some((x) => x.fecha === HOY && x.socio === r.socio && x.gen === r.gen && !x.anulado)).length;

  return (
    <>
      <PageHead fase="Club · Stock y dispensa" titulo="Dispensa" lead="El socio muestra su carnet, el sistema chequea todo en dos segundos, firma en la tablet y se descuenta del lote más viejo.">
        <div className="row nowrap" style={{ gap: 8 }}>
          <span className="small">Simular sin internet</span>
          <Toggle on={offline} onClick={() => setOffline(!offline)} label="Simular sin internet" />
        </div>
        <a href="/vitrina" target="_blank" rel="noreferrer" className="btn ghost sm">Vitrina ↗</a>
      </PageHead>

      {offline && (
        <div className={s.offline} role="status">
          <span className={s.dotOff} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>Sin internet.</b> <span className="small muted">La tablet sigue validando y guarda los retiros. Hay {cola.length} en cola; se sincronizan solos cuando vuelve la conexión.</span>
          </div>
          <button type="button" className="btn sm" onClick={() => setOffline(false)}>Volvió internet</button>
        </div>
      )}

      <div className="grid g4">
        <Kpi lab="Retiros hoy" val={hoy.length + cola.length} sub={cola.length ? `${cola.length} en cola sin sincronizar` : "sábado 28/11"} tone={cola.length ? "warn" : undefined} />
        <Kpi lab="Gramos dispensados hoy" val={`${gHoy} g`} sub="contando los de la cola" />
        <Kpi lab="Stock disponible" val={`${fmt(stockTot)} g`} sub={bajos ? `${bajos} genéticas bajo el mínimo` : "todas sobre el mínimo"} tone={bajos ? "warn" : undefined} />
        <Kpi lab="Reservas de hoy" val={`${atendidas} / ${RESERVAS_HOY.length}`} sub="atendidas, el resto ya está armado" />
      </div>

      <div id="retiro-express" className="mt" style={{ scrollMarginTop: 70 }}>
        <RetiroExpress key={expressKey} sel={sel} setSel={setSel} offline={offline} cola={cola} onEncolar={(it) => setCola((c) => [it, ...c])} />
      </div>

      <div className="mt">
        <RetirosHoy cola={cola} />
      </div>

      <div className="grid g2 mt">
        <PreArmado onCargar={atender} />
        <div className="stack">
          <Turnos />
          <PuntoOffline offline={offline} setOffline={setOffline} cola={cola} sincronizando={sincronizando} />
        </div>
      </div>

      <div className="grid g3 mt">
        <StockMinimo />
        <InventarioCiclico />
        <ControlCurado />
      </div>

      <div className="grid g2 mt">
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
    </>
  );
}
