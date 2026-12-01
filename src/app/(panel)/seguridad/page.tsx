"use client";

import { useState } from "react";
import { Kpi, PageHead, Pill } from "@/components/ui";
import { Bloque, Seccion } from "@/components/gestion/comun";
import { AccesosSalas, Camaras, cruzarEventos } from "@/components/gestion/seguridad/Accesos";
import { Boveda, BotonPanico, type Conteo } from "@/components/gestion/seguridad/Fisica";
import { AuditoriaSensible, Backups, DatosCifrados, DobleFactor } from "@/components/gestion/seguridad/Datos";
import { DeteccionFraude, ModoInvitado } from "@/components/gestion/seguridad/Visitas";
import { ACCESOS_INICIALES, type Acceso } from "@/lib/data/gestion";
import { HOY } from "@/lib/format";

const CONTEOS_INICIALES: Conteo[] = [
  { momento: "Apertura", hora: "hoy 11:02", quien: "Iván T.", diferencias: [] },
  { momento: "Cierre", hora: "27/11 19:14", quien: "Iván T.", diferencias: [] },
];

export default function Seguridad() {
  const [accesos, setAccesos] = useState<Acceso[]>(ACCESOS_INICIALES);
  const [conteos, setConteos] = useState<Conteo[]>(CONTEOS_INICIALES);

  const hoy = accesos.filter((a) => a.fecha === HOY);
  const eventos = cruzarEventos(accesos);
  const sinJustificar = eventos.filter((e) => e.nivel === "crit" || e.nivel === "warn").length;

  return (
    <>
      <PageHead
        fase="Gestión · Seguridad"
        titulo="Cada puerta sabe quién entró"
        lead="Credenciales por sala, cámaras que se cruzan con los accesos, bóveda con conteo obligatorio y datos de salud cifrados. Lo raro se detecta solo."
      >
        <Pill tone={sinJustificar ? "warn" : "ok"}>{sinJustificar ? `${sinJustificar} eventos para revisar` : "Sin eventos pendientes"}</Pill>
      </PageHead>

      <div className="grid g4">
        <Kpi lab="Accesos hoy" val={hoy.length} sub={`${hoy.filter((a) => !a.ok).length} denegados`} />
        <Kpi lab="Cámaras en línea" val="4/4" sub={`${eventos.filter((e) => e.fuera).length} movimientos fuera de horario`} tone={sinJustificar ? "warn" : "ok"} />
        <Kpi lab="Bóveda" val={conteos[0].diferencias.length ? "Diferencia" : "OK"} sub={`último conteo: ${conteos[0].momento.toLowerCase()} ${conteos[0].hora}`} tone={conteos[0].diferencias.length ? "crit" : "ok"} />
        <Kpi lab="Último backup" val="03:00" sub="cifrado, en dos lugares" tone="ok" />
      </div>

      <Bloque titulo="Accesos con credencial a cada sala" idea="Accesos con credencial a cada sala" hl style={{ marginTop: 14 }}>
        <AccesosSalas accesos={accesos} setAccesos={setAccesos} />
      </Bloque>

      <Seccion titulo="Vigilancia y stock" sub="Lo que pasa en la sede, cruzado con quién tenía permiso." />
      <Camaras accesos={accesos} />
      <div className="grid g2 mt" style={{ alignItems: "start" }}>
        <Boveda conteos={conteos} setConteos={setConteos} />
        <BotonPanico />
      </div>

      <Seccion titulo="Datos y sistema" sub="Información de salud protegida como pide la Ley 25.326." />
      <div className="grid g2" style={{ alignItems: "start" }}>
        <DatosCifrados />
        <DobleFactor />
        <Backups />
        <AuditoriaSensible />
      </div>

      <Seccion titulo="Visitas y fraude" />
      <div className="grid g2" style={{ alignItems: "start" }}>
        <ModoInvitado />
        <DeteccionFraude accesos={accesos} />
      </div>
    </>
  );
}
