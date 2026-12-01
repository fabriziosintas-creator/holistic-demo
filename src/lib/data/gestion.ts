// Datos de ejemplo de los módulos de Gestión: cumplimiento, equipo, seguridad
// y academia. Nada de esto es información real del club ni normativa real:
// los textos legales son resúmenes de ejemplo para mostrar cómo funcionaría.

import type { GeneticaId, Rol } from "@/lib/data";

/* =========================================================================
   Legal y cumplimiento
   ========================================================================= */

export interface DocOng {
  id: string;
  nombre: string;
  detalle: string;
  tipo: "Institucional" | "Contable" | "Habilitación" | "Seguro";
  emitido: string;
  /** null = sin vencimiento */
  vence: string | null;
  responsable: string;
}

export const DOCS_ONG: DocOng[] = [
  { id: "personeria", nombre: "Personería jurídica", detalle: "Asociación civil sin fines de lucro. Resolución de ejemplo N.º 0000/2023", tipo: "Institucional", emitido: "2023-05-10", vence: null, responsable: "Gonzalo P." },
  { id: "estatuto", nombre: "Estatuto social", detalle: "Reforma aprobada en la asamblea de abril de 2025", tipo: "Institucional", emitido: "2025-04-12", vence: null, responsable: "Gonzalo P." },
  { id: "comision", nombre: "Mandato de la comisión directiva", detalle: "Presidente, tesorera y vocal, elegidos por dos años", tipo: "Institucional", emitido: "2025-04-12", vence: "2027-04-12", responsable: "Gonzalo P." },
  { id: "reprocann", nombre: "Vinculación del club con REPROCANN", detalle: "Cultivo solidario para los socios autorizados (Ley 27.350)", tipo: "Habilitación", emitido: "2026-02-14", vence: "2027-02-14", responsable: "Gonzalo P." },
  { id: "balance", nombre: "Memoria y balance 2025-2026", detalle: "Se presenta dentro de los 120 días del cierre del ejercicio", tipo: "Contable", emitido: "2026-08-31", vence: "2026-12-29", responsable: "Carla D." },
  { id: "asamblea", nombre: "Asamblea ordinaria anual", detalle: "Aprobación de memoria, balance y cuota social 2027", tipo: "Institucional", emitido: "2025-12-14", vence: "2026-12-20", responsable: "Gonzalo P." },
  { id: "habilitacion", nombre: "Habilitación municipal de la sede", detalle: "Uso: asociación civil con cultivo bajo techo", tipo: "Habilitación", emitido: "2024-03-01", vence: "2027-03-01", responsable: "Gonzalo P." },
  { id: "seguro-rc", nombre: "Seguro de responsabilidad civil", detalle: "Cubre a socios, visitas y equipo dentro de la sede", tipo: "Seguro", emitido: "2025-12-05", vence: "2026-12-05", responsable: "Carla D." },
  { id: "matafuegos", nombre: "Matafuegos y plan de evacuación", detalle: "Recarga anual y simulacro con el equipo", tipo: "Habilitación", emitido: "2025-12-12", vence: "2026-12-12", responsable: "Gastón R." },
  { id: "seguro-inc", nombre: "Seguro contra incendio y robo", detalle: "Incluye equipos de las salas y stock de la bóveda", tipo: "Seguro", emitido: "2026-05-10", vence: "2027-05-10", responsable: "Carla D." },
  { id: "electrica", nombre: "Certificado de instalación eléctrica", detalle: "Firmado por electricista matriculado", tipo: "Habilitación", emitido: "2025-08-20", vence: "2027-08-20", responsable: "Gastón R." },
];

export interface Contrato {
  id: string;
  nombre: string;
  contraparte: string;
  tipo: "Alquiler" | "Proveedor" | "Equipo" | "Servicio";
  inicio: string;
  vence: string;
  /** Monto mensual de ejemplo (0 = por pedido). */
  monto: number;
  avisoDias: number;
}

export const CONTRATOS: Contrato[] = [
  { id: "alquiler", nombre: "Alquiler de la sede", contraparte: "Propietario (ejemplo)", tipo: "Alquiler", inicio: "2024-07-01", vence: "2027-06-30", monto: 660000, avisoDias: 90 },
  { id: "holistic", nombre: "Provisión de fertilizantes y sustratos", contraparte: "Holistic", tipo: "Proveedor", inicio: "2026-01-01", vence: "2026-12-31", monto: 410000, avisoDias: 30 },
  { id: "clima", nombre: "Mantenimiento de equipos de clima", contraparte: "Servicio técnico (ejemplo)", tipo: "Servicio", inicio: "2025-12-15", vence: "2026-12-15", monto: 140000, avisoDias: 30 },
  { id: "agronomo", nombre: "Honorarios del ingeniero agrónomo", contraparte: "Bruno A.", tipo: "Equipo", inicio: "2026-01-01", vence: "2026-12-31", monto: 0, avisoDias: 30 },
  { id: "monitoreo", nombre: "Monitoreo de alarma y cámaras", contraparte: "Empresa de seguridad (ejemplo)", tipo: "Servicio", inicio: "2025-01-15", vence: "2027-01-15", monto: 85000, avisoDias: 45 },
  { id: "laboratorio", nombre: "Análisis de laboratorio", contraparte: "Laboratorio de ejemplo", tipo: "Proveedor", inicio: "2026-04-01", vence: "2027-03-31", monto: 0, avisoDias: 30 },
];

