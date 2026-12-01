"use client";

// "Tus Controladores H": los equipos de cada sala con el mismo anillo de estado
// que tiene la perilla, y el alta de un equipo nuevo con la pantalla de arranque.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { equipoDe, senal } from "@/lib/data/controlador";
import { useStore } from "@/lib/store";
import { ArranqueH, EstadoH, PantallaSuelta, estadoDeSala } from "./ControladorH";
import s from "./controlador.module.css";

interface Nuevo { codigo: string; sala: string }

export function FlotaH() {
  const { salas, toast, addAudit } = useStore();
  const [nuevos, setNuevos] = useState<Nuevo[]>([]);
  const [abierto, setAbierto] = useState(false);

  return (
    <div className="card">
      <div className="row between" style={{ marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>Tus Controladores H</h2>
          <p className="muted small" style={{ margin: "2px 0 0" }}>El anillo es el mismo que el de la perilla: menta, todo en rango; ámbar, hay algo para atender; rojo, alarma.</p>
        </div>
      </div>
      <div className={s.flota}>
        {salas.map((sala) => {
          const eq = equipoDe(sala.id);
          const est = estadoDeSala(sala);
          return (
            <Link key={sala.id} href="/cultivo" className={s.eqCard}>
              <EstadoH estado={est} size={42} titulo={est === "ok" ? "En rango" : "Para atender"} />
              <span>
                <b>{sala.nombre}</b>
                <small>{eq.codigo} · Wi-Fi {senal(eq.wifi).txt.toLowerCase()}</small>
                <small className={est === "ok" ? "ok-text" : "warn-text"}>{est === "ok" ? "En rango" : "Para atender"}</small>
              </span>
            </Link>
          );
        })}
        {nuevos.map((n) => (
          <div key={n.codigo} className={s.eqCard}>
            <EstadoH estado="ok" size={42} titulo="Recién vinculado" />
            <span>
              <b>{n.sala}</b>
              <small>{n.codigo} · firmware 1.4.2</small>
              <small>Vinculado recién · sin historial</small>
            </span>
          </div>
        ))}
        <button type="button" className={s.vincular} onClick={() => setAbierto(true)}>
          <span aria-hidden="true">+</span>Vincular un controlador
        </button>
      </div>
      {abierto && (
        <Vincular
          ocupados={nuevos.map((n) => n.codigo)}
          onCerrar={() => setAbierto(false)}
          onListo={(n) => {
            setNuevos((x) => [...x, n]);
            addAudit("Controlador H vinculado", `${n.codigo} en ${n.sala}`);
            toast(`Controlador ${n.codigo} vinculado a ${n.sala}`);
          }}
        />
      )}
    </div>
  );
}

function Vincular({ ocupados, onCerrar, onListo }: { ocupados: string[]; onCerrar: () => void; onListo: (n: Nuevo) => void }) {
  const [codigo, setCodigo] = useState("");
  const [sala, setSala] = useState("Sala 5 · Esquejes");
  const [paso, setPaso] = useState<"datos" | "buscando" | "listo">("datos");
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const limpio = codigo.trim().toUpperCase().replace(/^H-?/, "H-");
  const valido = /^H-\d{4}$/.test(limpio) && !ocupados.includes(limpio) && !["H-0142", "H-0143", "H-0151", "H-0158"].includes(limpio);

  const vincular = () => {
    if (!valido) return;
    setPaso("buscando");
    timer.current = window.setTimeout(() => {
      setPaso("listo");
      onListo({ codigo: limpio, sala });
    }, 1800);
  };

  return (
    <div className="modal-back" onClick={onCerrar}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="vincular-tit" onClick={(e) => e.stopPropagation()} style={{ width: "min(480px, 100%)" }}>
        <div className={s.modalCuerpo}>
          <h2 id="vincular-tit" style={{ margin: 0 }}>Vincular un Controlador H</h2>
          <PantallaSuelta>
            <ArranqueH texto={paso === "datos" ? "Esperando el código del equipo" : paso === "buscando" ? `Buscando ${limpio} en la red del club…` : `${limpio} conectado`} />
          </PantallaSuelta>
          {paso === "datos" && (
            <>
              <p className="muted small" style={{ margin: 0 }}>Enchufá el equipo: arranca con la H en el anillo. El código está en la etiqueta de atrás (por ejemplo, H-0177).</p>
              <label className="small">Código del equipo
                <div className={s.codigo}>
                  <input type="text" value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="H-0177" aria-invalid={codigo !== "" && !valido} onKeyDown={(e) => e.key === "Enter" && vincular()} autoFocus />
                </div>
              </label>
              <label className="small">Sala
                <select value={sala} onChange={(e) => setSala(e.target.value)} style={{ width: "100%" }}>
                  <option>Sala 5 · Esquejes</option>
                  <option>Sala 6 · Exterior</option>
                  <option>Depósito de curado</option>
                </select>
              </label>
              {codigo !== "" && !valido && <p className="tiny warn-text" style={{ margin: 0 }}>Tiene que ser H y cuatro números, de un equipo que no esté vinculado.</p>}
              <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
                <button type="button" className="btn ghost sm" onClick={onCerrar}>Cancelar</button>
                <button type="button" className="btn green sm" disabled={!valido} onClick={vincular}>Vincular</button>
              </div>
            </>
          )}
          {paso === "buscando" && <p className="muted small" style={{ margin: 0 }}>El equipo se conecta al Wi-Fi del club y baja las reglas de la sala. Tarda unos segundos.</p>}
          {paso === "listo" && (
            <>
              <p className="small" style={{ margin: 0 }}>Listo: <b>{limpio}</b> ya mide en <b>{sala}</b>. Las reglas corren en el equipo, así que sigue funcionando aunque se corte internet.</p>
              <div className="row" style={{ justifyContent: "flex-end" }}>
                <button type="button" className="btn green sm" onClick={onCerrar}>Cerrar</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
