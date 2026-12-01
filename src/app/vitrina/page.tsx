"use client";

// Vitrina de la sede: el "menú" que ven los socios en la TV de la entrada.
// Rota sola entre vistas. Muestra el estado del stock sin cantidades exactas.

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { GEN, GENETICAS, GENETICAS_DISPONIBLES, TERPENOS } from "@/lib/data";
import { AVISOS, PROXIMA_COSECHA, TALLERES, estadoVitrina, terpenosTop } from "@/lib/data/operacion";
import { personajeDeTipo } from "@/lib/data/personajes";
import { HOY_LARGO, fechaCorta, fechaDiaMes } from "@/lib/format";
import { useStore } from "@/lib/store";
import { IdeaTag, QR, Radar } from "@/components/ui";
import v from "./vitrina.module.css";

const VISTAS = [
  { id: "menu", kicker: "Hoy en la dispensa", titulo: "Genéticas disponibles" },
  { id: "vienen", kicker: "Lo que se viene", titulo: "Próximamente" },
  { id: "talleres", kicker: "Comunidad", titulo: "Próximos talleres" },
  { id: "avisos", kicker: "Para tener en cuenta", titulo: "Avisos del club" },
] as const;

const DURACION = 9000;
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const diaSemana = (f: string) => DIAS[new Date(f + "T12:00:00").getDay()];
const TONO = { ok: "var(--ok)", warn: "var(--warn)", crit: "var(--crit)" };