export const COMISION = ["Gonzalo P.", "Carla D.", "Gastón R."] as const;

export interface Acta {
  id: string;
  libro: "actas" | "asambleas";
  numero: number;
  fecha: string;
  titulo: string;
  resumen: string;
  firmas: Record<string, string | null>;
}

export const ACTAS_INICIALES: Acta[] = [
  {
    id: "acta-58", libro: "actas", numero: 58, fecha: "2026-11-26", titulo: "Reunión de comisión de noviembre",
    resumen: "Se informa la cuarentena del lote L-2611-AH2 hasta tener el análisis microbiológico. Se aprueban las altas del mes y la compra de un segundo deshumidificador para la Sala 1.",
    firmas: { "Gonzalo P.": "26/11 19:40", "Carla D.": null, "Gastón R.": null },
  },
  {
    id: "acta-57", libro: "actas", numero: 57, fecha: "2026-11-12", titulo: "Reunión de comisión extraordinaria",
    resumen: "Se aprueba el plan de siembra de diciembre según la demanda de los socios y la renovación del contrato con el laboratorio.",
    firmas: { "Gonzalo P.": "12/11 20:05", "Carla D.": "12/11 20:07", "Gastón R.": "13/11 08:30" },
  },
  {
    id: "acta-56", libro: "actas", numero: 56, fecha: "2026-10-29", titulo: "Reunión de comisión de octubre",
    resumen: "Balance trimestral, costo por gramo y propuesta de nuevas genéticas para votar.",
    firmas: { "Gonzalo P.": "29/10 19:15", "Carla D.": "29/10 19:16", "Gastón R.": "29/10 19:20" },
  },
  {
    id: "asam-6", libro: "asambleas", numero: 6, fecha: "2025-12-14", titulo: "Asamblea ordinaria 2025",
    resumen: "Aprobación de memoria y balance 2024-2025 y de la cuota social 2026. Presentes: 58 socios.",
    firmas: { "Gonzalo P.": "14/12 21:00", "Carla D.": "14/12 21:01", "Gastón R.": "14/12 21:03" },
  },
];

export interface Normativa {
  id: string;
  fecha: string;
  titulo: string;
  enSimple: string;
  queHacer: string;
  impacto: "Alto" | "Medio" | "Bajo";
}

export const NORMATIVA: Normativa[] = [
  { id: "n1", fecha: "2026-11-25", titulo: "Renovaciones de REPROCANN de fin de año", enSimple: "En diciembre y enero los trámites suelen demorar más. Conviene empezar la renovación 30 días antes.", queHacer: "El sistema ya mandó el paso a paso a los socios que vencen en los próximos 30 días.", impacto: "Medio" },
  { id: "n2", fecha: "2026-11-18", titulo: "Datos de salud: siguen siendo datos sensibles", enSimple: "La Ley 25.326 pide consentimiento expreso y acceso restringido para la información de salud.", queHacer: "Revisar los consentimientos que faltan firmar en esta misma pantalla.", impacto: "Alto" },
  { id: "n3", fecha: "2026-11-04", titulo: "Rotulado y trazabilidad de lo dispensado", enSimple: "Cada frasco tiene que poder rastrearse hasta su lote y su análisis.", queHacer: "Nada: el precinto numerado y el pasaporte de lote ya lo cubren.", impacto: "Bajo" },
];

export interface Limites {
  cupoMaxMensual: number;
  maxPorRetiro: number;
  plantasPorSala: number;
  stockMaxSede: number;
}

export const LIMITES_INICIALES: Limites = { cupoMaxMensual: 40, maxPorRetiro: 20, plantasPorSala: 40, stockMaxSede: 3000 };

export const DOCUMENTOS_ALTA = ["Reglamento interno", "Consentimiento informado", "Política de datos personales"] as const;

/* =========================================================================
   Equipo
   ========================================================================= */

export interface Tarea {
  id: string;
  persona: string;
  sala: string;
  hora: string;
  titulo: string;
  detalle: string;
  manual?: string;
  hecha?: string;
}

