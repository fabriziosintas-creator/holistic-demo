"use client";

// Sumate a Holistic (pantalla suelta, sin menú lateral): las preguntas del inicio
// para quien se quiere sumar. Mobile first: en escritorio se ve dentro de un marco
// de celular, con lo que va recibiendo Holistic al costado.

import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";
import { LINEA_INFO, LINEAS, tamTxt, type LineaNutri } from "@/lib/data/marca";
import {
  BIDONES, ESTADOS_REPRO, EXPERIENCIAS, FRECUENCIAS, LUGARES, MARCAS, MODALIDADES, MODOS, PROVINCIAS, SUSTRATOS, VACIAS, VENTAS,
  aliadoCercano, completo, consumoDeclarado, consumoEstimado, kitCiclo, lineaRecomendada, pasosPara, pesoTxt, proximaCompra,
  tramoGrowshop, volTxt, type Experiencia, type Modo, type Paso, type Respuestas,
} from "@/lib/data/sumate";
import { HOY, fechaCorta, fechaDiaMes, money, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import css from "./sumate.module.css";

type Pantalla = "intro" | Paso | "perfil";

const PERSONAJES = ["sativa", "indica", "hibrida", "ruderalis"];

/** "Todavía no cultivo" se dice distinto si va a retirar en el club o si va a empezar a cultivar. */
function tituloExperiencia(id: Experiencia, modo?: Modo): string {
  if (id === "nunca") return modo === "club" ? "No cultivo" : "Todavía no, voy a empezar";
  return EXPERIENCIAS.find((e) => e.id === id)?.titulo ?? "";
}

export default function SumatePage() {
  const [r, setR] = useState<Respuestas>(VACIAS);
  const [pantalla, setPantalla] = useState<Pantalla>("intro");
  return (
    <div className={css.stage}>
      <aside className={css.aside}>
        <div>
          <span className="demo-flag">Datos de ejemplo</span>
          <div className="phase">Pantalla · sumate a Holistic</div>
          <h1>Sumate a Holistic</h1>
          <p className="lead" style={{ marginBottom: 0 }}>Lo primero que ve quien se quiere sumar, desde su celular. Hasta seis preguntas, menos de dos minutos, y al final su perfil: la línea que le conviene, cuánto fertilizante usa por mes y cómo sigue.</p>
        </div>
        <Recibe r={r} />
        <p className="note">Las dosis, los precios y los tramos son de ejemplo. Probá distintas respuestas: el perfil cambia con cada una.</p>
      </aside>
      <Telefono r={r} setR={setR} pantalla={pantalla} setPantalla={setPantalla} />
    </div>
  );
}

/* ---------------- Lo que recibe Holistic (al costado) ---------------- */

function Recibe({ r }: { r: Respuestas }) {
  const modo = MODOS.find((m) => m.id === r.modo)?.titulo;
  const repro = ESTADOS_REPRO.find((e) => e.id === r.repro)?.titulo;
  const modalidad = MODALIDADES.find((m) => m.id === r.modalidad)?.titulo;
  const exp = r.experiencia ? tituloExperiencia(r.experiencia, r.modo) : undefined;
  const lugar = LUGARES.find((l) => l.id === r.lugar)?.titulo;
  const sustrato = SUSTRATOS.find((s) => s.id === r.sustrato)?.titulo;
  const marca = r.marca === "holistic" ? `Holistic ${r.lineas.join(", ")}`.trim() : r.marca === "otra" ? r.otraMarca || "Otra marca" : MARCAS.find((m) => m.id === r.marca)?.titulo;
  const decl = consumoDeclarado(r);
  const grow = r.modo === "growshop";
  const filas: [string, ReactNode][] = grow
    ? [
        ["Cómo se suma", modo],
        ["Edad y zona", r.edad && r.provincia ? `${r.edad} años · ${[r.localidad, r.provincia].filter(Boolean).join(", ")}` : undefined],
        ["Local", r.local || undefined],
        ["Ya vende Holistic", r.vendeHolistic === undefined ? undefined : r.vendeHolistic ? "Sí" : "No"],
        ["Unidades por mes", VENTAS.find((v) => v.id === r.ventaMes)?.titulo],
      ]
    : [
        ["Cómo se suma", modo],
        ["REPROCANN", repro ? [repro, modalidad, r.vence ? `vence ${fechaCorta(r.vence)}` : null].filter(Boolean).join(" · ") : undefined],
        ["Edad y zona", r.edad && r.provincia ? `${r.edad} años · ${[r.localidad, r.provincia].filter(Boolean).join(", ")}` : undefined],
        ["Experiencia", exp],
        ["Cultivo", lugar && sustrato ? `${lugar} · ${r.m2} m² · ${r.plantas} plantas · ${sustrato}` : undefined],
        ["Fertilizante", marca],
        ["Usa por mes", decl ? `≈ ${volTxt(decl)}` : r.bidon === 0 ? "No sabe (lo calculamos)" : undefined],
      ];
  return (
    <div className={css.recibe}>
      <h2>Lo que recibe Holistic</h2>
      {filas.map(([k, v]) => (
        <div key={k} className={css.recibeFila}>
          <span>{k}</span>
          {v ? <b key={String(v)}>{v}</b> : <i>—</i>}
        </div>
      ))}
    </div>
  );
}

/* ---------------- El celular ---------------- */

function Telefono({ r, setR, pantalla, setPantalla }: { r: Respuestas; setR: (r: Respuestas) => void; pantalla: Pantalla; setPantalla: (p: Pantalla) => void }) {
  const pantallaRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pasos = pasosPara(r);
  const esPaso = pantalla !== "intro" && pantalla !== "perfil";
  const idx = esPaso ? pasos.indexOf(pantalla) : -1;

  const ir = (p: Pantalla) => {
    if (timer.current) clearTimeout(timer.current);
    setPantalla(p);
    pantallaRef.current?.scrollTo({ top: 0 });
    if (window.innerWidth <= 520) window.scrollTo({ top: 0 });
  };
  const siguiente = (nr: Respuestas, desde: Paso) => {
    const ps = pasosPara(nr);
    const i = ps.indexOf(desde);
    ir(i + 1 < ps.length ? ps[i + 1] : "perfil");
  };
  const atras = () => {
    if (!esPaso) return;
    ir(idx > 0 ? pasos[idx - 1] : "intro");
  };
  const cambiar = (c: Partial<Respuestas>, avanzar?: Paso) => {
    const nr = { ...r, ...c };
    setR(nr);
    if (avanzar) {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => siguiente(nr, avanzar), 260);
    }
  };
  const reiniciar = () => {
    setR(VACIAS);
    ir("intro");
  };

  const avance = esPaso ? (idx + (completo(pantalla, r) ? 1 : 0)) / pasos.length : pantalla === "perfil" ? 1 : 0;

  return (
    <div className={css.phone}>
      <div className={css.notch} aria-hidden="true" />
      <div className={css.status} aria-hidden="true"><span>17:05</span><span>5G ▮▮▮ 82%</span></div>
      <header className={css.head}>
        <div className={css.brand}>HOLISTIC<small>SUMATE</small></div>
        {esPaso && <span className={css.cuenta}>Pregunta {idx + 1} de {pasos.length}</span>}
        {pantalla === "perfil" && <span className={css.cuenta}>Tu perfil</span>}
      </header>
      <div className={css.progreso} aria-hidden="true"><i style={{ width: `${avance * 100}%` }} /></div>

      <div className={css.screen} ref={pantallaRef}>
        <div key={pantalla} className={css.entra}>
          {pantalla === "intro" && <Intro onEmpezar={() => ir("modo")} />}
          {pantalla === "modo" && <PreguntaModo r={r} cambiar={cambiar} />}
          {pantalla === "reprocann" && <PreguntaRepro r={r} cambiar={cambiar} />}
          {pantalla === "datos" && <PreguntaDatos r={r} cambiar={cambiar} />}
          {pantalla === "experiencia" && <PreguntaExperiencia r={r} cambiar={cambiar} />}
          {pantalla === "cultivo" && <PreguntaCultivo r={r} cambiar={cambiar} />}
          {pantalla === "fertilizantes" && <PreguntaFertilizantes r={r} cambiar={cambiar} />}
          {pantalla === "local" && <PreguntaLocal r={r} cambiar={cambiar} />}
          {pantalla === "perfil" && <Perfil r={r} onEditar={() => ir(pasos[pasos.length - 1])} onReiniciar={reiniciar} />}
        </div>
      </div>

      {esPaso && (
        <footer className={css.acciones}>
          <button type="button" className="btn ghost" onClick={atras}>Atrás</button>
          <button type="button" className="btn green" disabled={!completo(pantalla, r)} onClick={() => siguiente(r, pantalla)}>
            {idx === pasos.length - 1 ? "Ver mi perfil" : "Siguiente"}
          </button>
        </footer>
      )}
    </div>
  );
}

