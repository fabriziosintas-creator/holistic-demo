"use client";

// Vitrina de la sede: la TV de la entrada, armada como una transmisión de
// carrera y no como un tablero. Cada genética sale casi a pantalla completa con
// la macro de su flor en el duotono de su línea, cortada por la ola del bidón.
// A la izquierda, la torre de posiciones con todas las genéticas de hoy y su
// bandera (verde disponible, amarilla quedan pocos); a la derecha, los
// terpenos como telemetría: seis sectores fijos, como los de una vuelta, para
// comparar una genética con otra. Entre una vista y otra pasa la ola como
// cortina (GSAP). Rota sola y muestra el stock sin cantidades exactas.

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Bandera, type TipoBandera } from "@/components/carrera";
import { Ola } from "@/components/marca2/Ola";
import { PanelFoto, type LineaFoto } from "@/components/marca2/PanelFoto";
import { Cortina } from "@/components/pantallas/Cortina";
import { Sectores } from "@/components/pantallas/Sectores";
import { IdeaTag, QR } from "@/components/ui";
import { GEN, GENETICAS, GENETICAS_DISPONIBLES, TERPENOS, type Genetica, type GeneticaId } from "@/lib/data";
import { AVISOS, PROXIMA_COSECHA, TALLERES, estadoVitrina, terpenosTop } from "@/lib/data/operacion";
import { FOTOS, type Foto } from "@/lib/fotos";
import { HOY_LARGO, fechaCorta, fechaDiaMes, fmt } from "@/lib/format";
import { useStore } from "@/lib/store";
import { useMedia } from "@/lib/useMedia";
import v from "./vitrina.module.css";

gsap.registerPlugin(useGSAP, SplitText);

const VISTAS = [
  { id: "menu", corto: "Genéticas", kicker: "Hoy en la dispensa", titulo: "Genéticas disponibles" },
  { id: "vienen", corto: "Próximamente", kicker: "Lo que se viene", titulo: "Próximamente" },
  { id: "talleres", corto: "Talleres", kicker: "Comunidad", titulo: "Próximos talleres" },
  { id: "avisos", corto: "Avisos", kicker: "Para tener en cuenta", titulo: "Avisos del club" },
] as const;