export const TAREAS_INICIALES: Tarea[] = [
  { id: "t1", persona: "gaston", sala: "Sala 1", hora: "09:00", titulo: "Riego con Race 3B y Race 4", detalle: "Semana 6 de floración. 2 L por maceta con la dosis del plan.", manual: "riego", hecha: "09:12" },
  { id: "t2", persona: "gaston", sala: "Sala 1", hora: "17:00", titulo: "Medir EC en las plantas con puntas quemadas", detalle: "El mapa de la sala marca plantas en amarillo. Medir el drenaje y anotar.", manual: "ec" },
  { id: "t3", persona: "gaston", sala: "Sala 1", hora: "17:30", titulo: "Controlar la humedad después de la alerta", detalle: "A las 16:20 la sala llegó a 61%. Confirmar que el deshumidificador bajó la humedad.", manual: "clima" },
  { id: "t4", persona: "gaston", sala: "Sala 4", hora: "18:00", titulo: "Pesar muestras de secado del lote L-2611-GG2", detalle: "Tres ramas testigo. Si pierden menos de 1% por día, pasa a curado.", manual: "secado" },
  { id: "t5", persona: "mariela", sala: "Sala 2", hora: "08:00", titulo: "Riego con Pro Vegetativo", detalle: "Semana 3 de vegetativo. 2 L por maceta.", manual: "riego", hecha: "08:05" },
  { id: "t6", persona: "mariela", sala: "Sala 2", hora: "15:00", titulo: "Poda apical en Amnesia Haze", detalle: "Las 16 plantas de la izquierda del plano.", manual: "poda" },
  { id: "t7", persona: "mariela", sala: "Sala 3", hora: "10:30", titulo: "Sacar 12 esquejes de Blue Dream", detalle: "Con gel Cloner y bandeja con domo.", manual: "esquejes", hecha: "10:48" },
  { id: "t8", persona: "mariela", sala: "Sala 3", hora: "16:30", titulo: "Limpiar el filtro del humidificador", detalle: "Una vez por semana. Anotar si tiene sarro.", manual: "clima" },
  { id: "t9", persona: "ivan", sala: "Bóveda", hora: "10:55", titulo: "Conteo de apertura de la bóveda", detalle: "Contar frasco por frasco y comparar con el sistema.", manual: "boveda", hecha: "11:02" },
  { id: "t10", persona: "ivan", sala: "Dispensa", hora: "11:00", titulo: "Abrir la dispensa y revisar turnos", detalle: "Turnos del día y socios con REPROCANN por vencer.", manual: "retiro", hecha: "11:04" },
  { id: "t11", persona: "ivan", sala: "Dispensa", hora: "18:30", titulo: "Reponer la vitrina con frascos de L-2610-AH", detalle: "Frascos de 5 g con precinto numerado.", manual: "envasado" },
  { id: "t12", persona: "ivan", sala: "Bóveda", hora: "19:00", titulo: "Conteo de cierre de la bóveda", detalle: "Cierra con el conteo y la firma de quien lo hace.", manual: "boveda" },
  { id: "t13", persona: "carla", sala: "Oficina", hora: "10:00", titulo: "Conciliar los cobros de MercadoPago", detalle: "Cruzar los pagos del día con las cuotas.", hecha: "10:20" },
  { id: "t14", persona: "carla", sala: "Oficina", hora: "17:00", titulo: "Revisar las cuotas pendientes", detalle: "El sistema ya mandó el link de pago. Llamar a quien debe 2 meses." },
  { id: "t15", persona: "carla", sala: "Oficina", hora: "18:00", titulo: "Firmar el acta 58 de la comisión", detalle: "Está en Legal y cumplimiento, libros digitales." },
  { id: "t16", persona: "gonzalo", sala: "Sala 1", hora: "18:00", titulo: "Recorrida por la Sala 1 con el ingeniero", detalle: "Ver la humedad y las plantas marcadas." },
  { id: "t17", persona: "gonzalo", sala: "Oficina", hora: "12:00", titulo: "Aprobar altas de socios", detalle: "Las fichas llegan completas desde el celular.", hecha: "12:10" },
  { id: "t18", persona: "gonzalo", sala: "Oficina", hora: "17:30", titulo: "Correr el simulacro de auditoría", detalle: "Revisar qué falta antes de cualquier control." },
  { id: "t19", persona: "bruno", sala: "Sala 1", hora: "11:00", titulo: "Mandar muestra de L-2611-AH2 al laboratorio", detalle: "Análisis microbiológico por posible botrytis.", hecha: "11:15" },
  { id: "t20", persona: "bruno", sala: "Sala 1", hora: "17:00", titulo: "Diagnóstico de las puntas quemadas", detalle: "Revisar EC y proponer ajuste de dosis Race.", manual: "ec" },
  { id: "t21", persona: "bruno", sala: "Oficina", hora: "18:30", titulo: "Seguimiento de mentoría de cultivo en casa", detalle: "Responder las fotos que mandaron los socios esta semana." },
];

export interface Comentario {
  quien: string;
  hora: string;
  texto: string;
  foto?: boolean;
}

export const COMENTARIOS_INICIALES: Record<string, Comentario[]> = {
  t2: [
    { quien: "Bruno A.", hora: "16:05", texto: "Si el drenaje da más de 2,2 bajamos la dosis de Race 3B a 1,5 ml/L." },
    { quien: "Gastón R.", hora: "16:12", texto: "Dale, lo mido a las 17 y subo la foto acá." },
  ],
  t3: [{ quien: "Sistema", hora: "16:20", texto: "Humedad 61% en Sala 1. Deshumidificador encendido automáticamente." }],
  t15: [{ quien: "Gonzalo P.", hora: "19:41", texto: "Ya firmé. Faltan Carla y Gastón." }],
};

export interface Manual {
  id: string;
  titulo: string;
  minutos: number;
  pasos: string[];
}

