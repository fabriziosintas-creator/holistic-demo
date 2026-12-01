"use client";

// Legal y cumplimiento = la carpeta de inspección del club. Arriba la carátula
// (cuatro datos en odómetro), la carpeta que se arma sola y el simulacro con
// las luces de largada; después, separadores de carpeta para cada parte:
// documentos sellados, libros firmados, datos de socios y el registro inalterable.

import { useState, type ReactNode } from "react";
import s from "./cumplimiento.module.css";
import { Bandera } from "@/components/carrera";
import { Odometro } from "@/components/marca2/Instrumentos";
import { PageHead, Pill } from "@/components/ui";
import { Bloque } from "@/components/gestion/comun";
import { CarpetaBoton, CarpetaDocumento } from "@/components/gestion/cumplimiento/CarpetaInspeccion";
import { Simulacro, useHallazgos } from "@/components/gestion/cumplimiento/Simulacro";
import { Contratos, VencimientosOng } from "@/components/gestion/cumplimiento/Vencimientos";
import { AsambleaOnline, LibrosDigitales } from "@/components/gestion/cumplimiento/LibrosAsambleas";
import { AccesosSensibles, AlertasNormativas, Consentimientos, LimitesLegales } from "@/components/gestion/cumplimiento/SociosDatos";
import { RegistroInalterable } from "@/components/gestion/cumplimiento/RegistroInalterable";
import { ACTAS_INICIALES, DOCS_ONG, LIMITES_INICIALES, type Acta, type DocOng, type Limites } from "@/lib/data/gestion";
import { dias } from "@/lib/format";
import { useStore } from "@/lib/store";

/** Un dato de la carátula: rótulo mono, número de odómetro y el detalle. */
function Dato({ rotulo, valor, detalle, alerta, i }: { rotulo: string; valor: ReactNode; detalle: ReactNode; alerta?: boolean; i: number }) {
  return (
    <div className={s.dato} style={{ animationDelay: `${120 + i * 70}ms` }}>
      <span className={`rotulo ${s.datoRot}`}>
        {rotulo}
        {alerta && <Bandera tipo="amarilla" size={15} className={s.datoBandera} />}
      </span>
      <span className={`numero ${s.datoVal} ${alerta ? s.datoAlerta : ""}`}>{valor}</span>
      <span className={s.datoDet}>{detalle}</span>
    </div>
  );
}

/** Separador de carpeta: una solapa inclinada con el número de la parte. */
function Separador({ n, titulo, sub }: { n: string; titulo: string; sub?: string }) {
  return (
    <div className={s.separador}>
      <span className={s.solapa}><span className={s.solapaN}>{n}</span>{titulo}</span>
      {sub && <p className={s.separadorSub}>{sub}</p>}
    </div>
  );
}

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
          <span className={s.estadoCabecera}>
            <Bandera tipo={criticos ? "roja" : "verde"} size={20} />
            <Pill tone={criticos ? "crit" : "ok"}>{criticos ? `${criticos} hallazgos críticos` : "Sin hallazgos críticos"}</Pill>
          </span>
        </PageHead>

        {/* Carátula de la carpeta */}
        <section className={`etq ${s.caratula}`} aria-label="Estado del club ante un control">
          <Dato i={0} rotulo="Socios autorizados" valor={<Odometro valor={vigentes} />} detalle={`de ${socios.length} con REPROCANN vigente`} />
          <Dato i={1} rotulo="Documentación y consentimiento" valor={<Odometro valor={Math.round((docCompleta / socios.length) * 100)} suf="%" />} detalle={`${socios.length - docCompleta} socios con algo pendiente`} alerta={docCompleta < socios.length} />
          <Dato i={2} rotulo="Vencimientos de la ONG" valor={<Odometro valor={docsProximos} />} detalle="en los próximos 30 días" alerta={docsProximos > 0} />
          <Dato i={3} rotulo="Registro inalterable" valor={<Odometro valor={auditoria.length} />} detalle={`${auditoria.filter((a) => a.sensible).length} movimientos sensibles`} />
        </section>

        <div className={s.principal}>
          <Bloque titulo="Carpeta de inspección en un clic" idea="Carpeta de inspección en un clic" className={`etq ${s.hero}`}>
            <CarpetaBoton docs={docs} onAbrir={setCarpeta} />
          </Bloque>
          <Bloque titulo="Simulacro de auditoría" idea="Simulacro de auditoría" className="etq">
            <Simulacro hallazgos={hallazgos} />
          </Bloque>
        </div>

        <Separador n="01" titulo="Documentación y plazos" sub="Lo que vence, con aviso antes de que venza." />
        <div className="grid g2" style={{ alignItems: "start" }}>
          <VencimientosOng docs={docs} setDocs={setDocs} />
          <div className="stack" style={{ minWidth: 0 }}>
            <Contratos />
            <AlertasNormativas />
          </div>
        </div>

        <Separador n="02" titulo="Libros y asambleas" sub="Firmados por la comisión desde el celular." />
        <div className="grid g2" style={{ alignItems: "start" }}>
          <LibrosDigitales actas={actas} setActas={setActas} />
          <AsambleaOnline convocada={convocada} setConvocada={setConvocada} onGuardarActa={(a) => setActas((l) => (l.some((x) => x.id === a.id) ? l : [a, ...l]))} />
        </div>

        <Separador n="03" titulo="Socios y datos personales" sub="Reglas que el sistema no deja romper y datos de salud protegidos (Ley 25.326)." />
        <div className="grid g2" style={{ alignItems: "start" }}>
          <LimitesLegales limites={limites} setLimites={setLimites} />
          <Consentimientos />
        </div>
        <div className="mt">
          <AccesosSensibles />
        </div>

        <Separador n="04" titulo="Registro inalterable" sub="Filtrá por usuario o acción. Nada se borra: solo se anula con motivo." />
        <RegistroInalterable />
      </div>

      {carpeta && <CarpetaDocumento hora={carpeta} docs={docs} limites={limites} onCerrar={() => setCarpeta(null)} />}
    </>
  );
}
