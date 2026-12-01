"use client";

// Talleres con inscripción y cupo, eventos con entrada digital, charlas con
// profesionales y mentoría de cultivo en casa.

import { useState } from "react";
import s from "@/app/(panel)/academia/academia.module.css";
import { BarraLiquida } from "@/components/marca2/Instrumentos";
import { Modal, Pill, QR } from "@/components/ui";
import { AsiFunciona, Bloque, huella } from "@/components/gestion/comun";
import { CHARLAS, EVENTOS_ACADEMIA, SEGUIMIENTO_MENTORIA, TALLERES_INICIALES, type Evento, type Taller } from "@/lib/data/gestion";
import { dias, fechaCorta, fechaLarga, horaAhora, money } from "@/lib/format";
import { useStore } from "@/lib/store";

export function Talleres() {
  const { socios, addAudit, toast } = useStore();
  const destacados = socios.filter((x) => x.destacado);
  const [talleres, setTalleres] = useState<Taller[]>(TALLERES_INICIALES);
  const [espera, setEspera] = useState<Record<string, number[]>>({});
  const [presentes, setPresentes] = useState<Record<string, number[]>>({});
  const [socioN, setSocioN] = useState(1041);
  const [abierto, setAbierto] = useState<string | null>(null);
  const nombre = (n: number) => socios.find((x) => x.n === n)?.nombre ?? `#${n}`;

  const inscribir = (t: Taller) => {
    const n = socioN;
    if (t.inscriptos.includes(n) || espera[t.id]?.includes(n)) {
      toast(`${nombre(n)} ya está anotado en "${t.titulo}"`);
      return;
    }
    if (t.inscriptos.length >= t.cupo) {
      setEspera((e) => ({ ...e, [t.id]: [...(e[t.id] ?? []), n] }));
      toast(`Cupo lleno: ${nombre(n)} quedó primero en la lista de espera`);
      return;
    }
    setTalleres((l) => l.map((x) => (x.id === t.id ? { ...x, inscriptos: [...x.inscriptos, n] } : x)));
    addAudit("Inscripción a taller", `${nombre(n)} (#${n}) en "${t.titulo}" del ${fechaCorta(t.fecha)}`);
    toast(`${nombre(n)} inscripto. Le llega el recordatorio 24 h antes por WhatsApp.`);
  };

  const presente = (t: Taller, n: number) => {
    setPresentes((p) => {
      const l = p[t.id] ?? [];
      return { ...p, [t.id]: l.includes(n) ? l.filter((x) => x !== n) : [...l, n] };
    });
  };

  const abiertoT = talleres.find((t) => t.id === abierto);

  return (
    <Bloque titulo="Talleres con inscripción y cupo" idea="Talleres con inscripción y cupo">
      <div className="row" style={{ marginBottom: 10 }}>
        <label htmlFor="ta-socio" style={{ margin: 0 }}>Inscribir a</label>
        <select id="ta-socio" value={socioN} onChange={(e) => setSocioN(+e.target.value)} style={{ width: "auto", flex: 1 }}>
          {destacados.map((x) => <option key={x.n} value={x.n}>{x.nombre} (#{x.n})</option>)}
        </select>
      </div>
      <div className="stack">
        {talleres.map((t) => {
          const libres = t.cupo - t.inscriptos.length;
          return (
            <div key={t.id} className={s.taller}>
              <div className="row between">
                <div>
                  <b>{t.titulo}</b>
                  <div className="muted small"><span className="mono">{fechaLarga(t.fecha)} · {t.hora}</span> · con {t.docente}</div>
                </div>
                <Pill tone={libres > 2 ? "ok" : libres > 0 ? "warn" : "crit"}>{libres > 0 ? `${libres} lugares` : "Cupo lleno"}</Pill>
              </div>
              <div className={s.cupoFila}>
                <span><BarraLiquida valor={t.inscriptos.length / t.cupo} color={libres > 0 ? "var(--verde)" : "var(--roja)"} titulo={`${t.titulo}: ${t.inscriptos.length} de ${t.cupo} lugares ocupados`} alto={12} /></span>
                <span className={s.cupoNum}>{t.inscriptos.length}/{t.cupo}{espera[t.id]?.length ? ` · ${espera[t.id].length} en espera` : ""}</span>
              </div>
              <div className="row" style={{ marginTop: 8, gap: 6 }}>
                <button type="button" className="btn green sm" onClick={() => inscribir(t)}>{libres > 0 ? "Inscribir" : "Anotar en lista de espera"}</button>
                <button type="button" className="btn ghost sm" onClick={() => setAbierto(t.id)}>Asistencia por QR</button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={!!abiertoT} onClose={() => setAbierto(null)} title={abiertoT ? `Asistencia · ${abiertoT.titulo}` : ""}>
        {abiertoT && (
          <div className="row" style={{ alignItems: "flex-start", gap: 16 }}>
            <div style={{ textAlign: "center" }}>
              <QR value={`HOLISTIC|TALLER|${abiertoT.id}|${abiertoT.fecha}`} size={140} />
              <div className="tiny muted" style={{ marginTop: 4 }}>Se proyecta en la sala: cada socio lo escanea con su app</div>
            </div>
            <div className="stack tight" style={{ flex: "1 1 220px" }}>
              <b className="small">{(presentes[abiertoT.id] ?? []).length} de {abiertoT.inscriptos.length} presentes</b>
              {abiertoT.inscriptos.map((n) => {
                const ok = (presentes[abiertoT.id] ?? []).includes(n);
                return (
                  <button key={n} type="button" className="row between small" style={{ background: "var(--panel-2)", border: "1px solid var(--line)", borderRadius: 6, padding: "6px 8px" }} onClick={() => presente(abiertoT, n)}>
                    <span>{nombre(n)}</span>
                    {ok ? <Pill tone="ok">Presente</Pill> : <span className="muted tiny">Simular escaneo</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </Modal>
    </Bloque>
  );
}

export function EventosEntrada() {
  const { addAudit, toast } = useStore();
  const [eventos, setEventos] = useState<Evento[]>(EVENTOS_ACADEMIA);
  const [entrada, setEntrada] = useState<{ ev: Evento; codigo: string; hora: string } | null>(null);
  const [mias, setMias] = useState(0);

  const sacar = (e: Evento) => {
    if (e.vendidas >= e.cupo) {
      toast("Entradas agotadas");
      return;
    }
    const hora = horaAhora();
    const codigo = huella(`${e.id}|${e.vendidas + 1}|${hora}`).toUpperCase();
    setEventos((l) => l.map((x) => (x.id === e.id ? { ...x, vendidas: x.vendidas + 1 } : x)));
    setEntrada({ ev: e, codigo, hora });
    setMias((m) => m + 1);
    addAudit("Entrada a evento", `${e.nombre}: entrada ${codigo}${e.precio ? ` por ${money(e.precio)} con MercadoPago (precio de ejemplo)` : " sin cargo"}`);
  };

  return (
    <Bloque titulo="Eventos con entrada digital" idea="Eventos con entrada digital" accion={mias > 0 ? <Pill tone="ok">{mias} entradas emitidas</Pill> : undefined}>
      <div className="stack">
        {eventos.map((e) => (
          <div key={e.id} className={s.taller}>
            <div className="row between">
              <div>
                <b>{e.nombre}</b>
                <div className="muted small"><span className="mono">{fechaLarga(e.fecha)}</span> · {e.lugar} · faltan {dias(e.fecha)} días</div>
              </div>
              <Pill tone={e.precio ? "info" : "ok"}>{e.precio ? `Anticipada ${money(e.precio)}` : "Gratis para socios"}</Pill>
            </div>
            <div className={s.cupoFila}>
              <span><BarraLiquida valor={e.vendidas / e.cupo} color={e.vendidas >= e.cupo ? "var(--roja)" : "var(--etiqueta)"} titulo={`${e.nombre}: ${e.vendidas} de ${e.cupo} entradas`} alto={12} /></span>
              <span className={s.cupoNum}>{e.vendidas}/{e.cupo}</span>
              <button type="button" className="btn sm" onClick={() => sacar(e)}>Sacar entrada</button>
            </div>
          </div>
        ))}
      </div>
      <p className="muted tiny" style={{ marginTop: 8 }}>Precios de ejemplo. En la puerta se valida cada QR una sola vez.</p>

      <Modal open={!!entrada} onClose={() => setEntrada(null)} title="Tu entrada">
        {entrada && (
          <div className="stack">
            <div className={s.ticket}>
              <div className={s.ticketInfo}>
                <div className={s.ticketRotulo}>Holistic · Entrada digital</div>
                <b className={s.ticketEvento}>{entrada.ev.nombre}</b>
                <div className="small">{fechaLarga(entrada.ev.fecha)} · {entrada.ev.lugar}</div>
                <div className="small" style={{ color: "#4f554f" }}>{entrada.ev.precio ? `Pagada con MercadoPago · ${money(entrada.ev.precio)}` : "Sin cargo"} · emitida {entrada.hora}</div>
                <div className="mono small" style={{ marginTop: 8 }}>N.º {entrada.codigo}</div>
              </div>
              <div className={s.ticketQr}><QR value={`HOLISTIC|ENTRADA|${entrada.ev.id}|${entrada.codigo}`} size={110} /></div>
            </div>
            <button type="button" className="btn green sm" onClick={() => { toast("Entrada enviada por WhatsApp y guardada en la app"); setEntrada(null); }}>Enviar por WhatsApp</button>
          </div>
        )}
      </Modal>
    </Bloque>
  );
}

export function Charlas() {
  const { toast } = useStore();
  const [anotados, setAnotados] = useState(23);
  const [yo, setYo] = useState(false);
  return (
    <Bloque titulo="Charlas con profesionales" idea="Charlas con profesionales">
      <div className="stack tight">
        {CHARLAS.map((c) => (
          <div key={c.id} className="row nowrap" style={{ alignItems: "flex-start", borderBottom: "1px dashed var(--line)", paddingBottom: 8 }}>
            <span className={s.charlaMini} aria-hidden="true">
              {c.grabada
                ? <svg width="16" height="16" viewBox="0 0 16 16"><path d="M4.5 2.3v11.4L13.2 8z" fill="currentColor" /></svg>
                : <span className={s.envivo}>VIVO</span>}
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <b className="small">{c.titulo}</b>
              <div className="muted tiny">{c.profesional}</div>
              <div className="tiny muted">{c.grabada ? `Grabada · ${c.min} min · ${c.vistas} vistas` : `En vivo el ${fechaLarga(c.fecha)} · ${anotados} anotados`}</div>
            </div>
            {c.grabada
              ? <button type="button" className="btn ghost sm" onClick={() => toast(`Abriendo la grabación: ${c.titulo}`)}>Ver</button>
              : <button type="button" className="btn ghost sm" disabled={yo} onClick={() => { setYo(true); setAnotados((a) => a + 1); toast("Anotado. Te llega el link 1 h antes."); }}>{yo ? "Anotado" : "Anotarme"}</button>}
          </div>
        ))}
      </div>
      <AsiFunciona>un ciclo mensual con médicos, abogados y agrónomos; queda grabado en la app. Lo de salud es información general, nunca consejo médico.</AsiFunciona>
    </Bloque>
  );
}

export function Mentoria() {
  const { socios, toast, addAudit } = useStore();
  const socio = socios.find((x) => x.n === 1110);
  const enCasa = socios.filter((x) => x.cultivaEnCasa).length;
  const [items, setItems] = useState(SEGUIMIENTO_MENTORIA);
  const [subida, setSubida] = useState(false);

  const subirFoto = () => {
    setSubida(true);
    setItems((l) => l.map((x) => (x.semana === 5 ? { ...x, nota: "Foto recibida. El ingeniero responde en el día.", quien: socio?.nombre ?? "Socio", estado: "info" as const } : x)));
    toast("Foto enviada al equipo agronómico");
    setTimeout(() => {
      setItems((l) => [...l.filter((x) => x.semana !== 5), { semana: 5, nota: "Se ven sanas. Esta semana pasá a Pro Flora 0,75 g/L (dosis de ejemplo) y bajá la humedad.", quien: "Bruno A.", estado: "ok" as const }]);
      addAudit("Mentoría", `Bruno A. respondió el seguimiento semanal de ${socio?.nombre ?? "un socio"}`);
      toast("Bruno A. respondió tu seguimiento");
    }, 1800);
  };

  return (
    <Bloque titulo="Mentoría de cultivo en casa" idea="Mentoría de cultivo en casa" accion={<Pill tone="info">{enCasa} socios cultivan en casa</Pill>}>
      <div className="row between small" style={{ marginBottom: 10 }}>
        <span><b>{socio?.nombre ?? "Socio"}</b> <span className="muted">· 3 Blue Dream automáticas en el balcón · Línea Pro</span></span>
        <span className="muted">Semana 5 de 10</span>
      </div>
      <div className={s.timeline}>
        {items.map((x) => (
          <div key={x.semana} className={s.tlItem}>
            <span className={s.tlDot} style={{ background: `var(--${x.estado})` }}>{x.semana}</span>
            <div>
              <div className="small">{x.nota}</div>
              <div className="tiny muted">{x.quien}</div>
            </div>
          </div>
        ))}
      </div>
      <button type="button" className="btn green sm" disabled={subida} onClick={subirFoto}>{subida ? "Foto enviada" : "Subir la foto de la semana 5"}</button>
    </Bloque>
  );
}