export const MANUALES: Manual[] = [
  { id: "riego", titulo: "Riego con receta Holistic", minutos: 2, pasos: ["Llená el tanque con agua de ósmosis o reposada 24 h.", "Mezclá los productos de la semana en el orden del plan, de a uno.", "Medí pH (5,8 a 6,2) y EC antes de regar.", "Regá 2 L por maceta y anotá el volumen en la tarea."] },
  { id: "ec", titulo: "Medir pH y EC del drenaje", minutos: 3, pasos: ["Calibrá el medidor con la solución de referencia.", "Regá una maceta testigo y juntá el drenaje.", "Medí y compará con la EC de entrada.", "Si sube más de 0,5, avisá en la tarea para ajustar la dosis."] },
  { id: "clima", titulo: "Control de clima de la sala", minutos: 2, pasos: ["Mirá temperatura, humedad y VPD en el panel.", "Revisá que los equipos estén en automático.", "Limpiá filtros y bandejas una vez por semana."] },
  { id: "secado", titulo: "Secado y curado", minutos: 4, pasos: ["Sala a 18 °C y 60% de humedad, sin luz.", "Pesá las ramas testigo todos los días a la misma hora.", "Cuando el tallo chico quiebra, pasá a frascos de curado.", "Abrí los frascos 10 minutos por día la primera semana."] },
  { id: "poda", titulo: "Poda apical y defoliación", minutos: 3, pasos: ["Desinfectá la tijera con alcohol.", "Cortá la punta principal sobre el cuarto nudo.", "Sacá hojas grandes que tapen sitios de flor.", "Sacá foto antes y después para la tarea."] },
  { id: "esquejes", titulo: "Esquejes con Cloner", minutos: 3, pasos: ["Elegí puntas sanas de 10 a 15 cm de la madre.", "Corte en diagonal y directo al gel Cloner.", "Bandeja con domo a 24 °C y 80% de humedad.", "Etiquetá con la genética y la fecha."] },
  { id: "boveda", titulo: "Conteo de bóveda", minutos: 2, pasos: ["Abrí con tu credencial: queda registrado.", "Contá frasco por frasco y cargá los gramos por lote.", "Si hay diferencia, el sistema avisa a la directiva.", "Cerrá con el conteo de cierre y tu firma."] },
  { id: "envasado", titulo: "Envasado con precinto numerado", minutos: 3, pasos: ["Pesá cada frasco en la balanza conectada.", "Colocá el precinto y escaneá su número.", "El sistema vincula precinto, lote y QR del pasaporte."] },
  { id: "retiro", titulo: "Retiro express con QR", minutos: 1, pasos: ["Escaneá el carnet QR del socio.", "El sistema valida REPROCANN, cuota, cupo y stock.", "Elegí genética y gramos y confirmá."] },
];

export interface Fichaje {
  persona: string;
  entrada: string;
  salida?: string;
}

export const FICHAJES_INICIALES: Fichaje[] = [
  { persona: "mariela", entrada: "07:55" },
  { persona: "gaston", entrada: "08:21" },
  { persona: "carla", entrada: "09:47" },
  { persona: "bruno", entrada: "10:41" },
  { persona: "ivan", entrada: "10:52" },
  { persona: "gonzalo", entrada: "11:41" },
];

/** Horas trabajadas en la semana (lunes a viernes) por persona. */
export const HORAS_SEMANA: Record<string, number[]> = {
  gonzalo: [4, 5, 3.5, 6, 4],
  gaston: [8, 8.5, 8, 9, 8],
  mariela: [8, 8, 7.5, 8, 8.5],
  ivan: [8, 8, 8, 8, 8.5],
  carla: [5, 4.5, 6, 5, 5.5],
  bruno: [4, 0, 4, 0, 5],
};

export const DIAS_SEMANA = [
  { fecha: "2026-11-23", dia: "Lun" },
  { fecha: "2026-11-24", dia: "Mar" },
  { fecha: "2026-11-25", dia: "Mié" },
  { fecha: "2026-11-26", dia: "Jue" },
  { fecha: "2026-11-27", dia: "Vie" },
  { fecha: "2026-11-28", dia: "Sáb" },
  { fecha: "2026-11-29", dia: "Dom" },
];

/** Turnos de la semana: mañana, tarde y guardia de alarmas (ids de EQUIPO). */
export const TURNOS_INICIALES: { manana: string[]; tarde: string[]; guardia: string }[] = [
  { manana: ["mariela", "gaston"], tarde: ["ivan", "carla"], guardia: "gaston" },
  { manana: ["mariela", "gaston"], tarde: ["ivan", "bruno"], guardia: "mariela" },
  { manana: ["mariela", "gaston"], tarde: ["ivan", "carla"], guardia: "bruno" },
  { manana: ["mariela", "gaston"], tarde: ["ivan", "gonzalo"], guardia: "gaston" },
  { manana: ["mariela", "gaston"], tarde: ["ivan", "carla"], guardia: "mariela" },
  { manana: ["mariela", "gaston"], tarde: ["ivan", "gonzalo", "bruno"], guardia: "gaston" },
  { manana: ["mariela"], tarde: [], guardia: "mariela" },
];

