"use client";

// Pantalla propia del comparador 3D: para la web, ferias y la tablet del mostrador.

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";

const ComparadorHolistic = dynamic(() => import("@/components/marca/ComparadorHolistic"), {
  ssr: false,
  loading: () => <div style={{ minHeight: "70vh", display: "grid", placeItems: "center", color: "var(--muted)" }}>Cargando el comparador 3D…</div>,
});

export default function PaginaComparador() {
  return (
    <main className="oscuro oscuro-pagina" style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "16px max(4vw, 14px) 0", maxWidth: 1320, margin: "0 auto" }}>
        <Image src="/marca/holistic-logo-blanco.png" alt="Holistic" width={140} height={29} priority />
        <Link href="/fertilizantes" className="btn ghost sm">← Volver al panel</Link>
      </div>
      <ComparadorHolistic modo="pagina" />
    </main>
  );
}
