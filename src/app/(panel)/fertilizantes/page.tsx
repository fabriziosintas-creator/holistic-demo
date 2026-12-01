"use client";

// Fertilizantes Holistic. Arriba, el plan Race por etapa como la palanca
// PART 1-4 del bidón: al hacer el cambio, el color de toda la página pasa al
// de la línea. Abajo, las ideas para vender más en dos pestañas
// (Comercialización e Infraestructura). La pestaña queda en el hash de la URL
// (#infraestructura) para poder abrirla directo en la demo.
// La sección 3 (Logística) vive en /logistica.

import Link from "next/link";
import { useState, useSyncExternalStore, type CSSProperties } from "react";
import Comercializacion from "@/components/marca/Comercializacion";
import Infraestructura from "@/components/marca/Infraestructura";
import { PlanPartes } from "@/components/marca/PlanPartes";
import f from "@/components/marca/fertilizantes.module.css";
import s from "@/components/marca/marca.module.css";
import { PARTES, type Parte } from "@/components/marca/partes";
import { PageHead, Pill, Tabs } from "@/components/ui";

type Tab = "comercializacion" | "infraestructura";

const suscribir = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const leerHash = () => window.location.hash;
const hashServidor = () => "";

const RANKING: { n: number; idea: string; area: "Comercialización" | "Infraestructura" | "Logística" }[] = [
  { n: 1, idea: "Ensayos lado a lado documentados", area: "Comercialización" },
  { n: 2, idea: "Comparador 3D en la web y el local", area: "Comercialización" },
  { n: 3, idea: "Reposición automática a growshops", area: "Logística" },
  { n: 4, idea: "Suscripción por ciclo", area: "Comercialización" },
  { n: 5, idea: "Plan de cultivo personalizado gratis", area: "Comercialización" },
  { n: 6, idea: "Programa de growshops aliados", area: "Comercialización" },
  { n: 7, idea: "Centro de ensayos Holistic", area: "Infraestructura" },
  { n: 8, idea: "Control de calidad por lote", area: "Infraestructura" },
  { n: 9, idea: "Precio por litro de solución", area: "Comercialización" },
  { n: 10, idea: "Remarketing por etapa", area: "Comercialización" },
  { n: 11, idea: "Puntos de retiro en growshops", area: "Logística" },
  { n: 12, idea: "Previsión de demanda por temporada", area: "Logística" },
  { n: 13, idea: "Formatos a granel", area: "Infraestructura" },
  { n: 14, idea: "Envío en el día en AMBA", area: "Logística" },
  { n: 15, idea: "Investigación con universidades", area: "Infraestructura" },
];

const TONO = { Comercialización: "ok", Infraestructura: "info", Logística: "violeta" } as const;

export default function Fertilizantes() {
  const hash = useSyncExternalStore(suscribir, leerHash, hashServidor);
  const [parte, setParte] = useState<Parte>(1);
  const tab: Tab = hash === "#infraestructura" ? "infraestructura" : "comercializacion";

  const cambiar = (t: Tab) => {
    const url = t === "infraestructura" ? "#infraestructura" : window.location.pathname;
    window.history.replaceState(window.history.state, "", url);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };

  return (
    <div className={f.pagina} style={{ "--acento": PARTES[parte].color } as CSSProperties}>
      <PageHead
        fase="Marca Holistic · Fertilizantes"
        titulo="Vender más Holistic, con datos"
        lead="Las ideas de comercialización e infraestructura para las líneas Pro, Elite, Race y complementos. Lo que se promete se demuestra con ensayos."
      >
        <Link href="/logistica" className="btn ghost sm">Logística →</Link>
        <Link href="/growshop" className="btn sm">Ir al growshop</Link>
      </PageHead>

      <PlanPartes parte={parte} onParte={setParte} />

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-head">
          <h2>Las 15 mejores ideas de fertilizantes</h2>
          <div className="legend">
            <span><i style={{ background: "var(--verde)" }} />Comercialización</span>
            <span><i style={{ background: "var(--celeste)" }} />Infraestructura</span>
            <span><i style={{ background: "var(--violeta)" }} />Logística</span>
          </div>
        </div>
        <div className={s.rankList}>
          {RANKING.map((r) =>
            r.area === "Logística" ? (
              <Link key={r.n} href="/logistica" className={s.rank}>
                <b className={f.rankNum}>{r.n}</b><span>{r.idea}</span><Pill tone={TONO[r.area]}>Logística ↗</Pill>
              </Link>
            ) : (
              <button key={r.n} type="button" className={s.rank} style={{ textAlign: "left" }} onClick={() => cambiar(r.area === "Infraestructura" ? "infraestructura" : "comercializacion")}>
                <b className={f.rankNum}>{r.n}</b><span>{r.idea}</span><Pill tone={TONO[r.area]}>{r.area === "Infraestructura" ? "Infra" : "Comercial"}</Pill>
              </button>
            ),
          )}
        </div>
      </div>

      <Tabs<Tab>
        tabs={[
          { id: "comercializacion", label: "1 · Comercialización" },
          { id: "infraestructura", label: "2 · Infraestructura" },
        ]}
        value={tab}
        onChange={cambiar}
      />

      {tab === "comercializacion" ? <Comercializacion /> : <Infraestructura />}
    </div>
  );
}
