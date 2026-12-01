"use client";

// Ficha completa del socio: semáforo, carnet con QR dinámico, perfil de gustos,
// retiros, REPROCANN acompañado, cuidador, padrino, pausa/baja y legajo portable.

import Link from "next/link";
import { useState } from "react";
import { AlertBox, BarsH, Columns, GenTag, IdeaTag, Modal, Pill, QR, Radar, Tabs } from "@/components/ui";
import { GEN, TERPENOS, type Socio } from "@/lib/data";
import {
  CUPO_SOCIOS, LISTA_ESPERA, PASOS_RENOVACION, avisosReprocann, cuotaAdeudada, firma, ordenarEspera, perfilGustos, primerNombre, semaforo,
} from "@/lib/data/club";
import { HOY, dias, fechaCorta, fmt, horaAhora, mesNombre, money, sumarDias } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Avatar, CarnetDigital, LuzDot, Semaforo, hojaCss, imprimirHoja } from "./piezas";
import { marcarEnviado, setClub, useClub } from "./useClub";

export type TabFicha = "resumen" | "gustos" | "retiros" | "reprocann" | "membresia" | "legajo";

const TABS: { id: TabFicha; label: string }[] = [
  { id: "resumen", label: "Resumen" },
  { id: "gustos", label: "Perfil de gustos" },
  { id: "retiros", label: "Retiros" },
  { id: "reprocann", label: "REPROCANN" },
  { id: "membresia", label: "Pausa o baja" },
  { id: "legajo", label: "Legajo" },
];

export function FichaSocio({ n, tab, onClose, onAbrir }: { n: number | null; tab?: TabFicha; onClose: () => void; onAbrir: (n: number, tab?: TabFicha) => void }) {
  const { socio } = useStore();
  const s = n != null ? socio(n) : undefined;
  if (!s) return null;
  return (
    <Modal open onClose={onClose} wide title={`Ficha de ${s.nombre} · #${s.n}`}>
      <FichaContenido key={`${s.n}-${tab ?? "resumen"}`} s={s} tabInicial={tab ?? "resumen"} onAbrir={onAbrir} />
    </Modal>
  );
}

function FichaContenido({ s, tabInicial, onAbrir }: { s: Socio; tabInicial: TabFicha; onAbrir: (n: number, tab?: TabFicha) => void }) {
  const [tab, setTab] = useState<TabFicha>(tabInicial);
  const club = useClub();
  const mem = club.membresia[s.n];

  return (
    <div>
      <div className="row between" style={{ marginBottom: 14 }}>
        <div className="row">
          <Avatar nombre={s.nombre} n={s.n} size={44} />
          <div>
            <div className="row" style={{ gap: 8 }}>
              <b style={{ fontSize: 17 }}>{s.nombre}</b>
              <span className="mono muted">#{s.n}</span>
              <Semaforo socio={s} />
            </div>
            <div className="row small muted" style={{ gap: 6, marginTop: 2 }}>
              <Pill tone={s.nivel === "Cosecha" ? "violeta" : s.nivel === "Planta" ? "info" : "ok"}>{s.nivel}</Pill>
              <span>{s.objetivo}</span>
              {mem && <Pill tone={mem.tipo === "baja" ? "crit" : "warn"}>{mem.tipo === "baja" ? "Dado de baja" : "Membresía en pausa"}</Pill>}
              {s.cumple === HOY.slice(5) && <Pill tone="rosa">Cumple hoy</Pill>}
            </div>
          </div>
        </div>
        <Link href={`/socio?n=${s.n}`} target="_blank" className="btn ghost sm">Ver su app ↗</Link>
      </div>
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === "resumen" && <TabResumen s={s} onAbrir={onAbrir} />}
      {tab === "gustos" && <TabGustos s={s} />}
      {tab === "retiros" && <TabRetiros s={s} />}
      {tab === "reprocann" && <TabReprocann s={s} />}
      {tab === "membresia" && <TabMembresia s={s} />}
      {tab === "legajo" && <TabLegajo s={s} />}
    </div>
  );
}