/* ---------------- Piezas ---------------- */

type Cambiar = (c: Partial<Respuestas>, avanzar?: Paso) => void;

function Pregunta({ titulo, ayuda, children }: { titulo: string; ayuda?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div>
        <h2 className={css.pregunta}>{titulo}</h2>
        {ayuda && <p className={css.ayuda}>{ayuda}</p>}
      </div>
      {children}
    </>
  );
}

function Opcion({ on, titulo, desc, onClick }: { on: boolean; titulo: string; desc?: string; onClick: () => void }) {
  return (
    <button type="button" className={`${css.opcion} ${on ? css.opcionOn : ""}`} onClick={onClick} aria-pressed={on}>
      <span className={css.marca} aria-hidden="true" />
      <span className={css.opcionTxt}>
        <b>{titulo}</b>
        {desc && <small>{desc}</small>}
      </span>
    </button>
  );
}

function Chips<T extends string | number>({ opciones, valor, onElegir, etiqueta }: { opciones: { id: T; titulo: string }[]; valor?: T; onElegir: (v: T) => void; etiqueta: string }) {
  return (
    <div className="chips" role="group" aria-label={etiqueta}>
      {opciones.map((o) => (
        <button key={String(o.id)} type="button" className={`chip ${valor === o.id ? "on" : ""}`} aria-pressed={valor === o.id} onClick={() => onElegir(o.id)}>{o.titulo}</button>
      ))}
    </div>
  );
}

