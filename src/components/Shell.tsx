"use client";

import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Bandera } from "@/components/carrera";
import { Icono } from "@/components/Icono";
import { Spark } from "@/components/ui";
import { ROLES, enRango, type Rol } from "@/lib/data";
import { HOY, HOY_LARGO, fmt } from "@/lib/format";
import { NAV } from "@/lib/nav";
import { salaEnAlerta, useStore } from "@/lib/store";

type Tono = "neutro" | "warn" | "crit";

const FECHA = HOY_LARGO.replace(/ de \d{4}$/, "");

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

  // Contadores en vivo que salen de los datos del store. El color solo aparece
  // cuando hay algo que atender (amarilla) o algo urgente (roja).
  const enAlerta = salas.filter(salaEnAlerta).length;
  const deudores = socios.filter((s) => s.cuota !== "Al día").length;
  const retirosHoy = retiros.filter((r) => r.fecha === HOY && !r.anulado).length;
  const cuarentena = lotes.filter((l) => l.estado === "Cuarentena").length;
  const enCarrito = carrito.reduce((a, c) => a + c.unidades, 0);
  const badges: Record<string, { n: number; tone: Tono; pulse?: boolean; title: string } | undefined> = {
    "/socios": deudores ? { n: deudores, tone: "warn", title: "Socios con cuota pendiente" } : undefined,
    "/dispensa": { n: retirosHoy, tone: "neutro", title: "Retiros de hoy" },
    "/cultivo": enAlerta ? { n: enAlerta, tone: "warn", pulse: true, title: "Salas con alerta" } : undefined,
    "/calidad": cuarentena ? { n: cuarentena, tone: "crit", title: "Lotes en cuarentena" } : undefined,
    "/growshop": enCarrito ? { n: enCarrito, tone: "neutro", title: "Productos en el carrito" } : undefined,
    "/ideas": { n: 205, tone: "neutro", title: "Ideas aplicadas" },
  };

  const sala = salas[salaVivo % salas.length];
  const okSala = !salaEnAlerta(sala);
  const hOk = enRango(sala.h, sala.obj.h);
  // Orden de aparición para la entrada escalonada
  const orden = Object.fromEntries(NAV.flatMap((g) => g.items.filter((it) => it.roles.includes(rol))).map((it, k) => [it.href, k]));
  const iniciales = usuario.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="app">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`side ${open ? "open" : ""}`}>
        <Link href="/" className="side-brand" onClick={() => setOpen(false)} aria-label="Holistic, ir al inicio">
          <Image src="/marca/holistic-logo-blanco.png" alt="Holistic" width={147} height={30} preload />
          <span className="side-brand-sub">Club · Panel de gestión</span>
          <span className="side-cuadros" aria-hidden="true" />
        </Link>

        <nav aria-label="Módulos" className="side-nav">
          {NAV.map((g) => {
            const items = g.items.filter((it) => it.roles.includes(rol));
            if (!items.length) return null;
            const cerrado = !!cerrados[g.grupo];
            return (
              <div className={`nav-group ${cerrado ? "cerrado" : ""}`} key={g.grupo}>
                <button type="button" className="nav-group-title" aria-expanded={!cerrado} onClick={() => setCerrados((c) => ({ ...c, [g.grupo]: !c[g.grupo] }))}>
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
                          {/* La solapa activa viaja de un item al otro (layoutId) */}
                          {!it.externa && activo(it.href) && <motion.span layoutId="nav-activo" className="nav-activo" transition={{ type: "spring", stiffness: 520, damping: 42 }} />}
                          <span className="nav-ico"><Icono nombre={it.icono} size={17} /></span>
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
          <span className="live-head"><span className={`live-dot ${okSala ? "" : "warn"}`} />En vivo · sensores</span>
          <span className="live-body" key={sala.id}>
            <span className="live-sala">{sala.nombre}</span>
            <span className="live-datos">
              <span>{fmt(sala.t, 1)} °C</span>
              <span className={hOk ? "" : "alto"}>{sala.h}% HR</span>
              <span style={{ opacity: 0.6 }}>{sala.co2} ppm</span>
            </span>
            <Spark values={historial[sala.id]?.h ?? []} color={okSala ? "#8fd6a5" : "#f1b82d"} height={26} />
          </span>
        </Link>

        <div className="side-foot">
          <span>Datos de ejemplo</span>
          <button type="button" className="btn ghost sm" onClick={reiniciar}>Reiniciar demo</button>
        </div>
      </aside>

      <div className="main-wrap">
        <div className="topbar">
          <button type="button" className="menu-btn" onClick={() => setOpen(true)} aria-label="Abrir menú">
            <svg width="14" height="12" viewBox="0 0 14 12" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" style={{ marginRight: 6, verticalAlign: -1 }}>
              <path d="M1 1.5h12M1 6h12M1 10.5h12" />
            </svg>
            Menú
          </button>
          <span className="top-fecha"><b>{FECHA}</b></span>
          <span className="spacer" />
          {enAlerta > 0 && (
            <Link href="/cultivo" className="top-bandera" title="Bandera amarilla: hay algo para atender">
              <Bandera tipo="amarilla" size={16} />
              {enAlerta} {enAlerta === 1 ? "sala con alerta" : "salas con alerta"}
            </Link>
          )}
          <label className="top-rol">
            <span>Ver como</span>
            <select value={rol} onChange={(e) => setRol(e.target.value as Rol)} aria-label="Rol">
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>{r.nombre}</option>
              ))}
            </select>
          </label>
          <span className="top-user"><span className="top-ini" aria-hidden="true">{iniciales}</span><b>{usuario}</b></span>
        </div>
        <main className="page" id="contenido">{children}</main>
      </div>
    </div>
  );
}

/** Cada acción que sale bien cierra con la bandera a cuadros barriendo la
 *  pantalla (400 ms) y un parte corto, como los de dirección de carrera. */
export function Toasts() {
  const { toasts } = useStore();
  return (
    <>
      {toasts.map((t) => <span key={`b-${t.id}`} className="barrido" aria-hidden="true" />)}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div className="toast" key={t.id}><small>Listo · {t.hora}</small>{t.msg}</div>
        ))}
      </div>
    </>
  );
}