/* ---------------- Resumen ---------------- */

function TabResumen({ s, onAbrir }: { s: Socio; onAbrir: (n: number, tab?: TabFicha) => void }) {
  const st = useStore();
  const club = useClub();
  const sem = semaforo(s);
  const [nuevoCuidador, setNuevoCuidador] = useState("");
  const padrino = s.padrino ? st.socio(s.padrino) : undefined;
  const ahijados = st.socios.filter((x) => x.padrino === s.n);
  const premio = club.enviados[`padrino-${s.n}`];
  const deuda = cuotaAdeudada(s);

  return (
    <div className="stack">
      <div className="grid g2">
        <div className="stack">
          <div className="card flat">
            <div className="card-head">
              <h2>Semáforo</h2>
              <IdeaTag>Semáforo de cada socio</IdeaTag>
            </div>
            {sem.chequeos.map((c) => (
              <div className="sensor" key={c.clave}>
                <span className="row nowrap" style={{ gap: 8 }}><LuzDot luz={c.luz} />{c.label}</span>
                <span className="small" style={{ textAlign: "right" }}>{c.texto}</span>
              </div>
            ))}
            <div style={{ marginTop: 10 }}>
              <AlertBox tone={sem.luz === "crit" ? "crit" : sem.luz === "ok" ? "ok" : "warn"} title={sem.resumen}>En la sede se ve así de un vistazo al escanear el carnet.</AlertBox>
            </div>
          </div>
          <div className="card flat">
            <h2>Datos</h2>
            {[
              ["Edad", `${s.edad} años`],
              ["DNI", s.dni],
              ["Teléfono", s.telefono],
              ["Socio desde", fechaCorta(s.alta)],
              ["Objetivo", s.objetivo],
              ["Cupo mensual", `${s.cupo} g (usó ${s.usado} g)`],
              ["Cultiva en casa", s.cultivaEnCasa ? "Sí" : "No"],
              ["Consentimiento de datos", s.consentimientoDatos ? "Firmado" : "Pendiente"],
            ].map(([k, v]) => (
              <div className="sensor" key={k}><span className="muted small">{k}</span><span className="small">{v}</span></div>
            ))}
            <div className="row" style={{ marginTop: 8, gap: 4 }}>
              <span className="muted small">Favoritas:</span>
              {s.fav.map((g) => <GenTag key={g} gen={g} />)}
            </div>
          </div>
        </div>
        <div className="stack">
          <div>
            <div className="card-head">
              <h2>Carnet digital</h2>
              <IdeaTag>Carnet digital con QR dinámico</IdeaTag>
            </div>
            <CarnetDigital socio={s} wallet />
          </div>
          <div className="card flat">
            <div className="row between">
              <div>
                <div className="muted small">Cuota mensual</div>
                <b className={s.cuota === "Al día" ? "ok-text" : s.cuota === "Debe 1 mes" ? "warn-text" : "crit-text"}>{s.cuota}</b>
                {deuda > 0 && <div className="small muted">Adeuda {money(deuda)} (precio de ejemplo)</div>}
              </div>
              {deuda > 0 ? (
                <button type="button" className="btn green" onClick={() => st.pagarCuota(s.n)}>Pagar cuota con MercadoPago</button>
              ) : (
                <Pill tone="ok">Débito automático activo</Pill>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid g2">
        <div className="card flat">
          <div className="card-head">
            <h2>Cuidador</h2>
            <IdeaTag>Grupo familiar o de cuidadores</IdeaTag>
          </div>
          {s.cuidador ? (
            <div className="stack">
              <CarnetDigital socio={s} cuidador compact qrSize={92} />
              <p className="small muted" style={{ margin: 0 }}>{s.cuidador} tiene su propia credencial: puede retirar dentro del cupo de {primerNombre(s.nombre)}, no ve datos de salud ni pagos.</p>
              <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }} onClick={() => { st.actualizarSocio(s.n, { cuidador: undefined }); st.addAudit("Cuidador desvinculado", `${s.cuidador} ya no retira por ${s.nombre} (#${s.n})`, true); st.toast("Cuidador desvinculado. Su credencial dejó de funcionar."); }}>Desvincular</button>
            </div>
          ) : (
            <div className="stack">
              <p className="small muted" style={{ margin: 0 }}>Para socios que no pueden retirar solos: el cuidador tiene credencial propia y permisos limitados.</p>
              <div className="row nowrap">
                <input type="text" placeholder="Nombre y vínculo, por ejemplo: Ana P. (hija)" value={nuevoCuidador} onChange={(e) => setNuevoCuidador(e.target.value)} />
                <button type="button" className="btn sm" disabled={nuevoCuidador.trim().length < 3} onClick={() => { st.actualizarSocio(s.n, { cuidador: nuevoCuidador.trim() }); st.addAudit("Cuidador vinculado", `${nuevoCuidador.trim()} puede retirar por ${s.nombre} (#${s.n})`, true); st.toast(`Credencial de cuidador creada para ${nuevoCuidador.trim()}`); setNuevoCuidador(""); }}>Vincular</button>
              </div>
            </div>
          )}
        </div>
        <div className="card flat">
          <div className="card-head">
            <h2>Padrinazgo</h2>
            <IdeaTag>Padrinazgo de nuevos socios</IdeaTag>
          </div>
          <div className="stack">
            {padrino ? (
              <div className="row between">
                <span className="small">Entró avalado/a por <b>{padrino.nombre}</b> <span className="mono muted">#{padrino.n}</span></span>
                <button type="button" className="btn ghost sm" onClick={() => onAbrir(padrino.n)}>Ver padrino</button>
              </div>
            ) : (
              <span className="small muted">Entró sin padrino.</span>
            )}
            {ahijados.length > 0 ? (
              <>
                <div className="small">Apadrinó a:</div>
                {ahijados.map((a) => (
                  <div className="row between" key={a.n}>
                    <span className="row nowrap small" style={{ gap: 8 }}><Avatar nombre={a.nombre} n={a.n} size={26} />{a.nombre} <span className="mono muted">#{a.n}</span></span>
                    <Pill tone={a.cuota === "Al día" ? "ok" : "warn"}>{a.cuota === "Al día" ? "Activo" : a.cuota}</Pill>
                  </div>
                ))}
                <div className="row between" style={{ marginTop: 4 }}>
                  <span className="small muted">Premio a padrinos activos: 200 puntos por ahijado al día.</span>
                  <button type="button" className="btn green sm" disabled={!!premio} onClick={() => { st.sumarPuntos(s.n, 200 * ahijados.length, `padrino activo de ${ahijados.map((a) => a.nombre).join(", ")}`); marcarEnviado(`padrino-${s.n}`, horaAhora()); }}>{premio ? `Acreditado ${premio}` : "Acreditar premio"}</button>
                </div>
              </>
            ) : (
              <span className="small muted">Todavía no apadrinó a nadie. Puede avalar a un aspirante desde su app.</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Perfil de gustos ---------------- */

function TabGustos({ s }: { s: Socio }) {
  const st = useStore();
  const club = useClub();
  const p = perfilGustos(s, st.retiros);
  const puntuadas = Object.keys(club.puntuaciones).filter((id) => st.retiros.find((r) => r.id === id)?.socio === s.n).length;
  const color = GEN[p.porGen[0]?.gen ?? s.fav[0]].color;
  return (
    <div className="stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h2>Lo que le gusta</h2>
        <IdeaTag>Perfil de gustos que aprende solo</IdeaTag>
      </div>
      <p style={{ margin: 0 }}><b>{p.frase}</b></p>
      <p className="muted small" style={{ margin: 0 }}>Se armó solo con sus {p.nRetiros} retiros ({p.total} g){puntuadas ? ` y ${puntuadas} puntuaciones` : ""}. Nunca tuvo que completar una encuesta.</p>
      {p.nRetiros === 0 ? (
        <div className="empty">Sin retiros todavía: el perfil arranca con el primero.</div>
      ) : (
        <div className="grid g2">
          <div className="card flat" style={{ display: "grid", placeItems: "center" }}>
            <Radar axes={TERPENOS.map((t) => ({ label: t[0].toUpperCase() + t.slice(1), value: p.terpenos[t], max: 0.72 }))} color={color} size={250} />
            <span className="tiny muted">Huella de terpenos de lo que retira</span>
          </div>
          <div className="stack">
            <div>
              <h3>Genéticas</h3>
              <BarsH rows={p.porGen.map((g) => ({ label: GEN[g.gen].nombre, value: g.g, color: GEN[g.gen].color, note: `${g.veces} retiros` }))} unit=" g" />
            </div>
            <div className="grid g2">
              <div>
                <h3>Sabores</h3>
                <BarsH rows={p.familias.map((f) => ({ label: f.label, value: f.pct, color: "var(--celeste)" }))} max={100} unit="%" height={6} />
              </div>
              <div>
                <h3>Tipo</h3>
                <BarsH rows={p.tipos.map((f) => ({ label: f.label, value: f.pct, color: "var(--violeta)" }))} max={100} unit="%" height={6} />
              </div>
            </div>
            <div>
              <h3>Efectos que busca</h3>
              <div className="chips">{p.efectos.map((e) => <span key={e.label} className="chip">{e.label} · {e.pct}%</span>)}</div>
            </div>
            <div>
              <div className="sensor"><span className="muted small">Formato</span><span className="small">{p.formato}</span></div>
              <div className="sensor"><span className="muted small">Horario</span><span className="small">{p.horario}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Retiros ---------------- */

function TabRetiros({ s }: { s: Socio }) {
  const st = useStore();
  const lista = st.retiros.filter((r) => r.socio === s.n);
  const meses = ["2026-08", "2026-09", "2026-10", "2026-11"];
  return (
    <div className="stack">
      <div className="card flat">
        <h2>Gramos por mes</h2>
        <Columns data={meses.map((m) => ({ label: mesNombre(+m.slice(5)).slice(0, 3), value: lista.filter((r) => !r.anulado && r.fecha.startsWith(m)).reduce((a, r) => a + r.gramos, 0) }))} unit=" g" height={130} color="#258a4e" />
        <p className="tiny muted" style={{ margin: 0 }}>Cupo mensual autorizado: {s.cupo} g. Nunca se supera: el sistema lo bloquea.</p>
      </div>
      <div className="tablewrap">
        <table>
          <thead><tr><th>Fecha</th><th>Hora</th><th>Genética</th><th>Gramos</th><th>Lote</th><th>Operador</th><th>Estado</th></tr></thead>
          <tbody>
            {lista.slice(0, 40).map((r) => (
              <tr key={r.id}>
                <td>{fechaCorta(r.fecha)}</td>
                <td className="mono">{r.hora}</td>
                <td><span className="swatch" style={{ background: GEN[r.gen].color }} />{GEN[r.gen].nombre}</td>
                <td>{r.gramos} g</td>
                <td className="mono small">{r.lote}</td>
                <td className="small">{r.operador}</td>
                <td>{r.anulado ? <Pill tone="crit">Anulado</Pill> : <Pill tone="ok">OK</Pill>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!lista.length && <div className="empty">Todavía no tiene retiros.</div>}
    </div>
  );
}

/* ---------------- REPROCANN ---------------- */

function TabReprocann({ s }: { s: Socio }) {
  const st = useStore();
  const club = useClub();
  const d = dias(s.vence);
  const av = avisosReprocann(s);
  const turno = club.enviados[`turno-${s.n}`];
  return (
    <div className="stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h2>Renovación acompañada</h2>
        <IdeaTag>Renovación de REPROCANN acompañada</IdeaTag>
      </div>
      <AlertBox tone={d < 0 ? "crit" : d <= 30 ? "warn" : d <= 60 ? "info" : "ok"} title={d < 0 ? `REPROCANN vencido hace ${-d} días` : `Vence el ${fechaCorta(s.vence)}, en ${d} días`}>
        {d <= 60 ? "Ya está en el circuito de avisos. El equipo ve si inició el trámite." : "Todavía falta: el primer aviso sale solo a los 60 días."}
      </AlertBox>
      <div className="grid g3">
        {av.map((a) => (
          <div key={a.antes} className="card flat" style={{ borderColor: a.estado === "Enviado" ? "var(--verde-line)" : undefined }}>
            <div className="row between">
              <b>{a.antes} días antes</b>
              <Pill tone={a.estado === "Enviado" ? "ok" : undefined}>{a.estado === "Enviado" ? "✓ Enviado" : "Programado"}</Pill>
            </div>
            <div className="mono small muted">{fechaCorta(a.fecha)}</div>
            <p className="small" style={{ margin: "6px 0 0" }}>{a.texto}</p>
          </div>
        ))}
      </div>
      <div className="card flat">
        <h2>Paso a paso que recibe</h2>
        <ol className="small" style={{ margin: 0, paddingLeft: 18 }}>
          {PASOS_RENOVACION.map((p) => <li key={p} style={{ marginBottom: 4 }}>{p}</li>)}
        </ol>
      </div>
      <div className="row">
        <button type="button" className="btn green" disabled={!!turno} onClick={() => { marcarEnviado(`turno-${s.n}`, horaAhora()); st.addAudit("Turno médico", `Turno de renovación para ${s.nombre} (#${s.n}) con Dra. Inés C. (red de médicos)`); st.toast(`Turno pedido para ${s.nombre}: lun 30/11 10:30, teleconsulta`); }}>{turno ? `Turno pedido ${turno}` : "Pedir turno con un médico de la red"}</button>
        <button type="button" className="btn ghost" onClick={() => st.toast(`Aviso reenviado por WhatsApp a ${s.nombre}`)}>Reenviar aviso ahora</button>
        <button type="button" className="btn ghost" onClick={() => { const nuevo = sumarDias(s.vence < HOY ? HOY : s.vence, 365); st.actualizarSocio(s.n, { vence: nuevo }); st.addAudit("REPROCANN renovado", `${s.nombre} (#${s.n}) cargó la constancia nueva, vence ${fechaCorta(nuevo)}`); st.toast(`REPROCANN actualizado: vence el ${fechaCorta(nuevo)}. El carnet ya lo muestra.`); }}>Cargar constancia renovada</button>
      </div>
    </div>
  );
}

/* ---------------- Pausa o baja ---------------- */

function TabMembresia({ s }: { s: Socio }) {
  const st = useStore();
  const club = useClub();
  const mem = club.membresia[s.n];
  const [motivo, setMotivo] = useState("Viaje");
  const [meses, setMeses] = useState(2);
  const [motivoBaja, setMotivoBaja] = useState("Me mudo de ciudad");
  const [ok, setOk] = useState(false);

  const constancia = (t: string) => `HC-${t}-${firma(`${s.n}${t}${HOY}`).slice(0, 6)}`;

  const pausar = () => {
    const c = constancia("P");
    const hasta = sumarDias(HOY, meses * 30);
    setClub((x) => ({ ...x, membresia: { ...x.membresia, [s.n]: { tipo: "pausa", desde: HOY, hasta, motivo, constancia: c } } }));
    st.addAudit("Pausa de membresía", `${s.nombre} (#${s.n}) pausó hasta ${fechaCorta(hasta)}. Motivo: ${motivo}. Constancia ${c}`);
    st.toast(`Membresía en pausa hasta el ${fechaCorta(hasta)}. Constancia ${c} enviada por mail.`);
  };
  const baja = () => {
    const c = constancia("B");
    const bajasAntes = Object.values(club.membresia).filter((m) => m.tipo === "baja").length;
    const libresDespues = CUPO_SOCIOS - (st.socios.length - bajasAntes - 1);
    const invitado = ordenarEspera(LISTA_ESPERA)[libresDespues - 1];
    setClub((x) => ({ ...x, membresia: { ...x.membresia, [s.n]: { tipo: "baja", desde: HOY, motivo: motivoBaja, constancia: c } } }));
    st.addAudit("Baja de socio", `${s.nombre} (#${s.n}) se dio de baja. Motivo: ${motivoBaja}. Constancia ${c}. El historial se conserva.`, true);
    st.toast(`Baja registrada. Constancia ${c}.`);
    if (invitado) setTimeout(() => st.toast(`Se liberó un lugar: el sistema invitó a ${invitado.nombre}, que seguía en la lista de espera`), 900);
  };
  const reactivar = () => {
    setClub((x) => {
      const m = { ...x.membresia };
      delete m[s.n];
      return { ...x, membresia: m };
    });
    st.addAudit("Reactivación", `${s.nombre} (#${s.n}) volvió a estar activo`);
    st.toast(`${s.nombre} vuelve a estar activo. Su historial estaba intacto.`);
  };

  return (
    <div className="stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h2>Pausa o baja sin papeles</h2>
        <IdeaTag>Baja y pausa sin papeles</IdeaTag>
      </div>
      {mem ? (
        <div className="card flat">
          <div className="row between">
            <div>
              <b>{mem.tipo === "baja" ? "Dado de baja" : "Membresía en pausa"}</b>
              <div className="small muted">Desde {fechaCorta(mem.desde)}{mem.hasta ? ` hasta ${fechaCorta(mem.hasta)}` : ""} · {mem.motivo}</div>
              <div className="small">Constancia <span className="mono">{mem.constancia}</span>, enviada por mail y WhatsApp.</div>
            </div>
            <button type="button" className="btn green" onClick={reactivar}>Reactivar</button>
          </div>
          <p className="small muted" style={{ margin: "10px 0 0" }}>El historial de retiros, puntos y diario queda guardado. Mientras tanto no se le cobra la cuota{mem.tipo === "pausa" ? " y el lugar no se libera" : " y su lugar pasó a la lista de espera"}.</p>
        </div>
      ) : (
        <div className="grid g2">
          <div className="card flat stack">
            <b>Pausar la membresía</b>
            <span className="small muted">Por viaje o tratamiento. No paga cuota y conserva su lugar.</span>
            <div className="grid g2">
              <label>Motivo
                <select value={motivo} onChange={(e) => setMotivo(e.target.value)}>
                  <option>Viaje</option><option>Tratamiento médico</option><option>Razones personales</option>
                </select>
              </label>
              <label>Durante
                <select value={meses} onChange={(e) => setMeses(+e.target.value)}>
                  <option value={1}>1 mes</option><option value={2}>2 meses</option><option value={3}>3 meses</option>
                </select>
              </label>
            </div>
            <button type="button" className="btn" onClick={pausar}>Pausar con constancia</button>
          </div>
          <div className="card flat stack">
            <b>Dar de baja</b>
            <span className="small muted">Desde la app, en un minuto. Recibe constancia y puede volver cuando quiera.</span>
            <label>Motivo
              <select value={motivoBaja} onChange={(e) => setMotivoBaja(e.target.value)}>
                <option>Me mudo de ciudad</option><option>Ya no lo necesito</option><option>Me paso a cultivo propio</option><option>Otro</option>
              </select>
            </label>
            <label className="row nowrap" style={{ gap: 8, color: "var(--fg)" }}>
              <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
              <span className="small">Entiendo que libera su lugar y que el historial se conserva</span>
            </label>
            <button type="button" className="btn danger" disabled={!ok} onClick={baja}>Dar de baja</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Legajo portable ---------------- */

function TabLegajo({ s }: { s: Socio }) {
  const st = useStore();
  const lista = st.retiros.filter((r) => r.socio === s.n && !r.anulado);
  const porMes = new Map<string, { g: number; gens: Set<string> }>();
  for (const r of lista) {
    const k = r.fecha.slice(0, 7);
    const x = porMes.get(k) ?? { g: 0, gens: new Set<string>() };
    x.g += r.gramos;
    x.gens.add(GEN[r.gen].nombre);
    porMes.set(k, x);
  }
  const huella = firma(`${s.n}|${s.nombre}|${s.vence}|${lista.length}|${HOY}`);
  const padrino = s.padrino ? st.socio(s.padrino) : undefined;
  const h = hojaCss;
  return (
    <div className="stack">
      <div className="row between">
        <div className="row" style={{ gap: 8 }}>
          <IdeaTag>Legajo único y portable</IdeaTag>
          <span className="small muted">Para llevar a otro club o al médico.</span>
        </div>
        <div className="row">
          <button type="button" className="btn ghost sm" onClick={() => st.toast(`Legajo de ${s.nombre} enviado a su mail como PDF firmado`)}>Enviar por mail</button>
          <button type="button" className="btn green sm" onClick={imprimirHoja}>Imprimir o guardar PDF</button>
        </div>
      </div>
      <div className={h.hoja}>
        <div className={h.hojaHead}>
          <div>
            <div className={h.hojaMarca}>HOLISTIC CLUB</div>
            <div className={h.hojaMuted}>Asociación civil sin fines de lucro · Ley 27.350</div>
            <div style={{ marginTop: 6, fontWeight: 700, fontSize: 15 }}>Legajo del socio N° {s.n}</div>
            <div className={h.hojaMuted}>Emitido el {fechaCorta(HOY)} · Datos de ejemplo</div>
          </div>
          <QR value={`HOLISTIC-LEGAJO|${s.n}|${huella}`} size={84} />
        </div>
        <h3>Datos del socio</h3>
        <div className={h.hojaGrid}>
          <div><span>Nombre</span><b>{s.nombre}</b></div>
          <div><span>Socio desde</span><b>{fechaCorta(s.alta)}</b></div>
          <div><span>Edad</span><b>{s.edad} años</b></div>
          <div><span>DNI</span><b>{s.dni}</b></div>
          <div><span>Nivel</span><b>{s.nivel}</b></div>
          <div><span>Objetivo declarado</span><b>{s.objetivo}</b></div>
        </div>
        <h3>Autorización REPROCANN</h3>
        <div className={h.hojaGrid}>
          <div><span>Vencimiento</span><b>{fechaCorta(s.vence)}</b></div>
          <div><span>Cupo mensual</span><b>{s.cupo} g</b></div>
          <div><span>Estado</span><b>{dias(s.vence) < 0 ? "Vencida" : "Vigente"}</b></div>
          <div><span>Cuidador autorizado</span><b>{s.cuidador ?? "No tiene"}</b></div>
        </div>
        <h3>Historial de retiros</h3>
        <div className="tablewrap"><table>
          <thead><tr><th>Mes</th><th>Gramos</th><th>Genéticas</th></tr></thead>
          <tbody>
            {[...porMes].sort((a, b) => b[0].localeCompare(a[0])).map(([m, v]) => (
              <tr key={m}><td>{mesNombre(+m.slice(5))} {m.slice(0, 4)}</td><td>{fmt(v.g)} g</td><td>{[...v.gens].join(", ")}</td></tr>
            ))}
          </tbody>
        </table></div>
        <h3>Cuotas y consentimientos</h3>
        <div className={h.hojaGrid}>
          <div><span>Cuota</span><b>{s.cuota}</b></div>
          <div><span>Reglamento interno</span><b>Firmado {fechaCorta(s.alta)}</b></div>
          <div><span>Consentimiento informado</span><b>Firmado {fechaCorta(s.alta)}</b></div>
          <div><span>Política de datos</span><b>{s.consentimientoDatos ? `Firmada ${fechaCorta(s.alta)}` : "Pendiente"}</b></div>
          <div><span>Padrino</span><b>{padrino ? `${padrino.nombre} #${padrino.n}` : "Sin padrino"}</b></div>
          <div><span>Retiros registrados</span><b>{lista.length}</b></div>
        </div>
        <div className={h.hojaPie}>
          <span>Firmado digitalmente por la comisión directiva. Huella <b className="mono">{huella}</b>. Escaneá el QR para verificar que no fue modificado.</span>
        </div>
      </div>
    </div>
  );
}