function Contador({ valor, min, max, paso, unidad, etiqueta, onCambiar }: { valor: number; min: number; max: number; paso: number; unidad: string; etiqueta: string; onCambiar: (v: number) => void }) {
  const fijar = (v: number) => onCambiar(Math.min(max, Math.max(min, Math.round(v / paso) * paso)));
  return (
    <div className={css.contador}>
      <span className={css.contLab}>{etiqueta}</span>
      <div className={css.contCtrl}>
        <button type="button" onClick={() => fijar(valor - paso)} disabled={valor <= min} aria-label={`Menos ${etiqueta.toLowerCase()}`}>−</button>
        <span className={css.contNum} aria-live="polite">{String(valor).replace(".", ",")}<small>{unidad}</small></span>
        <button type="button" onClick={() => fijar(valor + paso)} disabled={valor >= max} aria-label={`Más ${etiqueta.toLowerCase()}`}>+</button>
      </div>
    </div>
  );
}

function Campo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className={css.campo}>
      <span className={css.campoTit}>{titulo}</span>
      {children}
    </div>
  );
}

/* ---------------- Inicio ---------------- */

function Intro({ onEmpezar }: { onEmpezar: () => void }) {
  return (
    <div className={css.intro}>
      <div className={css.personajes} aria-hidden="true">
        {PERSONAJES.map((p, i) => (
          <Image key={p} src={`/marca/personajes/${p}.png`} alt="" width={84} height={98} style={{ animationDelay: `${i * 0.35}s` }} priority={i < 2} />
        ))}
      </div>
      <div>
        <h2 className={css.hola}>Sumate a Holistic</h2>
        <p className={css.ayuda}>Contanos cómo cultivás y te armamos tu perfil: qué línea te conviene, cuánto fertilizante usás por mes y cómo seguís.</p>
      </div>
      <div className={css.lista}>
        <span>Hasta 6 preguntas, menos de 2 minutos</span>
        <span>Sin fotos ni documentos en este paso</span>
        <span>Tus datos se guardan cifrados (Ley 25.326)</span>
      </div>
      <button type="button" className="btn green" style={{ width: "100%", padding: "13px 16px" }} onClick={onEmpezar}>Empezar</button>
      <p className="tiny muted" style={{ margin: 0, textAlign: "center" }}>Solo para mayores de 18 años.</p>
    </div>
  );
}

