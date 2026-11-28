"use client";

// Contenido para redes listo (posteo con la estética Holistic) y programa de embajadores.

import { useState } from "react";
import s from "@/app/(panel)/academia/academia.module.css";
import { Pill } from "@/components/ui";
import { AsiFunciona, Bloque } from "@/components/gestion/comun";
import { GEN } from "@/lib/data";
import { TALLERES_INICIALES } from "@/lib/data/gestion";
import { dias, fechaLarga, fmt } from "@/lib/format";
import { useStore } from "@/lib/store";

type Estilo = "dato" | "historia" | "invitacion";

export function ContenidoRedes() {
  const { lotes, toast, addAudit } = useStore();
  const cosechas = lotes.filter((l) => l.analisis && l.estado !== "Agotado");
  const fuentes = [
    ...cosechas.map((l) => ({ id: l.id, label: `Cosecha ${l.id} · ${GEN[l.gen].nombre}`, tipo: "cosecha" as const })),
    ...TALLERES_INICIALES.map((t) => ({ id: t.id, label: `Taller: ${t.titulo}`, tipo: "taller" as const })),
  ];
  const [fuente, setFuente] = useState(fuentes[0]?.id ?? "");
  const [estilo, setEstilo] = useState<Estilo>("dato");

  const f = fuentes.find((x) => x.id === fuente) ?? fuentes[0];
  const lote = lotes.find((l) => l.id === f?.id);
  const taller = TALLERES_INICIALES.find((t) => t.id === f?.id);
  const color = lote ? GEN[lote.gen].color : "#5ec8e8";

  let titulo = "";
  let datos: [string, string][] = [];
  let caption = "";
  if (lote) {
    const g = GEN[lote.gen];
    const rinde = Math.round(lote.pesoSeco / lote.plantas);
    titulo = estilo === "dato" ? `${rinde} g por planta` : estilo === "historia" ? `De esqueje a frasco en ${dias(lote.envasado ?? lote.cosecha) - dias(lote.siembra)} días` : `Así nutrimos ${g.nombre}`;
    datos = [["Genética", g.nombre], ["Plan", lote.plan], ["Plantas", String(lote.plantas)], ["Análisis", `${fmt(lote.analisis!.thc, 1)}% THC`]];
    caption = estilo === "dato"
      ? `${g.nombre} cosechada el ${fechaLarga(lote.cosecha)}: ${rinde} g por planta con ${lote.plan} de Holistic. Cada frasco tiene su pasaporte con QR y su análisis. #Holistic #CultivoResponsable #${lote.plan.replace(/\s/g, "")}`
      : estilo === "historia"
        ? `Seguimos el lote ${lote.id} desde el esqueje hasta el frasco: riego, clima y análisis, todo registrado. Transparencia de punta a punta. #Holistic #Trazabilidad`
        : `${g.nombre} en floración con ${lote.plan}: dosis semana a semana y clima en piloto automático. ¿Querés aprender a hacerlo en casa? Mirá la Academia Holistic. #Holistic #Academia`;
  } else if (taller) {
    titulo = estilo === "invitacion" ? `Taller: ${taller.titulo}` : estilo === "historia" ? "Aprendimos juntos" : `${taller.cupo} lugares`;
    datos = [["Fecha", fechaLarga(taller.fecha)], ["Hora", taller.hora], ["Con", taller.docente], ["Cupo", `${taller.cupo - taller.inscriptos.length} libres`]];
    caption = `${taller.titulo} el ${fechaLarga(taller.fecha)} a las ${taller.hora} en la sede, con ${taller.docente}. Cupo limitado: inscribite desde la app. #Holistic #Talleres #CultivoEnCasa`;
  }
  caption += "\n\nContenido educativo. Club para socios autorizados por REPROCANN.";

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      toast("Texto copiado. La imagen queda lista para descargar.");
    } catch {
      toast("Texto listo para copiar");
    }
    addAudit("Contenido para redes", `Posteo generado desde ${f?.label}`);
  };

  return (
    <Bloque titulo="Contenido para redes listo" idea="Contenido para redes listo">
      <div className="grid g2" style={{ alignItems: "start" }}>
        <div className="stack">
          <div>
            <label htmlFor="redes-fuente">Elegí una cosecha o un taller</label>
            <select id="redes-fuente" value={fuente} onChange={(e) => setFuente(e.target.value)}>
              {fuentes.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>Estilo</div>
            <div className="chips">
              {([["dato", "Dato que impacta"], ["historia", "Detrás de escena"], ["invitacion", "Invitación"]] as const).map(([id, l]) => (
                <button key={id} type="button" className={`chip ${estilo === id ? "on" : ""}`} onClick={() => setEstilo(id)}>{l}</button>
              ))}
            </div>
          </div>
          <div className="card flat" style={{ padding: 12 }}>
            <div className="tiny muted" style={{ marginBottom: 4 }}>Texto sugerido</div>
            <p className="small" style={{ whiteSpace: "pre-line", margin: 0 }}>{caption}</p>
          </div>
          <div className="row">
            <button type="button" className="btn green sm" onClick={copiar}>Copiar texto</button>
            <button type="button" className="btn ghost sm" onClick={() => toast("Imagen de 1080 x 1080 lista en la galería (demo)")}>Descargar imagen</button>
          </div>
        </div>
        <div style={{ display: "grid", placeItems: "center" }}>
          <div className={s.post}>
            <span className={s.postGlow} style={{ background: color }} />
            <div className="row between" style={{ position: "relative" }}>
              <span className={s.postMarca}>Holistic</span>
              <span className="tiny mono" style={{ color }}>{lote ? lote.id : "ACADEMIA"}</span>
            </div>
            <div className={s.postTitulo}>{titulo}</div>
            <div className={s.postDatos}>
              {datos.map(([k, v]) => <span key={k}><span style={{ color: "var(--muted)" }}>{k}</span><b>{v}</b></span>)}
            </div>
            <div className={s.postBar}><i style={{ background: "#5fd38d" }} /><i style={{ background: "#5ec8e8" }} /><i style={{ background: "#a98bf0" }} /><i style={{ background: "#f28ab8" }} /></div>
          </div>
        </div>
      </div>
      <AsiFunciona>la IA toma las fotos y los datos reales de la cosecha o del taller y arma el posteo con la tipografía y los colores de la Línea Race.</AsiFunciona>
    </Bloque>
  );
}