export const ONBOARDING = [
  { paso: "Conocé el panel y el selector \"Ver como\"", min: 10 },
  { paso: "Leé el reglamento y firmá la confidencialidad", min: 15 },
  { paso: "Fichá tu entrada con el QR de la sede", min: 2 },
  { paso: "Mirá el manual de riego y el de bóveda", min: 20 },
  { paso: "Hacé un retiro de prueba en modo práctica", min: 15 },
  { paso: "Marcá tu primera tarea con foto", min: 5 },
  { paso: "Recorrida por las salas con tu responsable", min: 60 },
];

export interface Delegacion {
  id: string;
  de: string;
  a: string;
  desde: string;
  hasta: string;
  motivo: string;
  permisos: string;
}

export const DELEGACIONES_INICIALES: Delegacion[] = [
  { id: "d1", de: "gaston", a: "bruno", desde: "2026-12-21", hasta: "2027-01-04", motivo: "Vacaciones", permisos: "Salas, riego y guardia de alarmas" },
];

/* =========================================================================
   Seguridad
   ========================================================================= */

export interface Puerta {
  id: string;
  nombre: string;
  /** Roles con acceso (presidencia entra a todas). */
  roles: Rol[];
}

export const PUERTAS: Puerta[] = [
  { id: "ingreso", nombre: "Ingreso de la sede", roles: ["presidencia", "cultivo", "dispensa", "tesoreria"] },
  { id: "s1", nombre: "Sala 1 · Flora", roles: ["presidencia", "cultivo"] },
  { id: "s2", nombre: "Sala 2 · Vege", roles: ["presidencia", "cultivo"] },
  { id: "s3", nombre: "Sala 3 · Madres", roles: ["presidencia", "cultivo"] },
  { id: "s4", nombre: "Sala 4 · Secado", roles: ["presidencia", "cultivo"] },
  { id: "boveda", nombre: "Bóveda de stock", roles: ["presidencia", "dispensa"] },
  { id: "dispensa", nombre: "Dispensa", roles: ["presidencia", "dispensa"] },
  { id: "oficina", nombre: "Oficina y archivo", roles: ["presidencia", "tesoreria"] },
];

export interface Acceso {
  id: string;
  fecha: string;
  hora: string;
  persona: string;
  puerta: string;
  metodo: "Celular" | "Tarjeta" | "Invitado";
  ok: boolean;
  nota?: string;
}

export const ACCESOS_INICIALES: Acceso[] = [
  { id: "ac20", fecha: "2026-11-28", hora: "16:18", persona: "gaston", puerta: "s1", metodo: "Celular", ok: true },
  { id: "ac19", fecha: "2026-11-28", hora: "15:02", persona: "gaston", puerta: "s4", metodo: "Celular", ok: true },
  { id: "ac18", fecha: "2026-11-28", hora: "13:20", persona: "carla", puerta: "boveda", metodo: "Tarjeta", ok: false, nota: "Tesorería no tiene acceso a la bóveda" },
  { id: "ac17", fecha: "2026-11-28", hora: "11:41", persona: "gonzalo", puerta: "ingreso", metodo: "Celular", ok: true },
  { id: "ac16", fecha: "2026-11-28", hora: "11:05", persona: "bruno", puerta: "s1", metodo: "Tarjeta", ok: true },
  { id: "ac15", fecha: "2026-11-28", hora: "11:00", persona: "ivan", puerta: "dispensa", metodo: "Tarjeta", ok: true },
  { id: "ac14", fecha: "2026-11-28", hora: "10:55", persona: "ivan", puerta: "boveda", metodo: "Tarjeta", ok: true },
  { id: "ac13", fecha: "2026-11-28", hora: "10:52", persona: "ivan", puerta: "ingreso", metodo: "Tarjeta", ok: true },
  { id: "ac12", fecha: "2026-11-28", hora: "10:41", persona: "bruno", puerta: "ingreso", metodo: "Tarjeta", ok: true },
  { id: "ac11", fecha: "2026-11-28", hora: "10:28", persona: "mariela", puerta: "s3", metodo: "Celular", ok: true },
  { id: "ac10", fecha: "2026-11-28", hora: "09:50", persona: "carla", puerta: "oficina", metodo: "Tarjeta", ok: true },
  { id: "ac9", fecha: "2026-11-28", hora: "09:47", persona: "carla", puerta: "ingreso", metodo: "Tarjeta", ok: true },
  { id: "ac8", fecha: "2026-11-28", hora: "08:58", persona: "gaston", puerta: "s1", metodo: "Celular", ok: true },
  { id: "ac7", fecha: "2026-11-28", hora: "08:21", persona: "gaston", puerta: "ingreso", metodo: "Celular", ok: true },
  { id: "ac6", fecha: "2026-11-28", hora: "07:58", persona: "mariela", puerta: "s2", metodo: "Celular", ok: true },
  { id: "ac5", fecha: "2026-11-28", hora: "07:55", persona: "mariela", puerta: "ingreso", metodo: "Tarjeta", ok: true },
  { id: "ac4", fecha: "2026-11-28", hora: "02:10", persona: "gaston", puerta: "s1", metodo: "Celular", ok: true, nota: "Guardia: alarma de humedad" },
  { id: "ac3", fecha: "2026-11-28", hora: "02:06", persona: "gaston", puerta: "ingreso", metodo: "Celular", ok: true, nota: "Guardia: alarma de humedad" },
  { id: "ac2", fecha: "2026-11-27", hora: "23:02", persona: "ivan", puerta: "boveda", metodo: "Tarjeta", ok: true },
  { id: "ac1", fecha: "2026-11-27", hora: "22:58", persona: "ivan", puerta: "ingreso", metodo: "Tarjeta", ok: true },
];

