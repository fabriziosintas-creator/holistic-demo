"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Avatar, CarnetDigital } from "@/components/club/piezas";
import { marcarEnviado } from "@/components/club/useClub";
import { AlertBox, IdeaTag, PageHead, Pill } from "@/components/ui";
import { GENETICAS_DISPONIBLES, OBJETIVOS, type Objetivo, type Socio } from "@/lib/data";
import { LISTA_ESPERA, firma, ordenarEspera } from "@/lib/data/club";
import { HOY, dias, fechaCorta, horaAhora } from "@/lib/format";
import { useStore } from "@/lib/store";
import css from "./alta.module.css";

type Paso = 0 | 1 | 2 | 3 | 4;
const PASOS = ["DNI", "REPROCANN", "Consentimientos", "Padrino", "Aprobación"];

interface Dni { nombre: string; apellido: string; dni: string; nacimiento: string; domicilio: string }
interface Repro { titular: string; dni: string; numero: string; vence: string; modalidad: string; cupo: number; medico: string }

const ASPIRANTE = ordenarEspera(LISTA_ESPERA)[0];
const OCR_DNI: Dni = { nombre: ASPIRANTE.nombre.split(" ")[0], apellido: "V••••", dni: "3•.•••.482", nacimiento: "1988-06-14", domicilio: "CABA" };
const OCR_REPRO: Repro = { titular: `${ASPIRANTE.nombre.split(" ")[0]} V••••`, dni: "3•.•••.482", numero: "RC-2026-•••91", vence: "2027-09-30", modalidad: "Cultivo solidario a través de ONG", cupo: 30, medico: "Dr. Ramiro T. (red de médicos)" };

const DOCS = [
  { id: "reglamento", titulo: "Reglamento interno", texto: "Retiros solo para uso personal, dentro del cupo autorizado. No se puede vender, prestar ni regalar lo retirado. Cuota mensual y participación en asambleas." },
  { id: "informado", titulo: "Consentimiento informado", texto: "Declaro que tengo indicación médica y autorización REPROCANN vigente (Ley 27.350). El club registra y acompaña, no reemplaza a mi médico." },
  { id: "datos", titulo: "Política de datos personales", texto: "Mis datos se guardan cifrados (Ley 25.326). Los de salud solo los ve quien yo autorice, y puedo pedir que se borren cuando quiera." },
];

type EstadoOCR = "vacio" | "leyendo" | "listo";

function useOCR(campos: number) {
  const [estado, setEstado] = useState<EstadoOCR>("vacio");
  const [prog, setProg] = useState(0);
  const [foto, setFoto] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);
  const leer = (f: string) => {
    if (timer.current) clearInterval(timer.current);
    setFoto(f);
    setEstado("leyendo");
    setProg(0);
    let p = 0;
    timer.current = setInterval(() => {
      p += 4;
      setProg(Math.min(100, p));
      if (p >= 100) {
        if (timer.current) clearInterval(timer.current);
        setEstado("listo");
      }
    }, 70);
  };
  const visible = (i: number) => estado === "listo" || prog >= ((i + 1) / (campos + 1)) * 100;
  return { estado, prog, foto, leer, visible };
}

