"use client";

// Pantalla propia del comparador 3D: para la web, ferias y la tablet del mostrador.

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { Ola } from "@/components/marca2/Ola";
import { PanelFoto } from "@/components/marca2/PanelFoto";
import { FOTOS } from "@/lib/fotos";
import p from "./comparador.module.css";

const ComparadorHolistic = dynamic(() => import("@/components/marca/ComparadorHolistic"), {
  ssr: false,
  loading: () => <div className={p.cargando}>Cargando el comparador 3D…</div>,
});

export default function PaginaComparador() {
  return (
    <main className={`oscuro oscuro-pagina ${p.pagina}`}>
      <div className={p.fondo} aria-hidden="true">
        <PanelFoto foto={FOTOS.asfalto} linea="etiqueta" sizes="100vw" enfoque="50% 62%" className={p.fondoFoto} />
        <Ola sentido="horizontal" color="var(--bg)" className={p.fondoOla} />
      </div>
      <div className={p.barra}>
        <Image src="/marca/holistic-logo-blanco.png" alt="Holistic" width={140} height={29} preload style={{ height: "auto" }} />
        <Link href="/fertilizantes" className="btn ghost sm">← Volver al panel</Link>
      </div>
      <div className={p.contenido}>
        <ComparadorHolistic modo="pagina" />
      </div>
    </main>
  );
}