export interface Camara {
  id: string;
  nombre: string;
  puerta: string;
}

export const CAMARAS: Camara[] = [
  { id: "c1", nombre: "Ingreso", puerta: "ingreso" },
  { id: "c2", nombre: "Sala 1", puerta: "s1" },
  { id: "c3", nombre: "Bóveda", puerta: "boveda" },
  { id: "c4", nombre: "Dispensa", puerta: "dispensa" },
];

export interface Movimiento {
  id: string;
  fecha: string;
  hora: string;
  camara: string;
  duracion: string;
}

export const MOVIMIENTOS: Movimiento[] = [
  { id: "m5", fecha: "2026-11-28", hora: "10:56", camara: "c3", duracion: "6 min" },
  { id: "m4", fecha: "2026-11-28", hora: "03:37", camara: "c1", duracion: "40 s" },
  { id: "m3", fecha: "2026-11-28", hora: "02:12", camara: "c2", duracion: "18 min" },
  { id: "m2", fecha: "2026-11-27", hora: "23:04", camara: "c3", duracion: "9 min" },
  { id: "m1", fecha: "2026-11-27", hora: "19:02", camara: "c3", duracion: "5 min" },
];

/** Horario de atención: fuera de esta franja todo movimiento se cruza con los accesos. */
export const HORARIO = { abre: "07:00", cierra: "22:00", dispensaDesde: "11:00", dispensaHasta: "19:30" };

export const BACKUPS = [
  { fecha: "2026-11-28", hora: "03:00", mb: 148, ok: true },
  { fecha: "2026-11-27", hora: "03:00", mb: 147, ok: true },
  { fecha: "2026-11-26", hora: "03:00", mb: 147, ok: true },
  { fecha: "2026-11-25", hora: "03:00", mb: 146, ok: true },
  { fecha: "2026-11-24", hora: "03:00", mb: 146, ok: true },
  { fecha: "2026-11-23", hora: "03:00", mb: 145, ok: true },
  { fecha: "2026-11-22", hora: "03:00", mb: 145, ok: true },
];

export const DESTINOS_BACKUP = ["Nube cifrada, región A", "Disco cifrado en la sede"];

export const DOBLE_FACTOR: Record<string, { metodo: string; activo: boolean; ultimo: string }> = {
  gonzalo: { metodo: "App de códigos", activo: true, ultimo: "28/11 11:42" },
  gaston: { metodo: "App de códigos", activo: true, ultimo: "28/11 08:22" },
  mariela: { metodo: "SMS", activo: true, ultimo: "28/11 07:56" },
  ivan: { metodo: "App de códigos", activo: true, ultimo: "28/11 10:53" },
  carla: { metodo: "App de códigos", activo: true, ultimo: "28/11 09:48" },
  bruno: { metodo: "Sin configurar", activo: false, ultimo: "—" },
};

/** Carnet QR abierto en dos celulares casi a la vez (ejemplo para detección de fraude). */
export const ESCANEOS_CARNET = [
  { socio: 1144, hora: "12:31", fecha: "2026-11-27", dispositivo: "Celular registrado del socio" },
  { socio: 1144, hora: "12:33", fecha: "2026-11-27", dispositivo: "Celular nuevo, sin registrar" },
];

/* =========================================================================
   Academia y comunidad
   ========================================================================= */

export interface Curso {
  id: string;
  titulo: string;
  bajada: string;
  color: string;
  /** Precio de ejemplo para el público (socios gratis). */
  precio: number;
  lecciones: { titulo: string; min: number }[];
  alumnos: number;
}

export const CURSOS: Curso[] = [
  { id: "inicial", titulo: "Cultivo inicial en casa", bajada: "De la semilla a la primera cosecha, sin errores de principiante.", color: "#5fd38d", precio: 18000, alumnos: 214, lecciones: [{ titulo: "Elegir espacio, luz y maceta", min: 6 }, { titulo: "Sustrato y primer riego", min: 5 }, { titulo: "Vegetativo: qué mirar cada día", min: 7 }, { titulo: "Pasar a floración", min: 6 }, { titulo: "Errores comunes y cómo evitarlos", min: 8 }] },
  { id: "nutricion", titulo: "Nutrición con Holistic", bajada: "Cuándo usar Pro, Elite o Race y cómo leer la tabla de dosis.", color: "#5ec8e8", precio: 24000, alumnos: 167, lecciones: [{ titulo: "Las tres líneas y para quién es cada una", min: 7 }, { titulo: "pH y EC sin miedo", min: 6 }, { titulo: "Plan semana a semana", min: 8 }, { titulo: "Complementos: Bio, Cloner y Day 0", min: 5 }] },
  { id: "cosecha", titulo: "Cosecha, secado y curado", bajada: "El último mes define el aroma: cómo no arruinarlo.", color: "#a98bf0", precio: 21000, alumnos: 139, lecciones: [{ titulo: "Cuándo cosechar: tricomas", min: 6 }, { titulo: "Corte y manicurado", min: 7 }, { titulo: "Secado a 18 °C y 60%", min: 5 }, { titulo: "Curado en frascos", min: 6 }] },
  { id: "plagas", titulo: "Plagas y hongos", bajada: "Prevenir antes que curar: revisión semanal y manejo integrado.", color: "#f28ab8", precio: 18000, alumnos: 98, lecciones: [{ titulo: "Revisión semanal en 5 minutos", min: 5 }, { titulo: "Ácaros, trips y mosca blanca", min: 8 }, { titulo: "Botrytis y oídio", min: 7 }] },
];

