"use client";

// Reglas como diagrama de circuito: sensor → condición → actuador, unidos por
// cables. Con los datos en vivo del store: cuando el sensor sale de rango, el
// cable de entrada se enciende en amarillo (la bandera de atención) y el de
// salida en verde (el equipo responde), con la corriente que corre por el cable.
// Cada evento nuevo de la regla en el registro manda una chispa por los cables.
// El tablero es oscuro, como el controlador de la sala.

import { Bandera } from "@/components/carrera";
import { Toggle } from "@/components/ui";
import type { EventoSala, Sala } from "@/lib/data";
import { fmt } from "@/lib/format";
import c from "./automatizacion.module.css";

export interface Regla {
  id: string;
  si: string;
  entonces: string;
  sensor: string;
  actuador: string;
  /** Mensajes del registro que cuentan como un disparo de la regla. */
  patron: RegExp | null;
}

export const REGLAS: Regla[] = [
  { id: "hum", si: "la humedad pasa el objetivo de la etapa", entonces: "prende el deshumidificador y avisa por WhatsApp al responsable", sensor: "Humedad", actuador: "Deshumidificador", patron: /humedad/i },
  { id: "temp", si: "la temperatura pasa el objetivo", entonces: "extractor al 100%", sensor: "Temperatura", actuador: "Extractor", patron: /temperatura/i },
  { id: "riego", si: "el sustrato baja de 35%", entonces: "riega 2 L por maceta con la dosis Holistic de la semana", sensor: "Sustrato", actuador: "Riego", patron: /riego/i },
  { id: "co2", si: "el CO2 baja de 600 ppm con las luces prendidas", entonces: "inyecta CO2 hasta 900 ppm", sensor: "CO2", actuador: "Inyección de CO2", patron: /co2 en \d|inyecta co2/i },
  { id: "luz", si: "se corta la luz", entonces: "avisa al instante y reenciende de a uno", sensor: "Red eléctrica", actuador: "Reencendido", patron: /luz|apag/i },
  { id: "foto", si: "la sala pasa a floración", entonces: "cambia solo el fotoperíodo a 12/12", sensor: "Etapa", actuador: "Timer de luces", patron: /fotoper|12\/12/i },
];

export type EstadoRegla = "pausada" | "armada" | "dispara";

export interface Lectura {
  valor: string;
  donde: string;
  /** El sensor está fuera de la condición: la regla dispara. */
  fuera: boolean;
  actuadorOn: boolean;
  equipo: string;
}

const corto = (s: Sala) => s.nombre.split(" · ")[0];
const mayor = (xs: Sala[], f: (s: Sala) => number) => xs.reduce((a, b) => (f(b) > f(a) ? b : a));
const menor = (xs: Sala[], f: (s: Sala) => number) => xs.reduce((a, b) => (f(b) < f(a) ? b : a));

/** Lectura en vivo del sensor de la regla: la sala más comprometida. */
export function leer(r: Regla, salas: Sala[], eventos: EventoSala[]): Lectura {
  const vivas = salas.filter((s) => s.etapa !== "Secado");
  switch (r.id) {
    case "hum": {
      const s = mayor(salas, (x) => x.h - x.obj.h[1]);
      return { valor: `${s.h} %`, donde: `${corto(s)} · objetivo hasta ${s.obj.h[1]} %`, fuera: s.h > s.obj.h[1], actuadorOn: s.dev.deshum, equipo: `${corto(s)}: ${s.dev.deshum ? "encendido" : "apagado"}` };
    }
    case "temp": {
      const s = mayor(salas, (x) => x.t - x.obj.t[1]);
      return { valor: `${fmt(s.t, 1)} °C`, donde: `${corto(s)} · objetivo hasta ${s.obj.t[1]} °C`, fuera: s.t > s.obj.t[1], actuadorOn: s.dev.extractor, equipo: `${corto(s)}: ${s.dev.extractor ? "encendido" : "apagado"}` };
    }
    case "riego": {
      const s = menor(vivas, (x) => x.sustrato);
      return { valor: `${fmt(s.sustrato, 1)} %`, donde: `${corto(s)} · riega bajo 35 %`, fuera: s.sustrato < 35, actuadorOn: s.dev.riego, equipo: `${corto(s)}: ${s.dev.riego ? "regando" : "en espera"}` };
    }
    case "co2": {
      const conLuz = vivas.filter((x) => x.dev.luces);
      const s = menor(conLuz.length ? conLuz : vivas, (x) => x.co2);
      return { valor: `${s.co2} ppm`, donde: `${corto(s)} · luces ${s.dev.luces ? "prendidas" : "apagadas"}`, fuera: s.dev.luces && s.co2 < 600, actuadorOn: s.dev.co2, equipo: `${corto(s)}: ${s.dev.co2 ? "inyectando" : "cerrada"}` };
    }
    case "luz": {
      // El último aviso de la red manda: si fue un corte y todavía no volvió, la regla está actuando.
      const ultimo = eventos.find((e) => /corte de luz|volvió la luz/i.test(e.mensaje));
      const sinLuz = !!ultimo && /corte de luz/i.test(ultimo.mensaje);
      return { valor: sinLuz ? "Sin tensión" : "Con tensión", donde: "Toda la sede", fuera: sinLuz, actuadorOn: sinLuz, equipo: sinLuz ? "Reencendiendo de a uno" : "En espera" };
    }
    default: {
      const s = salas.find((x) => x.etapa === "Vegetativo") ?? salas[0];
      return { valor: `Semana ${s.semana} de ${s.semanasTotal}`, donde: `${corto(s)} · pasa a flora en ${s.semanasTotal - s.semana} semanas`, fuera: false, actuadorOn: false, equipo: `${corto(s)}: 18/6 hasta el cambio` };
    }
  }
}

