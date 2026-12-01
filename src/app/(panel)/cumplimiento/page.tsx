"use client";

import { useState } from "react";
import s from "./cumplimiento.module.css";
import { Kpi, PageHead, Pill } from "@/components/ui";
import { Bloque, Seccion } from "@/components/gestion/comun";
import { CarpetaBoton, CarpetaDocumento } from "@/components/gestion/cumplimiento/CarpetaInspeccion";
import { Simulacro, useHallazgos } from "@/components/gestion/cumplimiento/Simulacro";
import { Contratos, VencimientosOng } from "@/components/gestion/cumplimiento/Vencimientos";
import { AsambleaOnline, LibrosDigitales } from "@/components/gestion/cumplimiento/LibrosAsambleas";
import { AccesosSensibles, AlertasNormativas, Consentimientos, LimitesLegales } from "@/components/gestion/cumplimiento/SociosDatos";
import { RegistroInalterable } from "@/components/gestion/cumplimiento/RegistroInalterable";
import { ACTAS_INICIALES, DOCS_ONG, LIMITES_INICIALES, type Acta, type DocOng, type Limites } from "@/lib/data/gestion";
import { dias } from "@/lib/format";
import { useStore } from "@/lib/store";

export default function Cumplimiento() {
  const { socios, auditoria } = useStore();
  const [docs, setDocs] = useState<DocOng[]>(DOCS_ONG);
  const [actas, setActas] = useState<Acta[]>(ACTAS_INICIALES);
  const [limites, setLimites] = useState<Limites>(LIMITES_INICIALES);
  const [convocada, setConvocada] = useState<string | null>(null);
  const [carpeta, setCarpeta] = useState<string | null>(null);

  const irLibros = () => document.getElementById("libros")?.scrollIntoView({ behavior: "smooth", block: "start" });
  const hallazgos = useHallazgos({ docs, setDocs, actas, limites, convocada: !!convocada, onIrLibros: irLibros });

  const vigentes = socios.filter((x) => dias(x.vence) >= 0).length;
  const docCompleta = socios.filter((x) => x.documentacionCompleta && x.consentimientoDatos).length;
  const docsProximos = docs.filter((d) => d.vence && dias(d.vence) <= 30).length;
  const criticos = hallazgos.filter((h) => h.nivel === "crit").length;

  return (
    <>
      <div className={carpeta ? s.ocultarImpresion : undefined}>
        <PageHead
          fase="Gestión · Legal y cumplimiento"
          titulo="Listos para cualquier control"
          lead="La carpeta para una inspección se arma sola, el simulacro dice qué falta antes de que alguien lo pregunte y cada acción queda en un registro que no se puede borrar."
        >
          <Pill tone={criticos ? "crit" : "ok"}>{criticos ? `${criticos} hallazgos críticos` : "Sin hallazgos críticos"}</Pill>
        </PageHead>

        <div className="grid g4">
          <Kpi lab="Socios autorizados" val={vigentes} sub={`de ${socios.length} con REPROCANN vigente`} />
          <Kpi lab="Documentación y consentimiento" val={`${Math.round((docCompleta / socios.length) * 100)}%`} sub={`${socios.length - docCompleta} socios con algo pendiente`} tone={docCompleta < socios.length ? "warn" : "ok"} />
          <Kpi lab="Vencimientos de la ONG" val={docsProximos} sub="en los próximos 30 días" tone={docsProximos ? "warn" : undefined} />
          <Kpi lab="Registro inalterable" val={auditoria.length} sub={`${auditoria.filter((a) => a.sensible).length} movimientos sensibles`} />
        </div>

        <div className="grid g2 mt">
          <Bloque titulo="Carpeta de inspección en un clic" idea="Carpeta de inspección en un clic" className={s.hero}>
            <CarpetaBoton docs={docs} onAbrir={setCarpeta} />
          </Bloque>
          <Bloque titulo="Simulacro de auditoría" idea="Simulacro de auditoría">
            <Simulacro hallazgos={hallazgos} />
          </Bloque>
        </div>

        <Seccion titulo="Documentación y plazos" sub="Lo que vence, con aviso antes de que venza." />
        <div className="grid g2" style={{ alignItems: "start" }}>
          <VencimientosOng docs={docs} setDocs={setDocs} />
          <div className="stack" style={{ minWidth: 0 }}>
            <Contratos />
            <AlertasNormativas />
          </div>
        </div>

        <Seccion titulo="Libros y asambleas" sub="Firmados por la comisión desde el celular." />
        <div className="grid g2" style={{ alignItems: "start" }}>
          <LibrosDigitales actas={actas} setActas={setActas} />
          <AsambleaOnline convocada={convocada} setConvocada={setConvocada} onGuardarActa={(a) => setActas((l) => (l.some((x) => x.id === a.id) ? l : [a, ...l]))} />
        </div>

        <Seccion titulo="Socios y datos personales" sub="Reglas que el sistema no deja romper y datos de salud protegidos (Ley 25.326)." />
        <div className="grid g2" style={{ alignItems: "start" }}>
          <LimitesLegales limites={limites} setLimites={setLimites} />
          <Consentimientos />
        </div>
        <div className="mt">
          <AccesosSensibles />
        </div>

        <Seccion titulo="Registro inalterable" sub="Filtrá por usuario o acción. Nada se borra: solo se anula con motivo." />
        <RegistroInalterable />
      </div>

      {carpeta && <CarpetaDocumento hora={carpeta} docs={docs} limites={limites} onCerrar={() => setCarpeta(null)} />}
    </>
  );
}