export default function Vitrina() {
  const { stock } = useStore();
  const [vista, setVista] = useState(0);
  const [origen, setOrigen] = useState("");

  // Rotación automática: cada vista dura unos segundos y se reinicia si alguien toca un punto
  useEffect(() => {
    const id = setTimeout(() => setVista((x) => (x + 1) % VISTAS.length), DURACION);
    return () => clearTimeout(id);
  }, [vista]);

  // El QR apunta a la app del socio en el mismo servidor (se conoce recién en el navegador)
  useEffect(() => {
    const id = setTimeout(() => setOrigen(window.location.origin), 0);
    return () => clearTimeout(id);
  }, []);

  const V = VISTAS[vista];
  const purple = GEN.purple;

  return (
    <div className={v.root}>
      <header className={v.head}>
        <div>
          <div className={v.kicker}>{V.kicker}</div>
          <h1 className={v.titulo}>{V.titulo}</h1>
        </div>
        <div className={`${v.brand} ${v.brandDer}`}>
          Holistic Club
          <small>{HOY_LARGO.toUpperCase()}</small>
        </div>
      </header>

      <main key={V.id} className={v.vista}>
        {V.id === "menu" && (
          <div className={v.menu}>
            {GENETICAS_DISPONIBLES.map((g) => {
              const e = estadoVitrina(g.id, stock[g.id]);
              return (
                <article key={g.id} className={v.gen} style={{ "--c": g.color } as CSSProperties}>
                  <div className={v.genTipo}>{g.tipo} · {g.familia}</div>
                  <div className={v.genNom}>{g.nombre}</div>
                  <div className={v.genTxt}>{g.terp}. THC {g.thc}% · CBD {String(g.cbd).replace(".", ",")}%</div>
                  <div className={v.terps}>
                    {terpenosTop(g.id).map((x) => <span key={x.t} className={v.terp}>{x.t}</span>)}
                  </div>
                  <div className={v.radar}>
                    {/* El personaje del tipo de planta, como calco al costado del radar */}
                    <Image className={v.personaje} src={personajeDeTipo(g.tipo).imagen} alt={`Personaje ${personajeDeTipo(g.tipo).nombre}`} width={168} height={196} sizes="120px" loading="eager" />
                    <Radar axes={TERPENOS.map((t) => ({ label: t, value: g.terpenos[t], max: 0.75 }))} color={g.color} size={240} />
                  </div>
                  <div className={v.genTxt} style={{ fontSize: "0.92em" }}>Lo que más anotan los socios en su diario: {g.efectos.join(" y ").toLowerCase()}.</div>
                  <div className={v.estado}><i style={{ background: TONO[e.tono] }} />{e.texto}</div>
                </article>
              );
            })}
          </div>
        )}

        {V.id === "vienen" && (
          <div className={v.vienen}>
            <div className={v.hero} style={{ "--c": purple.color } as CSSProperties}>
              <div className={v.genTipo} style={{ "--c": purple.color } as CSSProperties}>{purple.tipo} · {purple.terp}</div>
              <div className={v.heroNom} style={{ color: purple.color }}>{purple.nombre}</div>
              <div className={v.genTxt} style={{ fontSize: "clamp(18px, 1.8vw, 28px)" }}>{purple.proxima}</div>
              <div className={v.terps}>
                {terpenosTop("purple").map((x) => <span key={x.t} className={v.terp}>{x.t}</span>)}
              </div>
              <div className={v.genTxt}>Primera tanda estimada: {fechaCorta(PROXIMA_COSECHA.purple.fecha)}.</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "clamp(12px, 1.6vw, 24px)" }}>
              {GENETICAS.filter((g) => g.disponible).sort((a, b) => PROXIMA_COSECHA[a.id].fecha.localeCompare(PROXIMA_COSECHA[b.id].fecha)).slice(0, 3).map((g) => (
                <div key={g.id} className={v.card} style={{ borderLeft: `6px solid ${g.color}` }}>
                  <div className={v.kicker} style={{ marginBottom: 0 }}>Nueva tanda · {fechaDiaMes(PROXIMA_COSECHA[g.id].fecha)}</div>
                  <div className={v.cardTit}>{g.nombre}</div>
                  <div className={v.genTxt}>{PROXIMA_COSECHA[g.id].detalle}.</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {V.id === "talleres" && (
          <div className={v.talleres}>
            {TALLERES.map((x) => (
              <div key={x.fecha} className={v.card}>
                <div className={v.fecha}>{fechaDiaMes(x.fecha)}<small>{diaSemana(x.fecha)} · {x.hora}</small></div>
                <div className={v.cardTit} style={{ marginTop: 10 }}>{x.titulo}</div>
                <div className={v.genTxt}>Con {x.quien}. Quedan {x.cupos} lugares.</div>
                <div className={v.genTxt} style={{ color: "var(--muted)" }}>Anotate desde la app del socio.</div>
              </div>
            ))}
          </div>
        )}

        {V.id === "avisos" && (
          <div className={v.avisos}>
            <div className={v.avisosLista}>
              {AVISOS.map((a) => (
                <div key={a.titulo} className={v.card}>
                  <div className={v.cardTit}>{a.titulo}</div>
                  <div className={v.genTxt}>{a.texto}</div>
                </div>
              ))}
            </div>
            <div className={v.qr}>
              {origen ? <QR value={`${origen}/socio`} size={150} /> : <div style={{ width: 166, height: 166 }} />}
              <div className={v.genTxt}>Escaneá y abrí tu app:<br />cupo, turnos y reservas.</div>
            </div>
          </div>
        )}
      </main>

      <footer className={v.foot}>
        <div className={v.dots} role="tablist" aria-label="Vistas de la vitrina">
          {VISTAS.map((x, i) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={i === vista}
              aria-label={x.titulo}
              className={`${v.dot} ${i === vista ? v.on : i < vista ? v.pasado : ""}`}
              style={{ "--dur": `${DURACION}ms` } as CSSProperties}
              onClick={() => setVista(i)}
            >
              <i key={i === vista ? `on-${vista}` : "off"} />
            </button>
          ))}
        </div>
        <span className="row" style={{ gap: 10 }}>
          <span>Las cantidades exactas y tu cupo se ven en la app · Datos de ejemplo</span>
          <IdeaTag>Vista de vitrina</IdeaTag>
        </span>
      </footer>
    </div>
  );
}