/* ---------------- Preguntas ---------------- */

function PreguntaModo({ r, cambiar }: { r: Respuestas; cambiar: Cambiar }) {
  return (
    <Pregunta titulo="¿Cómo te querés sumar?" ayuda="Elegí la que más se parezca a lo tuyo. Según esto vemos qué te preguntamos después.">
      <div className={css.opciones}>
        {MODOS.map((m) => <Opcion key={m.id} on={r.modo === m.id} titulo={m.titulo} desc={m.desc} onClick={() => cambiar({ modo: m.id }, "modo")} />)}
      </div>
    </Pregunta>
  );
}

function PreguntaRepro({ r, cambiar }: { r: Respuestas; cambiar: Cambiar }) {
  const terceros = r.modo === "terceros";
  return (
    <Pregunta
      titulo={terceros ? "¿Estás inscripto en el REPROCANN?" : "¿Tenés REPROCANN?"}
      ayuda="Es el registro del Programa de Cannabis (Ley 27.350). Si todavía no lo tenés, te ayudamos a tramitarlo."
    >
      <div className={css.opciones}>
        {ESTADOS_REPRO.map((e) => (
          <Opcion key={e.id} on={r.repro === e.id} titulo={e.titulo} desc={e.desc} onClick={() => cambiar(e.id === "vigente" ? { repro: e.id } : { repro: e.id, modalidad: undefined, vence: "" })} />
        ))}
      </div>
      {r.repro === "vigente" && (
        <div className={css.sub}>
          <Campo titulo="¿Qué modalidad figura en tu credencial?">
            <Chips etiqueta="Modalidad del REPROCANN" opciones={MODALIDADES} valor={r.modalidad} onElegir={(m) => cambiar({ modalidad: m })} />
          </Campo>
          <Campo titulo="¿Cuándo vence? (opcional)">
            <input type="date" value={r.vence} min={HOY} max={sumarDias(HOY, 365 * 3)} onChange={(e) => cambiar({ vence: e.target.value })} aria-label="Fecha de vencimiento del REPROCANN" />
            <span className="tiny muted">Te avisamos antes de que venza para que lo renueves a tiempo.</span>
          </Campo>
        </div>
      )}
      {r.modo === "club" && (r.repro === "quiero" || r.repro === "no") && (
        <p className={css.aviso}>Para retirar en el club hace falta el REPROCANN vigente. Te pasamos un turno con un médico de la red y, mientras tanto, quedás en la lista de espera.</p>
      )}
    </Pregunta>
  );
}