export default function AltaPage() {
  const st = useStore();
  const [paso, setPaso] = useState<Paso>(0);
  const [inicio, setInicio] = useState<number | null>(null);
  const [duracion, setDuracion] = useState<number | null>(null);
  const [dni, setDni] = useState<Dni>(OCR_DNI);
  const [repro, setRepro] = useState<Repro>(OCR_REPRO);
  const [acepta, setAcepta] = useState<Record<string, boolean>>({});
  const [abierto, setAbierto] = useState<string | null>(null);
  const [firmado, setFirmado] = useState(false);
  const [compartir, setCompartir] = useState(true);
  const [busca, setBusca] = useState("");
  const [padrino, setPadrino] = useState<number | null>(ASPIRANTE.padrino ?? null);
  const [objetivo, setObjetivo] = useState<Objetivo>(ASPIRANTE.objetivo);
  const [cultiva, setCultiva] = useState(false);
  const [nuevo, setNuevo] = useState<Socio | null>(null);
  const ocrDni = useOCR(5);
  const ocrRepro = useOCR(7);

  const arrancar = () => {
    if (inicio === null) setInicio(Date.now());
  };
  const elegirFoto = (e: React.ChangeEvent<HTMLInputElement>, cual: "dni" | "repro") => {
    const f = e.target.files?.[0];
    if (!f) return;
    arrancar();
    const url = URL.createObjectURL(f);
    if (cual === "dni") { setDni(OCR_DNI); ocrDni.leer(url); } else { setRepro(OCR_REPRO); ocrRepro.leer(url); }
  };
  const ejemplo = (cual: "dni" | "repro") => {
    arrancar();
    if (cual === "dni") { setDni(OCR_DNI); ocrDni.leer("ejemplo"); } else { setRepro(OCR_REPRO); ocrRepro.leer("ejemplo"); }
  };

  const edad = Math.floor((Date.parse(HOY) - Date.parse(dni.nacimiento)) / (365.25 * 864e5));
  const dVence = dias(repro.vence);
  const nombreDni = `${dni.nombre} ${dni.apellido}`.trim().toLowerCase();
  const checks = [
    { ok: repro.dni.trim() === dni.dni.trim(), texto: repro.dni.trim() === dni.dni.trim() ? "El DNI del REPROCANN coincide con el documento" : "El DNI del REPROCANN no coincide: pedile que saque la foto de nuevo" },
    { ok: repro.titular.trim().toLowerCase() === nombreDni, texto: repro.titular.trim().toLowerCase() === nombreDni ? "El titular coincide con el nombre del DNI" : "El nombre del titular no coincide con el DNI" },
    { ok: dVence > 0, texto: dVence > 0 ? `REPROCANN vigente hasta ${fechaCorta(repro.vence)} (${dVence} días)` : "El REPROCANN está vencido" },
    { ok: /ong|solidario|tercero/i.test(repro.modalidad), texto: "La modalidad permite retirar a través del club" },
    { ok: repro.cupo > 0 && repro.cupo <= 40, texto: repro.cupo <= 40 ? `Cupo de ${repro.cupo} g dentro del máximo del club (40 g)` : `Cupo de ${repro.cupo} g supera el máximo del club` },
    { ok: edad >= 18, texto: edad >= 18 ? `Mayor de edad (${edad} años)` : "Es menor de edad: necesita representante" },
  ];
  const validado = checks.every((c) => c.ok);
  const consentOk = DOCS.every((d) => acepta[d.id]) && firmado;
  const puede: Record<Paso, boolean> = {
    0: ocrDni.estado === "listo",
    1: ocrRepro.estado === "listo" && validado,
    2: consentOk,
    3: true,
    4: true,
  };
  const padrinoSocio = padrino ? st.socio(padrino) : undefined;
  const coincidencias = busca.trim().length >= 2 ? st.socios.filter((s) => s.nombre.toLowerCase().includes(busca.toLowerCase()) || String(s.n).includes(busca)).slice(0, 5) : [];
  const numero = Math.max(1500, ...st.socios.map((s) => s.n)) + 1;

  const aprobar = () => {
    const fav = GENETICAS_DISPONIBLES.find((g) => g.objetivos.includes(objetivo))?.id ?? "northern";
    const s: Socio = {
      n: numero, nombre: `${dni.nombre} ${dni.apellido.charAt(0)}.`, edad, dni: `•• ••• ${dni.dni.slice(-3)}`, telefono: "11 •••• 4821", alta: HOY,
      vence: repro.vence, cupo: repro.cupo, usado: 0, cuota: "Al día", fav: [fav], objetivo, puntos: 50, nivel: "Semilla", ultimoRetiro: HOY,
      cultivaEnCasa: cultiva, cumple: dni.nacimiento.slice(5), documentacionCompleta: true, consentimientoDatos: compartir, padrino: padrino ?? undefined, destacado: false,
    };
    st.agregarSocio(s);
    marcarEnviado(`invita-${ASPIRANTE.id}`, horaAhora());
    setNuevo(s);
    if (inicio !== null) setDuracion(Date.now() - inicio);
    st.toast(`${s.nombre} es socio #${s.n}. Le llegó el carnet al celular.`);
  };

  const dur = duracion !== null ? `${Math.floor(duracion / 60000)} min ${Math.round((duracion % 60000) / 1000)} s` : null;

  return (
    <>
      <PageHead fase="Club · socios · alta" titulo="Alta en 5 minutos" lead={`El aspirante lo hace desde su celular: foto del DNI y del REPROCANN, firma y listo. La directiva aprueba con un toque. Ejemplo: ${ASPIRANTE.nombre}, primera en la lista de espera.`}>
        <Link href="/socios" className="btn ghost">← Volver al padrón</Link>
      </PageHead>
      <div className="row" style={{ marginBottom: 14, gap: 6 }}>
        <IdeaTag>Alta en 5 minutos desde el celular</IdeaTag>
        <span className="small muted">Datos de ejemplo enmascarados. No se guarda ninguna foto: todo vive en esta demo.</span>
      </div>

      <div className={css.wizard}>
        <div className={css.cel}>
          <div className={css.stepper}>
            {PASOS.map((p, i) => (
              <button key={p} type="button" className={`${css.step} ${i === paso ? css.stepOn : ""} ${i < paso || nuevo ? css.stepOk : ""}`} disabled={!!nuevo || i > paso} onClick={() => setPaso(i as Paso)}>
                <span>{i < paso || nuevo ? "✓" : i + 1}</span>
                <small>{p}</small>
              </button>
            ))}
          </div>

          {paso === 0 && (
            <div className="stack">
              <h3>Sacale una foto a tu DNI</h3>
              <p className="small muted" style={{ margin: 0 }}>De frente, con buena luz. El sistema lee los datos solo.</p>
              <Captura estado={ocrDni.estado} foto={ocrDni.foto} prog={ocrDni.prog} tipo="dni" onArchivo={(e) => elegirFoto(e, "dni")} onEjemplo={() => ejemplo("dni")} />
              {ocrDni.estado !== "vacio" && (
                <div className={css.campos}>
                  <Campo label="Nombre" visible={ocrDni.visible(0)} value={dni.nombre} onChange={(v) => setDni({ ...dni, nombre: v })} editable={ocrDni.estado === "listo"} />
                  <Campo label="Apellido" visible={ocrDni.visible(1)} value={dni.apellido} onChange={(v) => setDni({ ...dni, apellido: v })} editable={ocrDni.estado === "listo"} />
                  <Campo label="DNI" visible={ocrDni.visible(2)} value={dni.dni} onChange={(v) => setDni({ ...dni, dni: v })} editable={ocrDni.estado === "listo"} />
                  <Campo label="Nacimiento" visible={ocrDni.visible(3)} value={fechaCorta(dni.nacimiento)} editable={false} />
                  <Campo label="Domicilio" visible={ocrDni.visible(4)} value={dni.domicilio} onChange={(v) => setDni({ ...dni, domicilio: v })} editable={ocrDni.estado === "listo"} />
                </div>
              )}
            </div>
          )}

          {paso === 1 && (
            <div className="stack">
              <h3>Ahora tu REPROCANN</h3>
              <p className="small muted" style={{ margin: 0 }}>La constancia en PDF o una foto. Validamos que coincida con tu DNI.</p>
              <Captura estado={ocrRepro.estado} foto={ocrRepro.foto} prog={ocrRepro.prog} tipo="repro" onArchivo={(e) => elegirFoto(e, "repro")} onEjemplo={() => ejemplo("repro")} />
              {ocrRepro.estado !== "vacio" && (
                <div className={css.campos}>
                  <Campo label="Titular" visible={ocrRepro.visible(0)} value={repro.titular} onChange={(v) => setRepro({ ...repro, titular: v })} editable={ocrRepro.estado === "listo"} />
                  <Campo label="DNI" visible={ocrRepro.visible(1)} value={repro.dni} onChange={(v) => setRepro({ ...repro, dni: v })} editable={ocrRepro.estado === "listo"} />
                  <Campo label="N° de autorización" visible={ocrRepro.visible(2)} value={repro.numero} editable={false} />
                  <Campo label="Vigente hasta" visible={ocrRepro.visible(3)} value={fechaCorta(repro.vence)} editable={false} />
                  <Campo label="Modalidad" visible={ocrRepro.visible(4)} value={repro.modalidad} editable={false} />
                  <Campo label="Cupo mensual" visible={ocrRepro.visible(5)} value={`${repro.cupo} g`} editable={false} />
                  <Campo label="Médico" visible={ocrRepro.visible(6)} value={repro.medico} editable={false} />
                </div>
              )}
              {ocrRepro.estado === "listo" && (
                <div className="stack tight">
                  {checks.map((c) => <div key={c.texto} className={`small ${c.ok ? "ok-text" : "crit-text"}`}>{c.ok ? "✓" : "✕"} {c.texto}</div>)}
                  <div className="row" style={{ marginTop: 4 }}>
                    {validado ? (
                      <button type="button" className="btn ghost sm" onClick={() => setRepro({ ...repro, dni: "3•.•••.847" })}>Probar con un DNI que no coincide</button>
                    ) : (
                      <button type="button" className="btn ghost sm" onClick={() => setRepro(OCR_REPRO)}>Volver a leer la foto</button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {paso === 2 && (
            <div className="stack">
              <h3>Leé y firmá</h3>
              {DOCS.map((d) => (
                <div key={d.id} className={css.doc}>
                  <div className="row between nowrap">
                    <label className="row nowrap" style={{ margin: 0, gap: 8, color: "var(--fg)" }}>
                      <input type="checkbox" checked={!!acepta[d.id]} onChange={(e) => setAcepta({ ...acepta, [d.id]: e.target.checked })} />
                      <span className="small"><b>{d.titulo}</b></span>
                    </label>
                    <button type="button" className="btn ghost sm" onClick={() => setAbierto(abierto === d.id ? null : d.id)}>{abierto === d.id ? "Cerrar" : "Leer"}</button>
                  </div>
                  {abierto === d.id && <p className="small muted" style={{ margin: "8px 0 0" }}>{d.texto}</p>}
                </div>
              ))}
              <label className="row nowrap" style={{ margin: 0, gap: 8, color: "var(--fg)" }}>
                <input type="checkbox" checked={compartir} onChange={(e) => setCompartir(e.target.checked)} />
                <span className="small">Opcional: sumar mi diario de bienestar, anónimo, a las estadísticas del club</span>
              </label>
              <div>
                <div className="row between" style={{ marginBottom: 4 }}>
                  <span className="small muted">Firmá con el dedo</span>
                  {firmado && <span className="tiny ok-text">✓ Firma registrada</span>}
                </div>
                <Firma onFirmar={() => setFirmado(true)} onBorrar={() => setFirmado(false)} />
              </div>
            </div>
          )}

          {paso === 3 && (
            <div className="stack">
              <div className="row between">
                <h3 style={{ margin: 0 }}>¿Te recomendó un socio?</h3>
                <IdeaTag>Padrinazgo de nuevos socios</IdeaTag>
              </div>
              <p className="small muted" style={{ margin: 0 }}>Opcional. Tu padrino recibe un aviso para avalarte y suma puntos cuando estés activo.</p>
              {padrinoSocio ? (
                <div className={css.doc}>
                  <div className="row between">
                    <span className="row nowrap" style={{ gap: 8 }}><Avatar nombre={padrinoSocio.nombre} n={padrinoSocio.n} size={30} /><span className="small"><b>{padrinoSocio.nombre}</b> #{padrinoSocio.n} te avala</span></span>
                    <button type="button" className="btn ghost sm" onClick={() => setPadrino(null)}>Quitar</button>
                  </div>
                  <div className="tiny ok-text" style={{ marginTop: 6 }}>✓ Aval confirmado desde su app</div>
                </div>
              ) : (
                <>
                  <input type="search" placeholder="Buscá por nombre o número de socio" value={busca} onChange={(e) => setBusca(e.target.value)} />
                  <div className="stack tight">
                    {coincidencias.map((s) => (
                      <button key={s.n} type="button" className={css.opcion} onClick={() => { setPadrino(s.n); setBusca(""); st.toast(`Aviso enviado a ${s.nombre} para que te avale`); }}>
                        <Avatar nombre={s.nombre} n={s.n} size={26} /><span className="small">{s.nombre} <span className="mono muted">#{s.n}</span></span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div className="divider" style={{ margin: "4px 0" }} />
              <h3 style={{ margin: 0 }}>Contanos qué buscás</h3>
              <div className="chips">{OBJETIVOS.map((o) => <button key={o} type="button" className={`chip ${objetivo === o ? "on" : ""}`} onClick={() => setObjetivo(o)}>{o}</button>)}</div>
              <label className="row nowrap" style={{ margin: 0, gap: 8, color: "var(--fg)" }}>
                <input type="checkbox" checked={cultiva} onChange={(e) => setCultiva(e.target.checked)} />
                <span className="small">Cultivo en casa (te mandamos tu plan de nutrición Holistic)</span>
              </label>
            </div>
          )}

          {paso === 4 && !nuevo && (
            <div className="stack">
              <h3>¡Listo, {dni.nombre}!</h3>
              <p className="small muted" style={{ margin: 0 }}>Tu ficha quedó completa. La comisión directiva la revisa y te avisamos por WhatsApp. Suele tardar menos de un día.</p>
              <div className={css.espera}>
                <span className={css.reloj} />
                <span className="small">Esperando aprobación de la directiva</span>
              </div>
              <p className="tiny muted" style={{ margin: 0 }}>A la derecha está lo que ve la directiva. Aprobá desde ahí.</p>
            </div>
          )}

          {nuevo && (
            <div className="stack">
              <h3>¡Bienvenida al club, {dni.nombre}!</h3>
              <p className="small muted" style={{ margin: 0 }}>Este es tu carnet. Ya está en tu celular y en tu billetera.</p>
              <CarnetDigital socio={nuevo} compact wallet qrSize={96} />
              <div><IdeaTag>Carnet digital con QR dinámico</IdeaTag></div>
            </div>
          )}

          {!nuevo && paso < 4 && (
            <div className={css.nav}>
              <button type="button" className="btn ghost" disabled={paso === 0} onClick={() => setPaso((paso - 1) as Paso)}>Atrás</button>
              <button type="button" className="btn green" disabled={!puede[paso]} onClick={() => setPaso((paso + 1) as Paso)}>
                {paso === 3 ? "Enviar mi solicitud" : puede[paso] ? "Siguiente" : paso === 2 ? "Aceptá y firmá" : paso === 1 && ocrRepro.estado === "listo" ? "Revisá los datos" : "Subí la foto"}
              </button>
            </div>
          )}
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-head">
              <h2>Lo que ve la directiva</h2>
              {nuevo ? <Pill tone="ok">Aprobado</Pill> : paso === 4 ? <Pill tone="warn">Para aprobar</Pill> : <Pill tone="info">Se está completando</Pill>}
            </div>
            <div className={css.ficha}>
              <div className={css.miniaturas}>
                <Miniatura titulo="DNI" foto={ocrDni.foto} tipo="dni" estado={ocrDni.estado} />
                <Miniatura titulo="REPROCANN" foto={ocrRepro.foto} tipo="repro" estado={ocrRepro.estado} />
              </div>
              <div className="stack tight" style={{ minWidth: 0 }}>
                {[
                  ["Aspirante", ocrDni.estado === "listo" ? `${dni.nombre} ${dni.apellido}` : "—"],
                  ["Edad", ocrDni.estado === "listo" ? `${edad} años` : "—"],
                  ["REPROCANN", ocrRepro.estado === "listo" ? `${repro.numero}, hasta ${fechaCorta(repro.vence)}` : "—"],
                  ["Cupo", ocrRepro.estado === "listo" ? `${repro.cupo} g por mes` : "—"],
                  ["Objetivo", objetivo],
                  ["Padrino", padrinoSocio ? `${padrinoSocio.nombre} #${padrinoSocio.n}` : "Sin padrino"],
                  ["Origen", `Lista de espera, puesto 1 · ${ASPIRANTE.motivo}`],
                ].map(([k, v]) => (
                  <div key={k} className="sensor"><span className="tiny muted">{k}</span><span className="small" style={{ textAlign: "right" }}>{v}</span></div>
                ))}
              </div>
            </div>
            <div className="divider" />
            <div className="grid g3" style={{ gap: 8 }}>
              <Estado ok={ocrDni.estado === "listo" && ocrRepro.estado === "listo"} texto="Datos leídos por OCR" />
              <Estado ok={ocrRepro.estado === "listo" && validado} mal={ocrRepro.estado === "listo" && !validado} texto="DNI y REPROCANN coinciden" />
              <Estado ok={consentOk} texto="3 documentos firmados" />
            </div>
            {ocrRepro.estado === "listo" && !validado && <div style={{ marginTop: 10 }}><AlertBox tone="crit" title="La validación encontró diferencias">{checks.filter((c) => !c.ok).map((c) => c.texto).join(". ")}.</AlertBox></div>}
            <div className="row between" style={{ marginTop: 14 }}>
              <span className="small muted">{nuevo ? `Aprobado por ${st.usuario} · socio #${nuevo.n}` : `Aprueba ${st.usuario} y se le asigna el número ${numero}`}</span>
              {nuevo ? (
                <div className="row">
                  <Link href={`/socios?n=${nuevo.n}`} className="btn ghost sm">Ver su ficha</Link>
                  <Link href={`/socio?n=${nuevo.n}`} target="_blank" className="btn ghost sm">Abrir su app ↗</Link>
                </div>
              ) : (
                <button type="button" className="btn green" disabled={paso !== 4 || !validado || !consentOk} onClick={aprobar}>Aprobar con un toque</button>
              )}
            </div>
          </div>

          {nuevo && (
            <AlertBox tone="ok" title={`Alta completa${dur ? ` en ${dur}` : ""}`}>
              Sin papeles ni carga manual. Quedó en el padrón, en el registro inalterable y con su carnet activo. La lista de espera avanzó un lugar.
            </AlertBox>
          )}

          <div className="card flat">
            <h2>Así llega el aspirante</h2>
            <div className="row nowrap" style={{ gap: 14, alignItems: "flex-start" }}>
              <div className={css.qrLink}>
                <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></svg>
              </div>
              <div className="small muted">
                El sistema le manda por WhatsApp el link del alta cuando se libera su lugar en la lista de espera. Lo completa desde el celular en 5 minutos. Firma: <span className="mono">{firma(`${dni.dni}${HOY}`)}</span>.
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------------- Piezas ---------------- */

function Captura({ estado, foto, prog, tipo, onArchivo, onEjemplo }: { estado: EstadoOCR; foto: string | null; prog: number; tipo: "dni" | "repro"; onArchivo: (e: React.ChangeEvent<HTMLInputElement>) => void; onEjemplo: () => void }) {
  return (
    <div className={css.captura}>
      {foto ? (
        <div className={css.fotoWrap}>
          {foto === "ejemplo" ? <DocMock tipo={tipo} /> : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={foto} alt="Foto subida" className={css.foto} />
          )}
          {estado === "leyendo" && <div className={css.scan} />}
          <div className={css.ocrBar}>
            <span>{estado === "leyendo" ? "Leyendo…" : "✓ Datos leídos"}</span>
            <span className="mono">{prog}%</span>
          </div>
        </div>
      ) : (
        <div className={css.vacio}>
          <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
          <span className="small muted">{tipo === "dni" ? "Frente del DNI" : "Constancia REPROCANN"}</span>
        </div>
      )}
      <div className="row" style={{ justifyContent: "center" }}>
        <label className="btn sm" style={{ margin: 0, color: "var(--bg)" }}>
          {foto ? "Sacar otra" : "Sacar foto o elegir archivo"}
          <input type="file" accept="image/*,application/pdf" capture="environment" hidden onChange={onArchivo} />
        </label>
        <button type="button" className="btn ghost sm" onClick={onEjemplo}>Usar una de ejemplo</button>
      </div>
    </div>
  );
}

function DocMock({ tipo }: { tipo: "dni" | "repro" }) {
  if (tipo === "dni") {
    return (
      <svg viewBox="0 0 320 200" className={css.foto} role="img" aria-label="DNI de ejemplo">
        <rect width="320" height="200" rx="14" fill="#cfe3ea" />
        <rect x="0" y="0" width="320" height="34" rx="14" fill="#7aa9bd" />
        <text x="16" y="22" fontSize="11" fill="#fff" fontWeight="700">REPÚBLICA ARGENTINA · DOCUMENTO DE EJEMPLO</text>
        <rect x="18" y="50" width="78" height="96" rx="6" fill="#a3c2cf" />
        <circle cx="57" cy="85" r="18" fill="#86aab9" />
        <rect x="33" y="108" width="48" height="30" rx="14" fill="#86aab9" />
        {[["APELLIDO", "V••••"], ["NOMBRE", "CAROLINA"], ["NACIMIENTO", "14 JUN 1988"], ["DOCUMENTO", "3•.•••.482"]].map(([k, v], i) => (
          <g key={k}>
            <text x="112" y={60 + i * 30} fontSize="8" fill="#4c6d7a">{k}</text>
            <text x="112" y={73 + i * 30} fontSize="12" fill="#1d2f36" fontWeight="700">{v}</text>
          </g>
        ))}
        <rect x="18" y="160" width="284" height="22" rx="4" fill="#b8d3dd" />
        <text x="26" y="175" fontSize="9" fill="#4c6d7a" fontFamily="monospace">IDARG3•••482&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 200" className={css.foto} role="img" aria-label="Constancia REPROCANN de ejemplo">
      <rect width="320" height="200" rx="8" fill="#f4f5f1" />
      <rect x="0" y="0" width="320" height="30" rx="8" fill="#2f6b4f" />
      <text x="14" y="20" fontSize="11" fill="#fff" fontWeight="700">REPROCANN · CONSTANCIA DE EJEMPLO</text>
      {[["Titular", "CAROLINA V••••"], ["DNI", "3•.•••.482"], ["Autorización", "RC-2026-•••91"], ["Vigencia", "hasta 30/09/2027"], ["Modalidad", "Cultivo solidario (ONG)"]].map(([k, v], i) => (
        <g key={k}>
          <text x="16" y={52 + i * 26} fontSize="9" fill="#6b706c">{k}</text>
          <text x="104" y={52 + i * 26} fontSize="11" fill="#151715" fontWeight="700">{v}</text>
        </g>
      ))}
      <rect x="240" y="120" width="62" height="62" fill="#151715" opacity=".85" />
      <rect x="248" y="128" width="16" height="16" fill="#f4f5f1" />
      <rect x="278" y="128" width="16" height="16" fill="#f4f5f1" />
      <rect x="248" y="158" width="16" height="16" fill="#f4f5f1" />
    </svg>
  );
}

function Campo({ label, value, visible, editable, onChange }: { label: string; value: string; visible: boolean; editable: boolean; onChange?: (v: string) => void }) {
  return (
    <label className={css.campo}>
      <span>{label}</span>
      {visible ? (
        editable && onChange ? <input type="text" value={value} onChange={(e) => onChange(e.target.value)} /> : <b className={css.leido}>{value}</b>
      ) : (
        <i className={css.shimmer}>leyendo…</i>
      )}
    </label>
  );
}

function Miniatura({ titulo, foto, tipo, estado }: { titulo: string; foto: string | null; tipo: "dni" | "repro"; estado: EstadoOCR }) {
  return (
    <div className={css.mini}>
      {foto ? (foto === "ejemplo" ? <DocMock tipo={tipo} /> : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={foto} alt={titulo} className={css.foto} />
      )) : <div className={css.miniVacio}>{titulo}</div>}
      <span className="tiny muted">{titulo} · {estado === "listo" ? "leído" : estado === "leyendo" ? "leyendo…" : "pendiente"}</span>
    </div>
  );
}

function Estado({ ok, mal, texto }: { ok: boolean; mal?: boolean; texto: string }) {
  return (
    <div className={css.estado} style={{ borderColor: ok ? "var(--verde-line)" : mal ? "var(--crit-line)" : undefined }}>
      <span className={ok ? "ok-text" : mal ? "crit-text" : "muted"}>{ok ? "✓" : mal ? "✕" : "…"}</span>
      <span className="small">{texto}</span>
    </div>
  );
}

function Firma({ onFirmar, onBorrar }: { onFirmar: () => void; onBorrar: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dibujando = useRef(false);
  const punto = (e: RPointerEvent<HTMLCanvasElement>) => {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height] as const;
  };
  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    c.setPointerCapture(e.pointerId);
    dibujando.current = true;
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#151715";
    const [x, y] = punto(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };
  const move = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (!dibujando.current) return;
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const [x, y] = punto(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    onFirmar();
  };
  const up = () => {
    dibujando.current = false;
  };
  const borrar = () => {
    const c = ref.current;
    c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    onBorrar();
  };
  const ejemplo = () => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "#151715";
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const x = 40 + i * 6;
      const y = 70 + Math.sin(i / 3) * 18 * Math.sin(i / 20) - i * 0.3;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    onFirmar();
  };
  return (
    <div>
      <canvas ref={ref} width={460} height={130} className={css.firma} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} aria-label="Espacio para firmar" />
      <div className="row" style={{ marginTop: 6 }}>
        <button type="button" className="btn ghost sm" onClick={borrar}>Borrar</button>
        <button type="button" className="btn ghost sm" onClick={ejemplo}>Firmar de ejemplo</button>
      </div>
    </div>
  );
}
