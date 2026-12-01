"use client";

// Seguridad, la página más sobria del panel. Arriba cuatro números; después el
// plano de la sede con una luz por puerta, el lector de credenciales y el
// registro; cámaras, bóveda, pánico, datos y visitas.

import { useState, type ReactNode } from "react";
import { Odometro } from "@/components/marca2/Instrumentos";
import { PageHead, Pill } from "@/components/ui";
import { Bloque } from "@/components/gestion/comun";
import { AccesosSalas, Camaras, Luz, cruzarEventos } from "@/components/gestion/seguridad/Accesos";
import { Boveda, BotonPanico, type Conteo } from "@/components/gestion/seguridad/Fisica";
import { AuditoriaSensible, Backups, DatosCifrados, DobleFactor } from "@/components/gestion/seguridad/Datos";
import { DeteccionFraude, ModoInvitado } from "@/components/gestion/seguridad/Visitas";
import { ACCESOS_INICIALES, CAMARAS, type Acceso } from "@/lib/data/gestion";
import { HOY } from "@/lib/format";
import s from "./seguridad.module.css";

const CONTEOS_INICIALES: Conteo[] = [
  { momento: "Apertura", hora: "hoy 11:02", quien: "Iván T.", diferencias: [] },
  { momento: "Cierre", hora: "27/11 19:14", quien: "Iván T.", diferencias: [] },
];

function Instrumento({ rotulo, valor, indicador, detalle }: { rotulo: string; valor: ReactNode; indicador?: ReactNode; detalle: ReactNode }) {
  return (
    <div className={s.instr}>
      <span className="rotulo">{rotulo}</span>
      <span className={s.instrCuerpo}>
        <span className={`numero ${s.instrVal}`}>{valor}</span>
        {indicador}
      </span>
      <span className={s.instrDet}>{detalle}</span>
    </div>
  );
}

function Tramo({ titulo, sub }: { titulo: string; sub?: string }) {
  return (
    <div className={s.tramo}>
      <div className="phase">{titulo}</div>
      {sub && <p>{sub}</p>}
    </div>
  );
}

export default function Seguridad() {
  const [accesos, setAccesos] = useState<Acceso[]>(ACCESOS_INICIALES);
  const [conteos, setConteos] = useState<Conteo[]>(CONTEOS_INICIALES);

  const hoy = accesos.filter((a) => a.fecha === HOY);
  const denegados = hoy.filter((a) => !a.ok).length;
  const eventos = cruzarEventos(accesos);
  const sinJustificar = eventos.filter((e) => e.nivel === "crit" || e.nivel === "warn").length;
  const difBoveda = conteos[0].diferencias.length > 0;

  return (
    <div className={s.pagina}>
      <PageHead
        fase="Gestión · Seguridad"
        titulo="Cada puerta sabe quién entró"
        lead="Credenciales por sala, cámaras que se cruzan con los accesos, bóveda con conteo obligatorio y datos de salud cifrados. Lo raro se detecta solo."
      >
        <Pill tone={sinJustificar ? "warn" : "ok"}>{sinJustificar ? `${sinJustificar} eventos para revisar` : "Sin eventos pendientes"}</Pill>
      </PageHead>

      <section className={`etq ${s.tablero}`} aria-label="Indicadores de seguridad">
        <Instrumento rotulo="Accesos hoy" valor={<Odometro valor={hoy.length} />}
          detalle={denegados ? <span className="crit-text">{denegados} {denegados === 1 ? "denegado" : "denegados"}</span> : "ninguno denegado"} />
        <Instrumento rotulo="Cámaras en línea"
          valor={<><Odometro valor={CAMARAS.length} /><span className={s.instrDe}>/ {CAMARAS.length}</span></>}
          indicador={<span className={s.lucesFila}>{CAMARAS.map((c, i) => <Luz key={c.id} estado="abierta" etiqueta={`Cámara ${i + 1}, ${c.nombre}: en línea`} />)}</span>}
          detalle={<>{eventos.filter((e) => e.fuera).length} movimientos fuera de horario</>} />
        <Instrumento rotulo="Bóveda"
          valor={<span className={difBoveda ? s.instrCrit : ""}>{difBoveda ? "Diferencia" : "OK"}</span>}
          detalle={`último conteo: ${conteos[0].momento.toLowerCase()} ${conteos[0].hora}`} />
        <Instrumento rotulo="Último backup" valor="03:00" detalle="cifrado, en dos lugares" />
      </section>

      <Bloque titulo="Accesos con credencial a cada sala" idea="Accesos con credencial a cada sala" className="etq">
        <AccesosSalas accesos={accesos} setAccesos={setAccesos} />
      </Bloque>

      <Tramo titulo="Vigilancia y stock" sub="Lo que pasa en la sede, cruzado con quién tenía permiso." />
      <Camaras accesos={accesos} />
      <div className={s.dos}>
        <Boveda conteos={conteos} setConteos={setConteos} />
        <BotonPanico />
      </div>

      <Tramo titulo="Datos y sistema" sub="Información de salud protegida como pide la Ley 25.326." />
      <div className={s.dos}>
        <DatosCifrados />
        <DobleFactor />
        <Backups />
        <AuditoriaSensible />
      </div>

      <Tramo titulo="Visitas y fraude" />
      <div className={s.dos}>
        <ModoInvitado />
        <DeteccionFraude accesos={accesos} />
      </div>
    </div>
  );
}