export interface Taller {
  id: string;
  titulo: string;
  fecha: string;
  hora: string;
  docente: string;
  cupo: number;
  inscriptos: number[];
}

export const TALLERES_INICIALES: Taller[] = [
  { id: "ta1", titulo: "Armado de un indoor chico", fecha: "2026-12-05", hora: "18:00", docente: "Gastón R.", cupo: 12, inscriptos: [1023, 1057, 1090, 1110, 1131, 1138, 1150, 1156, 1078] },
  { id: "ta2", titulo: "Riego y nutrición con Línea Race", fecha: "2026-12-12", hora: "17:00", docente: "Bruno A.", cupo: 10, inscriptos: [1023, 1041, 1062, 1084, 1102, 1110, 1117, 1123, 1138, 1144] },
  { id: "ta3", titulo: "Esquejes y plantas madre", fecha: "2026-12-19", hora: "11:00", docente: "Mariela S.", cupo: 10, inscriptos: [1090, 1131, 1156, 1062] },
];

export const SEGUIMIENTO_MENTORIA = [
  { semana: 1, nota: "Germinaron las 3. Bien la luz, subila 10 cm.", quien: "Bruno A.", estado: "ok" as const },
  { semana: 2, nota: "Primer riego con Pro Enraizante 0,5 g/L. Perfecto.", quien: "Bruno A.", estado: "ok" as const },
  { semana: 3, nota: "Hojas de abajo un poco amarillas: arrancá con Pro Vegetativo.", quien: "Bruno A.", estado: "warn" as const },
  { semana: 4, nota: "Recuperadas. Ya podés hacer la primera poda apical.", quien: "Bruno A.", estado: "ok" as const },
  { semana: 5, nota: "Esperando la foto de esta semana.", quien: "Sistema", estado: "info" as const },
];

export const HISTORIAS: Record<GeneticaId, { origen: string; historia: string }> = {
  gorilla: { origen: "Estados Unidos, década de 2010", historia: "Nació casi por accidente en un cultivo hogareño y se hizo famosa por la cantidad de resina que pega en las tijeras. Hoy es una de las híbridas más pedidas del mundo." },
  amnesia: { origen: "Países Bajos, década de 1990", historia: "Viene de líneas Haze del sudeste asiático y Jamaica. Floración larga, aroma cítrico intenso y fama de sativa clásica." },
  northern: { origen: "Noroeste de Estados Unidos, década de 1980", historia: "Una de las índicas más antiguas y estables. Se popularizó en Europa y es base de cientos de cruzas actuales." },
  bluedream: { origen: "California, década de 2000", historia: "Cruza de Blueberry con Haze. Equilibrada y fácil de cultivar, por eso aparece en casi todos los clubes." },
  critical: { origen: "España, década de 2000", historia: "Buscada por su rendimiento y su ciclo corto. Viene de líneas Skunk y afganas, con aroma dulce y terroso." },
  purple: { origen: "California, década de 2010", historia: "Cruza de dos índicas de color violeta. Aroma a uva y golosina. Ganó la votación de socios y entra en febrero." },
};

export const OPINIONES: Record<GeneticaId, { socio: number; texto: string; estrellas: number }[]> = {
  gorilla: [{ socio: 1062, texto: "La que mejor me acompaña los días largos de trabajo físico.", estrellas: 5 }, { socio: 1138, texto: "Muy potente, la uso de noche y en poca cantidad.", estrellas: 4 }],
  amnesia: [{ socio: 1041, texto: "Me gusta para la tarde, cuando escribo o dibujo.", estrellas: 5 }, { socio: 1117, texto: "Aroma cítrico hermoso. A veces la siento muy activa.", estrellas: 4 }],
  northern: [{ socio: 1023, texto: "Desde que la registro en el diario, descanso mejor.", estrellas: 5 }, { socio: 1123, texto: "Suave y tranquila. Mi hijo me ayuda a registrarla.", estrellas: 5 }],
  bluedream: [{ socio: 1057, texto: "Equilibrada, la que más elijo para el fin de semana.", estrellas: 4 }, { socio: 1110, texto: "Rica y amable. Ideal para empezar.", estrellas: 5 }],
  critical: [{ socio: 1102, texto: "Me abre el apetito, la anoto siempre en el diario.", estrellas: 5 }, { socio: 1131, texto: "Rinde mucho en casa, la cultivé dos veces.", estrellas: 4 }],
  purple: [{ socio: 1090, texto: "La voté para que entre. ¡Ansiosa por probarla!", estrellas: 5 }],
};