function PreguntaDatos({ r, cambiar }: { r: Respuestas; cambiar: Cambiar }) {
  const edad = Number(r.edad);
  const menor = r.edad !== "" && edad < 18;
  return (
    <Pregunta titulo="¿Cuántos años tenés y dónde vivís?" ayuda="La zona nos sirve para el envío, el growshop más cercano y el clima si cultivás afuera.">
      <div className={css.sub}>
        <Campo titulo="Edad">
          <input type="number" inputMode="numeric" min={18} max={110} placeholder="Por ejemplo, 32" value={r.edad} onChange={(e) => cambiar({ edad: e.target.value.slice(0, 3) })} aria-label="Edad" aria-invalid={menor} />
          {menor && <span className="tiny crit-text">Para sumarte tenés que ser mayor de 18 años.</span>}
        </Campo>
        <Campo titulo="Provincia">
          <select value={r.provincia} onChange={(e) => cambiar({ provincia: e.target.value })} aria-label="Provincia">
            <option value="">Elegí tu provincia</option>
            {PROVINCIAS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </Campo>
        <Campo titulo="Localidad o barrio (opcional)">
          <input type="text" placeholder="Por ejemplo, Rosario" value={r.localidad} onChange={(e) => cambiar({ localidad: e.target.value })} aria-label="Localidad o barrio" maxLength={60} />
        </Campo>
      </div>
    </Pregunta>
  );
}

function PreguntaExperiencia({ r, cambiar }: { r: Respuestas; cambiar: Cambiar }) {
  const club = r.modo === "club";
  return (
    <Pregunta titulo="¿Hace cuánto cultivás?" ayuda={club ? "Si no cultivás, no pasa nada: el club cultiva por vos." : "Con esto sabemos cuánta guía darte."}>
      <div className={css.opciones}>
        {EXPERIENCIAS.map((e) => (
          <Opcion
            key={e.id}
            on={r.experiencia === e.id}
            titulo={tituloExperiencia(e.id, r.modo)}
            onClick={() => cambiar({ experiencia: e.id }, "experiencia")}
          />
        ))}
      </div>
    </Pregunta>
  );
}

function PreguntaCultivo({ r, cambiar }: { r: Respuestas; cambiar: Cambiar }) {
  const empieza = r.experiencia === "nunca";
  const maxPlantas = r.modo === "terceros" ? 60 : 30;
  return (
    <Pregunta titulo={empieza ? "¿Cómo va a ser tu cultivo?" : "¿Cómo es tu cultivo?"} ayuda="Si tenés más de un espacio, contanos el principal.">
      <div className={css.sub}>
        <Campo titulo="¿Dónde?">
          <Chips etiqueta="Dónde cultivás" opciones={LUGARES} valor={r.lugar} onElegir={(v) => cambiar({ lugar: v })} />
        </Campo>
        <div className={css.dos}>
          <Contador etiqueta="Superficie" unidad="m²" valor={r.m2} min={0.5} max={50} paso={0.5} onCambiar={(v) => cambiar({ m2: v })} />
          <Contador etiqueta="Plantas por ciclo" unidad="" valor={r.plantas} min={1} max={maxPlantas} paso={1} onCambiar={(v) => cambiar({ plantas: v })} />
        </div>
        <Campo titulo="¿En qué?">
          <Chips etiqueta="Sustrato" opciones={SUSTRATOS} valor={r.sustrato} onElegir={(v) => cambiar({ sustrato: v })} />
        </Campo>
      </div>
    </Pregunta>
  );
}

function PreguntaFertilizantes({ r, cambiar }: { r: Respuestas; cambiar: Cambiar }) {
  const decl = consumoDeclarado(r);
  const togglearLinea = (l: LineaNutri) => cambiar({ lineas: r.lineas.includes(l) ? r.lineas.filter((x) => x !== l) : [...r.lineas, l] });
  return (
    <Pregunta titulo="¿Qué fertilizantes usás y cuánto?" ayuda="Si no sabés cuántos litros usás, decinos qué bidón comprás y cada cuánto: la cuenta la hacemos nosotros.">
      <div className={css.sub}>
        <Campo titulo="Marca">
          <Chips
            etiqueta="Marca de fertilizante"
            opciones={MARCAS}
            valor={r.marca}
            onElegir={(v) => cambiar(v === "ninguno" ? { marca: v, lineas: [], bidon: undefined, cadaMeses: undefined } : { marca: v, lineas: v === "holistic" ? r.lineas : [] })}
          />
        </Campo>
        {r.marca === "holistic" && (
          <Campo titulo="¿Qué línea? (podés marcar más de una)">
            <div className="chips" role="group" aria-label="Líneas Holistic">
              {LINEAS.map((l) => (
                <button key={l} type="button" className={`chip ${r.lineas.includes(l) ? "on" : ""}`} aria-pressed={r.lineas.includes(l)} onClick={() => togglearLinea(l)}>
                  <i className={css.punto} style={{ background: LINEA_INFO[l].color }} /> {l}
                </button>
              ))}
            </div>
          </Campo>
        )}
        {r.marca === "otra" && (
          <Campo titulo="¿Cuál? (opcional)">
            <input type="text" placeholder="Nombre de la marca" value={r.otraMarca} onChange={(e) => cambiar({ otraMarca: e.target.value })} aria-label="Otra marca" maxLength={40} />
          </Campo>
        )}
        {r.marca && r.marca !== "ninguno" && (
          <>
            <Campo titulo="¿Qué tamaño de bidón comprás?">
              <Chips etiqueta="Tamaño del bidón" opciones={BIDONES.map((b) => ({ id: b.ml, titulo: b.titulo }))} valor={r.bidon} onElegir={(v) => cambiar({ bidon: v, cadaMeses: v === 0 ? undefined : r.cadaMeses })} />
            </Campo>
            {r.bidon !== undefined && r.bidon > 0 && (
              <Campo titulo="¿Cada cuánto lo comprás?">
                <Chips etiqueta="Cada cuánto lo comprás" opciones={FRECUENCIAS.map((f) => ({ id: f.meses, titulo: f.titulo }))} valor={r.cadaMeses} onElegir={(v) => cambiar({ cadaMeses: v })} />
              </Campo>
            )}
            {decl !== null && (
              <div className={css.calculo} key={decl}>
                <span>Usás unos</span>
                <b>{volTxt(decl)}</b>
                <span>por mes</span>
              </div>
            )}
            {r.bidon === 0 && <p className={css.ayuda} style={{ margin: 0 }}>No hay problema: lo calculamos con tus plantas, tus m² y la tabla de dosis.</p>}
          </>
        )}
        {r.marca === "ninguno" && <p className={css.ayuda} style={{ margin: 0 }}>En tu perfil te decimos qué línea te conviene y cuánto vas a usar.</p>}
      </div>
    </Pregunta>
  );
}

function PreguntaLocal({ r, cambiar }: { r: Respuestas; cambiar: Cambiar }) {
  return (
    <Pregunta titulo="Contanos de tu growshop" ayuda="Con esto te decimos en qué tramo de precios arrancás.">
      <div className={css.sub}>
        <Campo titulo="Nombre del local (opcional)">
          <input type="text" placeholder="Por ejemplo, Growshop del Centro" value={r.local} onChange={(e) => cambiar({ local: e.target.value })} aria-label="Nombre del local" maxLength={50} />
        </Campo>
        <Campo titulo="¿Ya vendés Holistic?">
          <Chips etiqueta="Ya vende Holistic" opciones={[{ id: "si", titulo: "Sí" }, { id: "no", titulo: "Todavía no" }]} valor={r.vendeHolistic === undefined ? undefined : r.vendeHolistic ? "si" : "no"} onElegir={(v) => cambiar({ vendeHolistic: v === "si" })} />
        </Campo>
        <Campo titulo="¿Cuántas unidades de fertilizante vendés por mes, de todas las marcas?">
          <Chips etiqueta="Unidades por mes" opciones={VENTAS} valor={r.ventaMes} onElegir={(v) => cambiar({ ventaMes: v })} />
        </Campo>
      </div>
    </Pregunta>
  );
}

/* ---------------- Perfil ---------------- */

function Tarjeta({ titulo, children, tono }: { titulo: string; children: ReactNode; tono?: "hl" }) {
  return (
    <section className={`${css.tile} ${tono === "hl" ? css.tileHl : ""}`}>
      <h3 className={css.tileTit}>{titulo}</h3>
      {children}
    </section>
  );
}

function Perfil({ r, onEditar, onReiniciar }: { r: Respuestas; onEditar: () => void; onReiniciar: () => void }) {
  const st = useStore();
  const [nombre, setNombre] = useState("");
  const [tel, setTel] = useState("");
  const [guardado, setGuardado] = useState<string | null>(null);
  const grow = r.modo === "growshop";
  const cultiva = !grow && !!r.lugar && !!r.sustrato;
  const rec = lineaRecomendada(r);
  const est = cultiva ? consumoEstimado(r, rec.linea) : null;
  const kit = est ? kitCiclo(est) : null;
  const decl = consumoDeclarado(r);
  const proxima = proximaCompra(r);
  const aliado = aliadoCercano(r);
  const zona = [r.localidad, r.provincia].filter(Boolean).join(", ");
  const telOk = tel.replace(/\D/g, "").length >= 8;
  const puedeGuardar = nombre.trim().length >= 2 && telOk;

  const sigue: string[] = [];
  if (grow) {
    const t = r.ventaMes ? tramoGrowshop(r.ventaMes) : null;
    sigue.push(`El equipo mayorista te escribe para dar de alta ${r.local ? r.local : "tu local"}.`);
    if (t) sigue.push(`Con ese volumen arrancás como ${t.nombre}: ${Math.round(t.desc * 100)}% de descuento sobre la lista.`);
    if (r.vendeHolistic === false) sigue.push("Te mandamos el material para el mostrador y una capacitación para tu equipo.");
  } else {
    if (r.modo === "club") {
      if (r.repro === "vigente") sigue.push("Quedás en la lista de espera del club, con prioridad por tener el REPROCANN vigente.");
      else if (r.repro === "tramite") sigue.push("Quedás en la lista de espera del club. Cuando te llegue el REPROCANN, avisanos: te sube en la fila.");
      else sigue.push("Te pasamos un turno con un médico de la red para tramitar el REPROCANN. Mientras tanto, quedás en la lista de espera del club.");
      sigue.push("Si te recomienda un socio, pedile que te avale: también te sube en la fila.");
      sigue.push("Cuando se libera un lugar te avisamos por WhatsApp y tenés 48 h para completar el alta: foto del DNI y del REPROCANN y tu firma.");
    } else if (r.repro === "quiero" || r.repro === "no") {
      sigue.push("Para cultivar con respaldo legal te conviene el REPROCANN: te pasamos un turno con un médico de la red.");
    }
    if (r.repro === "vigente" && r.vence) sigue.push(`Te avisamos 60, 30 y 7 días antes de que venza tu REPROCANN (${fechaCorta(r.vence)}).`);
    if (cultiva) sigue.push(`Plan de nutrición semana a semana con la línea ${rec.linea} para tus ${r.plantas} ${r.plantas === 1 ? "planta" : "plantas"}.`);
    if (cultiva && (r.experiencia === "nunca" || r.experiencia === "menos1")) sigue.push("Te sumamos al curso para empezar de la Academia Holistic.");
    if (cultiva) sigue.push(aliado ? `Tu growshop aliado más cercano: ${aliado.nombre}.` : `Te lo mandamos por envío a ${zona || "tu casa"}.`);
  }

  const resumen = [
    MODOS.find((m) => m.id === r.modo)?.titulo,
    !grow && r.repro ? `REPROCANN: ${ESTADOS_REPRO.find((e) => e.id === r.repro)?.titulo.toLowerCase()}` : null,
    zona || null,
    !grow && r.experiencia ? tituloExperiencia(r.experiencia, r.modo) : null,
  ].filter(Boolean) as string[];

  const agregarKit = () => {
    if (!kit) return;
    st.agregarAlCarrito(kit.items.map((i) => ({ prodId: i.prodId, tam: i.tam, precio: i.unitario, unidades: i.unidades })));
    st.toast(`Kit ${rec.linea} agregado al carrito del growshop`);
  };
  const guardar = () => {
    const n = nombre.trim().split(/\s+/)[0];
    setGuardado(n);
    st.toast(`Listo, ${n}. Te mandamos tu perfil por WhatsApp.`);
  };

  return (
    <>
      <div>
        <h2 className={css.hola}>Tu perfil</h2>
        <div className={css.resumen}>{resumen.map((x) => <span key={x}>{x}</span>)}</div>
      </div>

      {cultiva && est && (
        <>
          <Tarjeta titulo="Tu línea" tono="hl">
            <div className={css.linea}>
              <i style={{ background: LINEA_INFO[rec.linea].color }} aria-hidden="true" />
              <div>
                <b>Línea {rec.linea}</b>
                <span>{LINEA_INFO[rec.linea].desc}</span>
              </div>
            </div>
            <p className={css.ayuda} style={{ margin: "10px 0 0" }}>{rec.motivo}</p>
          </Tarjeta>

          <Tarjeta titulo="Cuánto fertilizante usás">
            <div className={css.numeros}>
              <div>
                <span className={css.numLab}>Según la tabla Holistic</span>
                <b className={css.num}>{rec.linea === "Pro" ? pesoTxt(est.gMes) : volTxt(est.mlMes)}</b>
                <span className={css.numSub}>por mes{rec.linea === "Pro" && est.mlMes > 0 ? ` + ${volTxt(est.mlMes)} de complementos` : ""}</span>
              </div>
              <div>
                <span className={css.numLab}>Lo que comprás</span>
                <b className={css.num}>{decl ? volTxt(decl) : "—"}</b>
                <span className={css.numSub}>{decl ? `por mes (${volTxt(r.bidon!)} cada ${r.cadaMeses === 1 ? "mes" : `${r.cadaMeses} meses`})` : r.marca === "ninguno" ? "todavía no usás" : "no lo sabías"}</span>
              </div>
            </div>
            <p className={css.ayuda} style={{ margin: "10px 0 0" }}>
              Un ciclo completo son {est.semanas} semanas.{" "}
              {proxima ? `Te avisamos antes de que se te termine: alrededor del ${fechaDiaMes(proxima)}.` : "Te avisamos cuando se te esté por terminar."}
            </p>
          </Tarjeta>

          {kit && (
            <Tarjeta titulo={`Kit ${rec.linea} para un ciclo`}>
              <div className={css.kit}>
                {kit.items.map((i) => (
                  <div key={`${i.prodId}-${i.tam}`} className={css.kitFila}>
                    <span>{i.nombre} <small>{i.unidades} × {tamTxt(i.prodId, i.tam)}</small></span>
                    <span className="mono">{money(i.precio)}</span>
                  </div>
                ))}
              </div>
              <div className={css.kitTotal}>
                <span><s className="muted">{money(kit.lista)}</s> <b>{money(kit.conDescuento)}</b></span>
                <span className="tiny muted">12% menos por kit · suma {kit.puntos} Holistic Points</span>
              </div>
              <button type="button" className="btn ghost sm" style={{ marginTop: 10, width: "100%" }} onClick={agregarKit}>Agregar el kit al carrito</button>
            </Tarjeta>
          )}
        </>
      )}

      <Tarjeta titulo="Cómo seguís">
        <ol className={css.sigue}>
          {sigue.map((s) => <li key={s}>{s}</li>)}
        </ol>
      </Tarjeta>

      {guardado ? (
        <div className={css.listo}>
          <span className={css.check} aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
          <b>¡Listo, {guardado}!</b>
          <span className="small muted">Te mandamos tu perfil por WhatsApp. Cualquier cosa, respondé ese mensaje.</span>
          <button type="button" className="btn ghost sm" onClick={onReiniciar}>Empezar de nuevo</button>
        </div>
      ) : (
        <Tarjeta titulo="Guardá tu perfil">
          <div className={css.sub}>
            <Campo titulo="Nombre">
              <input type="text" autoComplete="given-name" placeholder="¿Cómo te llamás?" value={nombre} onChange={(e) => setNombre(e.target.value)} aria-label="Nombre" maxLength={40} />
            </Campo>
            <Campo titulo="WhatsApp">
              <input type="tel" autoComplete="tel" inputMode="tel" placeholder="11 2345 6789" value={tel} onChange={(e) => setTel(e.target.value)} aria-label="WhatsApp" maxLength={20} />
            </Campo>
            <button type="button" className="btn green" disabled={!puedeGuardar} onClick={guardar}>Guardar mi perfil</button>
            <button type="button" className="btn ghost sm" onClick={onEditar}>Cambiar respuestas</button>
          </div>
        </Tarjeta>
      )}
    </>
  );
}