const DURACION = 9000;
const DURACION_GEN = 7000;
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const diaSemana = (f: string) => DIAS[new Date(f + "T12:00:00").getDay()];
const dos = (n: number) => String(n).padStart(2, "0");
const enLista = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}` : xs.join(""));

// Cada genética sale en el duotono de una línea del bidón (como en el resto del sistema).
const LINEA: Record<GeneticaId, LineaFoto> = { gorilla: "verde", amnesia: "celeste", northern: "violeta", bluedream: "rosa", critical: "elite", purple: "elite" };

// c: color de la línea sobre negro · luz: la luz del duotono · pano: el color de
// la etiqueta impresa (tokens claros), para la cortina.
const COLOR: Record<LineaFoto, { c: string; luz: string; pano: string }> = {
  verde: { c: "var(--verde)", luz: "var(--luz-verde)", pano: "#258a4e" },
  celeste: { c: "var(--celeste)", luz: "var(--luz-celeste)", pano: "#217fae" },
  violeta: { c: "var(--violeta)", luz: "var(--luz-violeta)", pano: "#7356d0" },
  rosa: { c: "var(--rosa)", luz: "var(--luz-rosa)", pano: "#c8447e" },
  elite: { c: "var(--elite)", luz: "var(--luz-elite)", pano: "#c98a0e" },
  etiqueta: { c: "var(--verde)", luz: "var(--luz-etiqueta)", pano: "#0f3a22" },
};

// Tenemos una sola macro de flor: cada genética la muestra con otro encuadre
// (zoom, punto de anclaje y espejo), como cámaras distintas sobre la misma planta.
interface Encuadre { z: number; o: string; espejo?: boolean; y?: string }
const ENCUADRE: Record<GeneticaId, Encuadre> = {
  gorilla: { z: 1, o: "50% 40%" },
  amnesia: { z: 1.6, o: "40% 28%" },
  northern: { z: 1.3, o: "76% 42%", espejo: true },
  bluedream: { z: 2, o: "42% 48%" },
  critical: { z: 1.4, o: "30% 72%" },
  purple: { z: 1.55, o: "62% 34%", espejo: true },
};

const BANDERA: Record<"ok" | "warn" | "crit", TipoBandera> = { ok: "verde", warn: "amarilla", crit: "roja" };
const CORTO = { ok: "Disponible", warn: "Pocos frascos", crit: "Agotada" };

interface Diapo { vista: number; dur: number; linea: LineaFoto; gen?: GeneticaId }
const DIAPOS: Diapo[] = [
  ...GENETICAS_DISPONIBLES.map((g) => ({ vista: 0, dur: DURACION_GEN, linea: LINEA[g.id], gen: g.id })),
  { vista: 1, dur: DURACION, linea: "elite" },
  { vista: 2, dur: DURACION, linea: "verde" },
  { vista: 3, dur: DURACION, linea: "etiqueta" },
];
const PRIMERA = VISTAS.map((_, k) => DIAPOS.findIndex((d) => d.vista === k));

export default function Vitrina() {
  const { stock } = useStore();
  const quieto = useMedia("(prefers-reduced-motion: reduce)", false);
  const [i, setI] = useState(0);
  // Diapositiva pedida mientras la cortina la tapa (con movimiento reducido se cambia directo).
  const [pedido, setPedido] = useState<number | null>(null);
  const [origen, setOrigen] = useState("");
  const cortina = useRef<HTMLDivElement>(null);
  const tapada = useRef(false);

  // Rotación automática: cada diapositiva dura unos segundos y se reinicia si alguien toca una vista.
  useEffect(() => {
    const id = setTimeout(() => {
      const k = (i + 1) % DIAPOS.length;
      if (quieto) setI(k);
      else setPedido(k);
    }, DIAPOS[i].dur);
    return () => clearTimeout(id);
  }, [i, quieto]);

  // El QR apunta a la app del socio en el mismo servidor (se conoce recién en el navegador)
  useEffect(() => {
    const id = setTimeout(() => setOrigen(window.location.origin), 0);
    return () => clearTimeout(id);
  }, []);

  // La ola entra con el color de la línea que viene y tapa la pantalla; ahí se cambia la vista.
  useGSAP(
    () => {
      const el = cortina.current;
      if (pedido === null || !el) return;
      const destino = pedido;
      const linea = DIAPOS[destino].linea;
      gsap.set(el, { color: COLOR[linea].pano, "--h": linea === "etiqueta" ? "#f3f1ea" : "#0b0d0c" });
      gsap.fromTo(
        el,
        { xPercent: -100, visibility: "visible" },
        {
          xPercent: 0, duration: 0.55, ease: "power3.in", overwrite: "auto",
          onComplete: () => {
            tapada.current = true;
            setI(destino);
            setPedido(null);
          },
        },
      );
    },
    { dependencies: [pedido] },
  );

  // …y sigue de largo descubriendo la vista nueva.
  useGSAP(
    () => {
      const el = cortina.current;
      if (!el || !tapada.current) return;
      tapada.current = false;
      gsap.to(el, {
        xPercent: 100, duration: 0.7, delay: 0.06, ease: "power3.out", overwrite: "auto",
        onComplete: () => { gsap.set(el, { visibility: "hidden" }); },
      });
    },
    { dependencies: [i] },
  );

  function ir(k: number) {
    if (k === i || pedido !== null) return;
    if (quieto) setI(k);
    else setPedido(k);
  }

  const D = DIAPOS[i];
  const V = VISTAS[D.vista];

  return (
    <div className={`${v.root} oscuro oscuro-pagina`}>
      <header className={v.barra}>
        <div className={v.marca}>
          <Image src="/marca/holistic-logo-blanco.png" alt="Holistic" width={2000} height={408} sizes="(max-width: 999px) 130px, 210px" className={v.logo} />
          <span className={v.club}>Club</span>
        </div>
        <div className={v.sesion}>
          <span className={v.kicker}>{V.kicker}</span>
          <h1 className={v.titulo}>{V.titulo}</h1>
        </div>
        <span className={v.hoy}>{HOY_LARGO}</span>
      </header>

      <main key={i} className={v.escenario}>
        {D.vista === 0 && D.gen && <DiapoGenetica g={GEN[D.gen]} n={i + 1} dur={D.dur} stock={stock} />}
        {D.vista === 1 && <DiapoVienen dur={D.dur} />}
        {D.vista === 2 && <DiapoTalleres dur={D.dur} />}
        {D.vista === 3 && <DiapoAvisos dur={D.dur} origen={origen} />}
      </main>

      <footer className={v.pie}>
        <div className={v.vistas} role="tablist" aria-label="Vistas de la vitrina">
          {VISTAS.map((x, k) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={k === D.vista}
              aria-label={x.titulo}
              className={`${v.vistaBtn} ${k === D.vista ? v.on : ""}`}
              onClick={() => ir(PRIMERA[k])}
            >
              <span>{x.corto}</span>
              {/* Mini-sectores: uno por diapositiva de la vista, se llenan como la vuelta */}
              <span className={v.mini}>
                {DIAPOS.map((d, j) =>
                  d.vista === k ? (
                    <i
                      key={j}
                      className={j < i ? v.pasado : j === i ? v.ahora : undefined}
                      style={j === i ? ({ "--dur": `${d.dur}ms` } as CSSProperties) : undefined}
                    >
                      <b key={j === i ? `on-${i}` : "off"} />
                    </i>
                  ) : null,
                )}
              </span>
            </button>
          ))}
        </div>
        <p className={v.aviso}>Las cantidades exactas y tu cupo se ven en la app</p>
        <span className={v.demo}>
          Datos de ejemplo
          <IdeaTag>Vista de vitrina</IdeaTag>
        </span>
      </footer>

      <Cortina ref={cortina} />
    </div>
  );
}

/* ---------- La escena: foto duotono arriba, ola, banda negra abajo ---------- */

function Escena({ foto, linea, encuadre, dur, banda, izquierda, derecha, children }: {
  foto: Foto;
  linea: LineaFoto;
  encuadre?: Encuadre;
  dur: number;
  /** Alto de la banda negra (la "mitad" sin foto de la etiqueta). */
  banda: string;
  izquierda?: ReactNode;
  derecha?: ReactNode;
  children: ReactNode;
}) {
  const raiz = useRef<HTMLDivElement>(null);

  // Entrada de cada vista: la foto empuja lento como una cámara que se acerca,
  // el nombre llega letra por letra inclinado a 15° y se endereza (largada) y
  // los mini-sectores de la telemetría se prenden en orden.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(raiz);
        gsap.fromTo(q(`.${v.push}`), { scale: 1 }, { scale: 1.07, duration: dur / 1000 + 1.5, ease: "none" });
        const tl = gsap.timeline({ delay: 0.3, defaults: { ease: "power3.out" } });
        q("[data-split]").forEach((el) => {
          const partido = SplitText.create(el, { type: "words,chars" });
          tl.from(partido.chars, { x: -26, yPercent: 40, skewX: -15, opacity: 0, stagger: 0.024, duration: 0.55 }, 0);
        });
        tl.from(q("[data-entra]"), { x: -30, skewX: -10, opacity: 0, stagger: 0.07, duration: 0.5 }, 0.1);
        tl.from(q("[data-lleno]"), { opacity: 0.1, duration: 0.16, stagger: 0.012, ease: "none" }, 0.4);
      });
      return () => mm.revert();
    },
    { scope: raiz, dependencies: [dur] },
  );

  const col = COLOR[linea];
  const e = encuadre ?? { z: 1, o: "50% 50%" };
  return (
    <div
      ref={raiz}
      className={v.escena}
      style={{
        "--c": col.c, "--luz": col.luz, "--banda": banda,
        "--z": String(e.z), "--o": e.o, "--espejo": e.espejo ? "-1" : "1",
      } as CSSProperties}
    >
      <div className={v.foto}>
        <div className={v.push}>
          <PanelFoto foto={foto} linea={linea} sizes="100vw" enfoque={e.y ?? "50% 32%"} className={v.fotoZoom} />
        </div>
      </div>
      {izquierda && <div className={v.izq}>{izquierda}</div>}
      {derecha && <div className={v.der}>{derecha}</div>}
      <div className={v.banda}>
        <Ola sentido="horizontal" className={v.bandaOla} color="var(--bg)" />
        <div className={v.bandaIn}>{children}</div>
      </div>
    </div>
  );
}

/* ---------- Genéticas ---------- */

function DiapoGenetica({ g, n, dur, stock }: { g: Genetica; n: number; dur: number; stock: Record<GeneticaId, number> }) {
  const e = estadoVitrina(g.id, stock[g.id]);
  return (
    <Escena
      foto={FOTOS.tricomas}
      linea={LINEA[g.id]}
      encuadre={ENCUADRE[g.id]}
      dur={dur}
      banda="var(--banda-gen)"
      izquierda={<Torre actual={g.id} stock={stock} />}
      derecha={<Telemetria g={g} />}
    >
      <p className={v.ficha} data-entra>
        <b>{dos(n)}<span>/{dos(GENETICAS_DISPONIBLES.length)}</span></b>
        <span>{g.tipo} · {g.familia} · {g.terp}</span>
      </p>
      <h2 className={v.nombre} data-split>{g.nombre}</h2>
      <div className={v.lecturas} data-entra>
        <span className={v.lectura}><small>THC</small><b>{fmt(g.thc)}<em>%</em></b></span>
        <span className={v.lectura}><small>CBD</small><b>{fmt(g.cbd, 1)}<em>%</em></b></span>
        <span className={v.estado} data-tono={e.tono}>
          <Bandera tipo={BANDERA[e.tono]} className={v.estadoBandera} />
          <b>{e.texto}</b>
        </span>
      </div>
      <p className={v.diario} data-entra>Lo que más anotan los socios en su diario: {g.efectos.join(" y ").toLowerCase()}.</p>
    </Escena>
  );
}

/** Torre de posiciones de la transmisión: todas las genéticas de hoy, la que está en pantalla resaltada. */
function Torre({ actual, stock }: { actual: GeneticaId; stock: Record<GeneticaId, number> }) {
  return (
    <section className={v.placa} data-entra aria-label="Genéticas disponibles hoy">
      <header className={v.placaCab}>
        <span>Hoy en la dispensa</span>
        <span>{GENETICAS_DISPONIBLES.length}</span>
      </header>
      <ol className={v.torre}>
        {GENETICAS_DISPONIBLES.map((x, k) => {
          const ex = estadoVitrina(x.id, stock[x.id]);
          const c = COLOR[LINEA[x.id]];
          const on = x.id === actual;
          return (
            <li key={x.id} className={on ? v.torreOn : undefined} aria-current={on || undefined} style={{ "--c": c.c, "--luz": c.luz } as CSSProperties}>
              <span className={v.torrePos}>{k + 1}</span>
              <span className={v.torreNom}>{x.nombre}</span>
              <span className={v.torreEst}>
                <Bandera tipo={BANDERA[ex.tono]} className={v.torreBandera} />
                {CORTO[ex.tono]}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Terpenos como telemetría: seis sectores fijos; los tres que dominan van en el color de la línea. */
function Telemetria({ g }: { g: Genetica }) {
  const top = terpenosTop(g.id).map((x) => x.t);
  return (
    <section className={v.placa} data-entra aria-label={`Terpenos de ${g.nombre}`}>
      <header className={v.placaCab}>
        <span>Telemetría · terpenos</span>
        <span>% del peso seco</span>
      </header>
      <Sectores
        numerar
        className={v.telemetria}
        titulo={`Perfil de terpenos de ${g.nombre}`}
        max={0.75}
        filas={TERPENOS.map((t) => ({ id: t, rotulo: t, valor: g.terpenos[t], texto: fmt(g.terpenos[t], 2), destacado: top.includes(t) }))}
      />
      <p className={v.placaPie}>Dominan {enLista(top)}</p>
    </section>
  );
}

/* ---------- Próximamente ---------- */

function DiapoVienen({ dur }: { dur: number }) {
  const p = GEN.purple;
  const tandas = GENETICAS.filter((g) => g.disponible)
    .sort((a, b) => PROXIMA_COSECHA[a.id].fecha.localeCompare(PROXIMA_COSECHA[b.id].fecha))
    .slice(0, 3);
  return (
    <Escena
      foto={FOTOS.tricomas}
      linea={LINEA.purple}
      encuadre={ENCUADRE.purple}
      dur={dur}
      banda="var(--banda-gen)"
      izquierda={
        <section className={v.placa} data-entra aria-label="Nuevas tandas">
          <header className={v.placaCab}><span>Nuevas tandas</span></header>
          <ol className={v.tandas}>
            {tandas.map((g) => (
              <li key={g.id} style={{ "--c": COLOR[LINEA[g.id]].c } as CSSProperties}>
                <span className={v.tandaRot}>Nueva tanda · {fechaDiaMes(PROXIMA_COSECHA[g.id].fecha)}</span>
                <b className={v.tandaNom}>{g.nombre}</b>
                <span className={v.tandaTxt}>{PROXIMA_COSECHA[g.id].detalle}.</span>
              </li>
            ))}
          </ol>
        </section>
      }
      derecha={<Telemetria g={p} />}
    >
      <p className={v.ficha} data-entra><span>{p.tipo} · {p.terp}</span></p>
      <h2 className={v.nombre} data-split>{p.nombre}</h2>
      <p className={v.bajada} data-entra>{p.proxima}</p>
      <p className={v.diario} data-entra>Primera tanda estimada: {fechaCorta(PROXIMA_COSECHA.purple.fecha)}.</p>
    </Escena>
  );
}

/* ---------- Talleres: el calendario de fechas, como en el TC ---------- */

function DiapoTalleres({ dur }: { dur: number }) {
  return (
    <Escena foto={FOTOS.plantinManos} linea="verde" dur={dur} banda="var(--banda-alta)" encuadre={{ z: 1.15, o: "62% 60%", y: "50% 60%" }}>
      <ol className={v.fechas}>
        {TALLERES.map((x, k) => (
          <li key={x.fecha} className={v.fecha} data-entra>
            <span className={v.fechaRot}>Fecha {k + 1} · {diaSemana(x.fecha)} · {x.hora}</span>
            <b className={v.fechaDia}>{fechaDiaMes(x.fecha)}</b>
            <h2 className={v.fechaTit}>{x.titulo}</h2>
            <p>Con {x.quien}. Quedan {x.cupos} lugares.</p>
            <p className={v.fechaApp}>Anotate desde la app del socio.</p>
          </li>
        ))}
      </ol>
    </Escena>
  );
}

/* ---------- Avisos: comunicados de dirección de carrera + QR ---------- */

function DiapoAvisos({ dur, origen }: { dur: number; origen: string }) {
  return (
    <Escena foto={FOTOS.asfalto} linea="etiqueta" dur={dur} banda="var(--banda-alta)" encuadre={{ z: 1, o: "50% 50%", y: "50% 60%" }}>
      <div className={v.avisos}>
        <ol className={v.comunicados}>
          {AVISOS.map((a, k) => (
            <li key={a.titulo} className={v.comunicado} data-entra>
              <span className={v.comRot}>Comunicado {dos(k + 1)}</span>
              <h2 className={v.comTit}>{a.titulo}</h2>
              <p>{a.texto}</p>
            </li>
          ))}
        </ol>
        <div className={`claro ${v.qr}`} data-entra>
          <span className={v.qrRot}>Escaneá el QR</span>
          {origen ? <QR value={`${origen}/socio`} size={150} /> : <span className={v.qrHueco} />}
          <p>Escaneá y abrí tu app:<br />cupo, turnos y reservas.</p>
        </div>
      </div>
    </Escena>
  );
}