export function Embajadores() {
  const { socios, actualizarSocio, sumarPuntos, addAudit } = useStore();
  const embajadores = socios.filter((x) => x.destacado && x.nivel === "Cosecha");
  const sinPadrino = socios.filter((x) => !x.padrino && x.alta >= "2026-01-01" && x.nivel !== "Cosecha").slice(0, 4);
  const [elegido, setElegido] = useState<Record<number, number>>({});
  const ahijados = (n: number) => socios.filter((x) => x.padrino === n);

  const asignar = (nuevo: number) => {
    const padrino = elegido[nuevo] ?? embajadores[0]?.n;
    const p = socios.find((x) => x.n === padrino);
    const a = socios.find((x) => x.n === nuevo);
    if (!p || !a) return;
    actualizarSocio(nuevo, { padrino });
    addAudit("Embajadores", `${p.nombre} (#${p.n}) acompaña a ${a.nombre} (#${a.n})`);
    sumarPuntos(padrino, 100, `${p.nombre} apadrina a ${a.nombre}`);
  };

  return (
    <Bloque titulo="Programa de embajadores" idea="Programa de embajadores" accion={<Pill tone="ok">{embajadores.length} embajadores</Pill>}>
      <div className="stack tight">
        {embajadores.slice(0, 5).map((e) => (
          <div key={e.n} className="row between small" style={{ borderBottom: "1px dashed var(--line)", paddingBottom: 6 }}>
            <span><b>{e.nombre}</b> <span className="muted">· nivel {e.nivel} · {fmt(e.puntos)} pts</span></span>
            <span className="muted">{ahijados(e.n).length ? `Acompaña a ${ahijados(e.n).map((x) => x.nombre).join(", ")}` : "Disponible"}</span>
          </div>
        ))}
      </div>
      <div className="divider" />
      <b className="small">Socios nuevos sin padrino</b>
      <div className="stack tight" style={{ marginTop: 6 }}>
        {sinPadrino.length === 0 && <span className="muted small">Todos los socios nuevos tienen padrino.</span>}
        {sinPadrino.map((x) => (
          <div key={x.n} className="row nowrap small">
            <span style={{ flex: 1, minWidth: 0 }}>{x.nombre} <span className="muted tiny">#{x.n}</span></span>
            <select aria-label={`Padrino para ${x.nombre}`} value={elegido[x.n] ?? embajadores[0]?.n} onChange={(e) => setElegido((m) => ({ ...m, [x.n]: +e.target.value }))} style={{ width: 120, padding: "5px 6px" }}>
              {embajadores.map((e) => <option key={e.n} value={e.n}>{e.nombre}</option>)}
            </select>
            <button type="button" className="btn ghost sm" onClick={() => asignar(x.n)}>Asignar</button>
          </div>
        ))}
      </div>
      <AsiFunciona>el embajador suma 100 Holistic Points por cada socio nuevo que acompaña en su primer mes y un taller gratis cada tres.</AsiFunciona>
    </Bloque>
  );
}
