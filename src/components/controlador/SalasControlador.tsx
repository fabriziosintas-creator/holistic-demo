"use client";

// /cultivo: una plaqueta por sala. A la izquierda, la réplica en vivo del
// Controlador H; a la derecha, el equipo: conexión, sensores, la estación de
// potencia (6 tomas de 220 V) y sus 4 válvulas de riego de 12 V, una por zona.

import Link from "next/link";
import { useState } from "react";
import { Pill, Toggle } from "@/components/ui";
import { DISPOSITIVOS, EQUIPO, type Sala } from "@/lib/data";
import { INTRACTOR_INICIAL, WATTS_INTRACTOR, equipoDe, fotoperiodo, senal, tomasDe, type DevToma, type ZonaRiego } from "@/lib/data/controlador";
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
  // Estado de las zonas que informa el controlador: el panel muestra las válvulas en vivo
  const [zonas, setZonas] = useState<ZonaRiego[]>([]);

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
        <ControladorH key={sala.id} sala={sala} acabado={acabado} onZonas={setZonas} />
        <PanelEquipo sala={sala} zonas={zonas} />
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

function PanelEquipo({ sala, zonas }: { sala: Sala; zonas: ZonaRiego[] }) {
  const { toggleDevice, addAudit } = useStore();
  const [intractor, setIntractor] = useState<Record<string, boolean>>(INTRACTOR_INICIAL);
  const eq = equipoDe(sala.id);
  const sen = senal(eq.wifi);
  const resp = EQUIPO.find((p) => p.id === sala.responsable);
  const tomas = tomasDe(sala);
  const prendida = (d: DevToma) => (d === "intractor" ? !!intractor[sala.id] : sala.dev[d]);
  const watts = (d: DevToma) => (d === "intractor" ? WATTS_INTRACTOR : DISPOSITIVOS.find((x) => x.id === d)?.watts ?? 0);
  const consumo = tomas.filter((t) => prendida(t.dev)).reduce((a, t) => a + watts(t.dev), 0);
  const alternar = (d: DevToma) => {
    if (d !== "intractor") return toggleDevice(sala.id, d);
    const on = !intractor[sala.id];
    setIntractor((x) => ({ ...x, [sala.id]: on }));
    addAudit("Control manual", `${sala.nombre}: intractor ${on ? "encendido" : "apagado"}`);
  };
  const mmss = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
  const sustrato = zonas.length ? Math.round(zonas.reduce((a, z) => a + z.sustrato, 0) / zonas.length) : null;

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
        <span>Estación de potencia <b>conectada por cable</b></span>
        <span>Hora <b>reloj propio con pila</b></span>
        <span>Vinculación <b>Wi-Fi y Bluetooth</b></span>
      </div>
      <div className={s.eqDatos}>
        <span>{sala.detalleEtapa}</span>
        <span>Plan <b>{sala.plan}</b></span>
        <span>Responsable <b>{resp?.nombre}</b></span>
      </div>

      <div>
        <p className={s.bloqueTit}><span>Sensores conectados al controlador</span></p>
        <div className={s.sensores}>
          <span><b>Clima</b>{fmt(sala.t, 1)} ° · {sala.h} % · {sala.co2} ppm</span>
          <span><b>Luz</b>{fotoperiodo(sala)}</span>
          <span><b>Sustrato</b>{sustrato === null ? "Sin riego en secado" : `4 sondas · ${sustrato} % promedio`}</span>
        </div>
      </div>

      <div>
        <p className={s.bloqueTit}><span>Estación de potencia · 6 tomas de 220 V, unida al controlador por un solo cable</span><span>{fmt(consumo, 0)} W ahora</span></p>
        <div className={s.tomas}>
          {tomas.map((t) => {
            const on = prendida(t.dev);
            return (
              <div key={t.n} className={s.toma} data-on={on}>
                <span className={s.tomaIco}><IcoToma /></span>
                <small>Toma {t.n}</small>
                <b>{t.nombre}</b>
                <span className={s.fila}>
                  <small>{on ? `${fmt(watts(t.dev), 0)} W` : "Apagada"}</small>
                  <Toggle on={on} onClick={() => alternar(t.dev)} label={`${t.nombre}, toma ${t.n} de ${sala.nombre}`} />
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <p className={s.bloqueTit}><span>Válvulas de riego · 12 V, una por zona</span><span>Se abren desde Riego, en la pantalla del controlador</span></p>
        {zonas.length ? (
          <div className={s.valvulas}>
            {zonas.map((z) => (
              <span key={z.n} className={s.valvula} data-on={z.resta > 0}>
                <b>Zona {z.n}</b>
                {z.resta > 0 ? `Abierta · ${mmss(z.resta)}` : "Cerrada"}
              </span>
            ))}
          </div>
        ) : (
          <p className="muted small" style={{ margin: 0 }}>Sin riego: la sala está en secado.</p>
        )}
      </div>

      {sala.etapa !== "Secado" && (
        <div className={s.chips}>
          <span className={s.chipDato}><b>{fmt(sala.ph, 1)}</b>pH de la solución</span>
          <span className={s.chipDato}><b>{fmt(sala.ec, 1)}</b>EC (mS/cm)</span>
        </div>
      )}

      <p className={s.local}><span><b>Las reglas corren en el controlador.</b> Si se corta internet, la sala sigue regando, prendiendo luces y cuidando el clima, y con su reloj a pila mantiene los horarios aunque se corte la luz. Los datos se suben cuando vuelve la conexión.</span></p>
    </div>
  );
}
