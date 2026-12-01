"use client";

// /cultivo: una plaqueta por sala. A la izquierda, la réplica en vivo del
// Controlador H; a la derecha, el equipo (conexión, estación de tomas, salidas
// de 12 V) con los mismos interruptores que en la pantalla del equipo.

import Link from "next/link";
import { useState } from "react";
import { Pill, Toggle } from "@/components/ui";
import { DISPOSITIVOS, EQUIPO, type Sala } from "@/lib/data";
import { ESTACION, SALIDAS_12V, equipoDe, senal } from "@/lib/data/controlador";
import { fmt } from "@/lib/format";
import { useStore } from "@/lib/store";
import { ControladorH, EstadoH, estadoDeSala, type Acabado } from "./ControladorH";
import s from "./controlador.module.css";

export function SalasControlador() {
  const { salas } = useStore();
  // Arranca en la Sala 2: es la que muestra el video del prototipo (Vegetativo · semana 3)
  const [sel, setSel] = useState(salas[1]?.id ?? salas[0].id);
  const sala = salas.find((x) => x.id === sel) ?? salas[0];
  // El acabado final del equipo todavía no está decidido: se pueden mostrar los dos
  const [acabado, setAcabado] = useState<Acabado>("grafito");

  return (
    <div className="card">
      <div className="row between" style={{ marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>Controladores H</h2>
          <p className="muted small" style={{ margin: "2px 0 0" }}>Una plaqueta por sala. Lo que ves acá es lo mismo que muestra la pantalla del equipo, al mismo tiempo.</p>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <div className={s.acabado} role="group" aria-label="Acabado del equipo">
            <span>Acabado</span>
            <button type="button" aria-pressed={acabado === "grafito"} onClick={() => setAcabado("grafito")}><i style={{ background: "linear-gradient(135deg, var(--device-body-top), var(--device-body-bottom))" }} />Grafito</button>
            <button type="button" aria-pressed={acabado === "plata"} onClick={() => setAcabado("plata")}><i style={{ background: "linear-gradient(150deg, #f0f2f4, #aeb5bb)" }} />Plata</button>
          </div>
          <Link href="/automatizacion" className="btn ghost sm">Reglas del controlador</Link>
        </div>
      </div>

      <div className={s.salas} role="group" aria-label="Elegí la sala">
        {salas.map((x) => (
          <button key={x.id} type="button" className={s.salaBtn} aria-pressed={x.id === sala.id} onClick={() => setSel(x.id)}>
            <EstadoH estado={estadoDeSala(x)} size={34} />
            <span>
              <b>{x.nombre}</b>
              <small>{fmt(x.t, 1)}° · {x.h} % · {x.co2} ppm</small>
            </span>
          </button>
        ))}
      </div>

      <div className={s.duo}>
        <ControladorH key={sala.id} sala={sala} acabado={acabado} />
        <PanelEquipo sala={sala} />
      </div>
    </div>
  );
}

function IcoToma() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <circle cx="9" cy="11" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="15" cy="11" r="1.3" fill="currentColor" stroke="none" />
      <path d="M12 15v2.4" strokeLinecap="round" />
    </svg>
  );
}

function PanelEquipo({ sala }: { sala: Sala }) {
  const { toggleDevice } = useStore();
  const eq = equipoDe(sala.id);
  const sen = senal(eq.wifi);
  const resp = EQUIPO.find((p) => p.id === sala.responsable);
  const dev = (id: (typeof DISPOSITIVOS)[number]["id"]) => DISPOSITIVOS.find((d) => d.id === id)!;
  const consumo = DISPOSITIVOS.filter((d) => sala.dev[d.id]).reduce((a, d) => a + d.watts, 0);

  return (
    <div className={s.panelEq}>
      <div className={s.eqTop}>
        <h3><i>H</i> Controlador {eq.codigo}</h3>
        <Pill tone="ok">Conectado</Pill>
      </div>
      <div className={s.eqDatos}>
        <span>
          <span className={s.barras} aria-hidden="true">{[5, 7, 9, 11].map((h, i) => <i key={h} className={i < sen.barras ? s.on : ""} style={{ height: h }} />)}</span>
          Wi-Fi <b>{sen.txt}</b> ({eq.wifi} dBm)
        </span>
        <span>Firmware <b>{eq.firmware}</b></span>
        <span>Última lectura <b>{eq.ultimaLectura}</b></span>
      </div>
      <div className={s.eqDatos}>
        <span>{sala.detalleEtapa}</span>
        <span>Plan <b>{sala.plan}</b></span>
        <span>Responsable <b>{resp?.nombre}</b></span>
      </div>

      <div>
        <p className={s.bloqueTit}><span>Estación de tomas · 220 V, unida al controlador por un solo cable</span><span>{fmt(consumo, 0)} W ahora</span></p>
        <div className={s.tomas}>
          {ESTACION.map((t) => {
            const d = dev(t.dev);
            const on = sala.dev[t.dev];
            return (
              <div key={t.toma} className={s.toma} data-on={on}>
                <span className={s.tomaIco}><IcoToma /></span>
                <small>Toma {t.toma}</small>
                <b>{d.nombre}</b>
                <span className={s.fila}>
                  <small>{on ? `${fmt(d.watts, 0)} W` : "Apagada"}</small>
                  <Toggle on={on} onClick={() => toggleDevice(sala.id, t.dev)} label={`${d.nombre}, toma ${t.toma} de ${sala.nombre}`} />
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <p className={s.bloqueTit}><span>Salidas de 12 V del controlador</span></p>
        <div className={s.salidas}>
          {SALIDAS_12V.map((x) => (
            <div key={x.dev}>
              <span>{x.nombre}</span>
              <Toggle on={sala.dev[x.dev]} onClick={() => toggleDevice(sala.id, x.dev)} label={`${x.nombre} de ${sala.nombre}`} />
            </div>
          ))}
        </div>
      </div>

      {sala.etapa !== "Secado" && (
        <div className={s.chips}>
          <span className={s.chipDato}><b>{fmt(sala.ph, 1)}</b>pH de la solución</span>
          <span className={s.chipDato}><b>{fmt(sala.ec, 1)}</b>EC (mS/cm)</span>
          <span className={s.chipDato}><b>{fmt(sala.sustrato, 0)} %</b>Sustrato promedio</span>
        </div>
      )}

      <p className={s.local}><span><b>Las reglas corren en el controlador.</b> Si se corta internet, la sala sigue regando, prendiendo luces y cuidando el clima; los datos se suben cuando vuelve la conexión.</span></p>
    </div>
  );
}
