"use client";

// Logística de fertilizantes, "La etiqueta, con volumen": arriba el panel con
// el tablero del día y el mapa de la Argentina (cada envío es una ruta con su
// bandera de carrera); después los locales aliados, los envíos (seguimiento por
// WhatsApp, etiquetas y remitos en papel), el depósito y la suscripción.
// Todo con datos de ejemplo.

import Link from "next/link";
import { PageHead } from "@/components/ui";
import { PedidosWhatsApp, PuntosRetiro, Reposicion } from "@/components/logistica/Aliados";
import { EnviosProgramados, EnvasesRetorno } from "@/components/logistica/Clientes";
import { MiniDepositos, Packaging, PrevisionDemanda, VencimientosFifo } from "@/components/logistica/Deposito";
import { Cotizador, EnvioEnElDia, EtiquetasRemitos, Ruteo, SeguimientoWhatsApp } from "@/components/logistica/Envios";
import { PanelLogistico } from "@/components/logistica/Panel";
import s from "@/components/logistica/logistica.module.css";
import { ideasDe } from "@/lib/data/ideas";

const SECCIONES = [
  { id: "panel", label: "Panel" },
  { id: "aliados", label: "Locales aliados" },
  { id: "envios", label: "Envíos" },
  { id: "deposito", label: "Depósito y temporada" },
  { id: "clientes", label: "Suscripción y envases" },
];

function Seccion({ id, num, titulo, children }: { id: string; num: string; titulo: string; children: React.ReactNode }) {
  const [n, de] = num.split(" / ");
  return (
    <section id={id} className={s.seccion}>
      <div className={s.seccionHead}>
        <span className={s.seccionNum}>{n}<small>/ {de}</small></span>
        <h2>{titulo}</h2>
        <span className={s.seccionLinea} aria-hidden="true" />
      </div>
      {children}
    </section>
  );
}

export default function LogisticaPage() {
  const ideas = ideasDe("fert-log");
  return (
    <>
      <PageHead
        fase="Marca Holistic · Logística"
        titulo="Logística de fertilizantes"
        lead="Que Holistic llegue rápido, barato y sin faltantes: a los growshops aliados, a quien compra en la web y a los suscriptores. Las 15 ideas de logística, funcionando con datos de ejemplo."
      >
        <Link href="/ideas" className="btn ghost sm">Ver las {ideas.length} ideas en el mapa</Link>
      </PageHead>

      <nav className={s.nav} aria-label="Secciones de logística">
        {SECCIONES.map((x) => (
          <a key={x.id} href={`#${x.id}`} className="chip">{x.label}</a>
        ))}
      </nav>

      <section id="panel" style={{ scrollMarginTop: 70 }}>
        <PanelLogistico />
      </section>

      <Seccion id="aliados" num="01 / 04" titulo="Locales aliados">
        <Reposicion />
        <div className="grid g2 mt">
          <PedidosWhatsApp />
          <PuntosRetiro />
        </div>
      </Seccion>

      <Seccion id="envios" num="02 / 04" titulo="Envíos">
        <div className="grid g2">
          <EnvioEnElDia />
          <Cotizador />
        </div>
        <div className="grid g2 mt">
          <Ruteo />
          <SeguimientoWhatsApp />
        </div>
        <div className="mt">
          <EtiquetasRemitos />
        </div>
      </Seccion>

      <Seccion id="deposito" num="03 / 04" titulo="Depósito y temporada">
        <PrevisionDemanda />
        <div className="grid g2 mt" style={{ alignItems: "start" }}>
          <div className="stack" style={{ gap: 14 }}>
            <MiniDepositos />
            <Packaging />
          </div>
          <VencimientosFifo />
        </div>
      </Seccion>

      <Seccion id="clientes" num="04 / 04" titulo="Suscripción y envases">
        <div className="grid g2" style={{ alignItems: "start" }}>
          <EnviosProgramados />
          <EnvasesRetorno />
        </div>
      </Seccion>
    </>
  );
}
