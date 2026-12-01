"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Icono } from "@/components/Icono";
import { LogoHolistic3D } from "@/components/LogoHolistic3D";
import { Spark } from "@/components/ui";
import { ROLES, enRango, type Rol } from "@/lib/data";
import { HOY, HOY_LARGO, fmt } from "@/lib/format";
import { NAV } from "@/lib/nav";
import { salaEnAlerta, useStore } from "@/lib/store";

type Tono = "ok" | "warn" | "crit" | "info";

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { rol, setRol, usuario, reiniciar, socios, retiros, salas, lotes, carrito, historial } = useStore();
  const [open, setOpen] = useState(false);
  const [cerrados, setCerrados] = useState<Record<string, boolean>>({});
  const [salaVivo, setSalaVivo] = useState(0);

  // El widget "En vivo" rota por las salas
  useEffect(() => {
    const id = setInterval(() => setSalaVivo((i) => (i + 1) % 4), 3800);
    return () => clearInterval(id);
  }, []);

  const activo = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

  // Contadores en vivo que salen de los datos del store
  const enAlerta = salas.filter(salaEnAlerta).length;
  const deudores = socios.filter((s) => s.cuota !== "Al día").length;
  const retirosHoy = retiros.filter((r) => r.fecha === HOY && !r.anulado).length;
  const cuarentena = lotes.filter((l) => l.estado === "Cuarentena").length;
  const enCarrito = carrito.reduce((a, c) => a + c.unidades, 0);
  const badges: Record<string, { n: number; tone: Tono; pulse?: boolean; title: string } | undefined> = {
    "/socios": deudores ? { n: deudores, tone: "warn", title: "Socios con cuota pendiente" } : undefined,
    "/dispensa": { n: retirosHoy, tone: "ok", title: "Retiros de hoy" },
    "/cultivo": enAlerta ? { n: enAlerta, tone: "warn", pulse: true, title: "Salas con alerta" } : undefined,
    "/calidad": cuarentena ? { n: cuarentena, tone: "crit", title: "Lotes en cuarentena" } : undefined,
    "/growshop": enCarrito ? { n: enCarrito, tone: "info", title: "Productos en el carrito" } : undefined,
    "/ideas": { n: 205, tone: "info", title: "Ideas aplicadas" },
  };

  const sala = salas[salaVivo % salas.length];
  const okSala = !salaEnAlerta(sala);
  // Orden de aparición para la entrada escalonada
  const orden = Object.fromEntries(NAV.flatMap((g) => g.items.filter((it) => it.roles.includes(rol))).map((it, k) => [it.href, k]));

  return (
    <div className="app">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`side ${open ? "open" : ""}`}>
        <Link href="/" className="side-brand" onClick={() => setOpen(false)} aria-label="Holistic, ir al inicio">
          <Image src="/marca/holistic-logo-blanco.png" alt="Holistic" width={148} height={30} priority />
          <span className="side-brand-sub">Club · Panel de gestión</span>
          <span className="side-stripes" aria-hidden="true"><i /><i /><i /><i /></span>
        </Link>

        <nav aria-label="Módulos" className="side-nav">
          {NAV.map((g) => {
            const items = g.items.filter((it) => it.roles.includes(rol));
            if (!items.length) return null;
            const cerrado = !!cerrados[g.grupo];
            return (
              <div className={`nav-group ${cerrado ? "cerrado" : ""}`} key={g.grupo} style={{ "--accent": g.color } as CSSProperties}>
                <button type="button" className="nav-group-title" aria-expanded={!cerrado} onClick={() => setCerrados((c) => ({ ...c, [g.grupo]: !c[g.grupo] }))}>
                  <span className="nav-group-line" />
                  {g.grupo}
                  <Icono nombre="chevron" size={13} className="nav-chev" />
                </button>
                <div className="nav-items">
                  <div>
                    {items.map((it) => {
                      const b = badges[it.href];
                      const estilo = { "--i": orden[it.href] } as CSSProperties;
                      const cuerpo = (
                        <>
                          <span className="nav-ico"><Icono nombre={it.icono} size={16} /></span>
                          <span className="nav-label">{it.label}</span>
                          {b && <span className={`nav-badge ${b.tone} ${b.pulse ? "pulse" : ""}`} title={b.title}>{b.n}</span>}
                          {it.externa && <Icono nombre="externo" size={13} className="nav-ext" />}
                        </>
                      );
                      return it.externa ? (
                        <a key={it.href} href={it.href} target="_blank" rel="noreferrer" className="nav-link" style={estilo} tabIndex={cerrado ? -1 : 0}>{cuerpo}</a>
                      ) : (
                        <Link key={it.href} href={it.href} className={`nav-link ${activo(it.href) ? "on" : ""}`} style={estilo} onClick={() => setOpen(false)} tabIndex={cerrado ? -1 : 0} aria-current={activo(it.href) ? "page" : undefined}>{cuerpo}</Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        <Link href="/cultivo" className="side-live" onClick={() => setOpen(false)}>
          {/* La pantalla del Controlador H en chico: mismos números y mismo orden */}
          <span className="live-head"><span className={`live-dot ${okSala ? "" : "warn"}`} /><b>H</b> En vivo<span className="live-hora">{sala.nombre.split(" · ")[0]}</span></span>
          <span className="live-body" key={sala.id}>
            <span className="live-datos">
              <span className="grande">{fmt(sala.t, 1)}<small>°</small></span>
              <span className={enRango(sala.h, sala.obj.h) ? "" : "warn-text"}>{sala.h}<small>%</small></span>
              <span>{sala.co2}<small>ppm</small></span>
            </span>
            <span className="live-sala">{sala.detalleEtapa}</span>
            <Spark values={historial[sala.id]?.t ?? []} color={okSala ? "var(--h-menta)" : "#f2c25e"} height={26} relleno />
          </span>
        </Link>

        <div className="side-foot">
          <span>Datos de ejemplo</span>
          <button type="button" className="btn ghost sm" onClick={reiniciar}>Reiniciar demo</button>
        </div>
      </aside>

      <div className="main-wrap">
        <div className="topbar">
          <div className="top-izq">
            <button type="button" className="menu-btn" onClick={() => setOpen(true)} aria-label="Abrir menú">☰ Menú</button>
            <span className="muted small top-fecha">{HOY_LARGO}</span>
          </div>
          {/* Logo grande, centrado en la barra */}
          <Link href="/" className="top-logo" aria-label="Holistic, ir al inicio">
            {/* Variantes: "resina", "tricoma", "etapas", "brote", "bidon", "grafito" o "menta" */}
            <LogoHolistic3D variante="grafito" />
          </Link>
          <div className="top-der">
          <span className="muted small top-fecha-movil">{HOY_LARGO}</span>
          {/* En el Inicio no: ahí la alerta ya está en el KPI de salas, en "Necesita atención" y en la tarjeta de la sala */}
          {enAlerta > 0 && path !== "/" && (
            <Link href="/cultivo" className="pill warn" style={{ textDecoration: "none" }}>
              {enAlerta} {enAlerta === 1 ? "sala con alerta" : "salas con alerta"}
            </Link>
          )}
          <label className="row nowrap" style={{ margin: 0, gap: 8 }}>
            <span className="small">Ver como</span>
            <select value={rol} onChange={(e) => setRol(e.target.value as Rol)} style={{ width: "auto", padding: "5px 8px" }} aria-label="Rol">
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>{r.nombre}</option>
              ))}
            </select>
          </label>
          <span className="pill info">{usuario}</span>
          </div>
        </div>
        <main className="page" id="contenido">{children}</main>
      </div>
    </div>
  );
}

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        // La misma píldora de aviso que muestra el Controlador H en su pantalla
        <div className="toast" key={t.id}>
          <span className="toast-ico" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
          <span><b>{t.msg}</b><small>Listo · {t.hora}</small></span>
        </div>
      ))}
    </div>
  );
}