export const estadoDe = (activa: boolean, l: Lectura): EstadoRegla => (!activa ? "pausada" : l.fuera ? "dispara" : "armada");
export const vecesHoy = (r: Regla, eventos: EventoSala[]) => (r.patron ? eventos.filter((e) => r.patron!.test(e.mensaje)).length : 0);

const TEXTO_ESTADO: Record<EstadoRegla, string> = { pausada: "Pausada", armada: "Armada", dispara: "Disparando" };

/** Tablero de relés para el instrumento de arriba: una luz por regla. */
export function Reles({ estados }: { estados: EstadoRegla[] }) {
  return (
    <span className={c.reles} aria-hidden="true">
      {estados.map((e, i) => <i key={i} className={c[`rele_${e}`]} />)}
    </span>
  );
}

/** Cable entre dos nodos. Horizontal en pantallas anchas, vertical en el celular.
 *  `chispa` = id del último evento de la regla: cuando cambia, la chispa corre una vez. */
function Cable({ tipo, chispa }: { tipo: "entrada" | "salida"; chispa?: string }) {
  return (
    <span className={`${c.cable} ${tipo === "entrada" ? c.entrada : c.salida}`} aria-hidden="true">
      <svg className={c.cableH} width="100%" height="24">
        <line className={c.base} x1="0" y1="12" x2="100%" y2="12" />
        <line className={c.flujo} x1="0" y1="12" x2="100%" y2="12" />
        {chispa && <line key={chispa} className={c.chispa} x1="0" y1="12" x2="100%" y2="12" />}
        <circle className={c.pin} cx="3" cy="12" r="3" />
        <svg x="100%" y="0" overflow="visible">
          <path className={c.punta} d="M-10 6.5 L-2 12 L-10 17.5" transform="skewX(-15)" />
        </svg>
      </svg>
      <svg className={c.cableV} width="24" height="100%">
        <line className={c.base} x1="12" y1="0" x2="12" y2="100%" />
        <line className={c.flujo} x1="12" y1="0" x2="12" y2="100%" />
        {chispa && <line key={chispa} className={c.chispa} x1="12" y1="0" x2="12" y2="100%" />}
        <circle className={c.pin} cx="12" cy="3" r="3" />
        <svg x="0" y="100%" overflow="visible">
          <path className={c.punta} d="M6.5 -10 L12 -2 L17.5 -10" />
        </svg>
      </svg>
    </span>
  );
}

export function Circuito({ salas, eventos, activas, onToggle }: { salas: Sala[]; eventos: EventoSala[]; activas: Record<string, boolean>; onToggle: (r: Regla) => void }) {
  return (
    <section className={`etq ${c.circuito}`} aria-labelledby="reglas-titulo">
      <div className={c.cabeza}>
        <div>
          <h2 id="reglas-titulo">Reglas activas</h2>
          <p className="muted small">Cada regla es un circuito: el sensor mide, la condición decide y el equipo actúa. Los cables se encienden cuando la regla dispara, con los datos en vivo de las salas.</p>
        </div>
        <div className={c.leyenda} aria-hidden="true">
          <span><i className={c.lEntrada} />Fuera de rango</span>
          <span><i className={c.lSalida} />Equipo actuando</span>
          <span><i className={c.lArmada} />Armada</span>
          <span><i className={c.lPausada} />Pausada</span>
        </div>
      </div>
      <div className={`oscuro ${c.tablero}`}>
        <div className={c.columnas} aria-hidden="true">
          <span>Sensor</span>
          <span />
          <span>Condición</span>
          <span />
          <span>Actuador</span>
          <span className={c.colLlave}>Llave</span>
        </div>
        <ol className={c.reglas}>
          {REGLAS.map((r) => {
            const activa = activas[r.id] ?? true;
            const l = leer(r, salas, eventos);
            const estado = estadoDe(activa, l);
            const chispa = activa && r.patron ? eventos.find((e) => r.patron!.test(e.mensaje))?.id : undefined;
            return (
              <li key={r.id} className={`${c.regla} ${c[estado]}`}>
                <div className={`${c.nodo} ${c.sensor}`}>
                  <span className="rotulo">Sensor · {r.sensor}</span>
                  <b className={c.lectura}>{l.valor}</b>
                  <span className={c.donde}>{l.donde}</span>
                  {l.fuera && <Bandera tipo="amarilla" size={16} className={c.bandera} />}
                </div>
                <Cable tipo="entrada" chispa={chispa} />
                <div className={c.cond}>
                  <span className="rotulo">Si</span>
                  <span className={c.condTxt}>{r.si}</span>
                </div>
                <Cable tipo="salida" chispa={chispa} />
                <div className={`${c.nodo} ${c.act}`}>
                  <span className="rotulo">Entonces · {r.actuador}</span>
                  <span className={c.accion}>{r.entonces}</span>
                  <span className={c.equipo}><i className={l.actuadorOn && activa ? c.lampOn : ""} />{l.equipo}</span>
                </div>
                <div className={c.llave}>
                  <Toggle on={activa} label={`Regla: ${r.si}`} onClick={() => onToggle(r)} />
                  <span className={c.estadoTxt}>{TEXTO_ESTADO[estado]}</span>
                  <span className={c.veces}>{vecesHoy(r, eventos)} veces hoy</span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