export interface Faq {
  id: string;
  pregunta: string;
  respuesta: string;
  veces: number;
  tema: string;
}

export const FAQS_INICIALES: Faq[] = [
  { id: "f1", pregunta: "¿Cuánto puedo retirar por mes?", respuesta: "Lo que dice tu autorización REPROCANN. Tu cupo y lo que te queda los ves en la app del socio.", veces: 312, tema: "Retiros" },
  { id: "f2", pregunta: "¿Cómo renuevo el REPROCANN?", respuesta: "30 días antes del vencimiento te llega el paso a paso por WhatsApp. Si necesitás ayuda, pedí turno en la dispensa.", veces: 241, tema: "Trámites" },
  { id: "f3", pregunta: "¿Qué dosis de Race uso en floración?", respuesta: "Depende de la semana. Abrí la calculadora de dosis del growshop: te arma el plan y la lista de productos.", veces: 188, tema: "Cultivo" },
  { id: "f4", pregunta: "¿Puedo mandar a alguien a retirar por mí?", respuesta: "Solo si está cargado como cuidador en tu ficha, con su DNI. Lo hacés desde la app.", veces: 96, tema: "Retiros" },
];

export const FAQS_DETECTADAS = [
  { id: "fd1", pregunta: "¿Cada cuánto tengo que limpiar el humidificador?", veces: 34, respuesta: "Una vez por semana: vaciá, pasá vinagre blanco y enjuagá. Si ves sarro, cambiá el filtro." },
  { id: "fd2", pregunta: "¿El curado se puede hacer en bolsas?", veces: 27, respuesta: "Mejor en frascos de vidrio: no transmiten olor y controlás la humedad. Abrilos 10 minutos por día la primera semana." },
  { id: "fd3", pregunta: "¿Qué hago si me olvido del turno?", veces: 19, respuesta: "Te llega un recordatorio el día anterior. Si lo perdés, sacá otro desde la app en un toque." },
];

export interface Evento {
  id: string;
  nombre: string;
  fecha: string;
  lugar: string;
  cupo: number;
  vendidas: number;
  /** Precio de ejemplo de la entrada anticipada (0 = gratis). */
  precio: number;
  color: string;
}

export const EVENTOS_ACADEMIA: Evento[] = [
  { id: "ev1", nombre: "Feria de cultivo y emprendedores", fecha: "2026-12-13", lugar: "Sede del club", cupo: 300, vendidas: 214, precio: 5000, color: "#5ec8e8" },
  { id: "ev2", nombre: "Encuentro de fin de año de socios", fecha: "2026-12-18", lugar: "Sede del club", cupo: 80, vendidas: 52, precio: 0, color: "#5fd38d" },
  { id: "ev3", nombre: "Copa Holistic de cultivo en casa", fecha: "2027-01-23", lugar: "Salón a confirmar", cupo: 150, vendidas: 96, precio: 8000, color: "#a98bf0" },
];

export interface PostForo {
  id: string;
  autor: number;
  titulo: string;
  texto: string;
  tema: string;
  respuestas: { autor: string; texto: string }[];
}

export const FORO_INICIAL: PostForo[] = [
  { id: "p1", autor: 1110, titulo: "Primeras automáticas en el balcón", texto: "Tengo 3 Blue Dream en semana 5. ¿Cuándo paso a Pro Flora?", tema: "Cultivo en casa", respuestas: [{ autor: "Bruno A. (equipo)", texto: "Cuando veas los primeros pelos blancos. Mandame foto en la mentoría." }, { autor: "Julieta C.", texto: "A mí me sirvió hacerlo en la semana 4." }] },
  { id: "p2", autor: 1023, titulo: "¿Cómo registran el diario de bienestar?", texto: "Lo anoto antes de dormir y me ayuda a ver qué me sirve.", tema: "Experiencias", respuestas: [{ autor: "Camila S.", texto: "Yo pongo un recordatorio a las 23." }] },
  { id: "p3", autor: 1131, titulo: "Fotos de mi segunda Critical", texto: "Rindió más que la primera gracias al curso de cosecha.", tema: "Cultivo en casa", respuestas: [] },
];

export const CHARLAS = [
  { id: "ch1", titulo: "Qué registrar y cómo hablarlo con tu médico", profesional: "Médica invitada, cannabis medicinal", fecha: "2026-11-14", min: 52, vistas: 61, grabada: true },
  { id: "ch2", titulo: "Tus derechos como usuario autorizado", profesional: "Abogada invitada, Ley 27.350", fecha: "2026-10-30", min: 47, vistas: 88, grabada: true },
  { id: "ch3", titulo: "Suelo vivo y nutrición en casa", profesional: "Bruno A., ingeniero agrónomo", fecha: "2026-12-10", min: 0, vistas: 0, grabada: false },
];
