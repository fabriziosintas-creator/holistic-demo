// Catálogo completo de las 205 ideas: 160 del documento "Holistic: 160 ideas para
// el sistema soñado" (16 nichos x 10) y 45 de "Holistic fertilizantes: ideas para
// vender más" (3 áreas x 15). Nombres y descripciones copiados de los PDF.
// Agregados: ★, puesto y nivel en el ranking (top 30 y top 15), ruta del prototipo
// donde está aplicada y etapa del roadmap donde entraría en el sistema real.
// Archivo generado a partir del texto de los PDF; si cambia el documento, regenerar.

export type NichoIdeaId =
  | "socios" | "cultivo" | "automatizacion" | "trazabilidad" | "dispensa" | "finanzas" | "legal" | "calidad"
  | "growshop" | "comunicacion" | "fidelizacion" | "datos" | "equipo" | "seguridad" | "educacion" | "salud"
  | "fert-com" | "fert-inf" | "fert-log";

export type NivelRanking = "Excelente" | "Muy buena" | "Buena";
export type EtapaIdea = 1 | 2 | 3 | 4 | "marca";
export type ListaRanking = "top30" | "top15";

export interface NichoIdeas {
  id: NichoIdeaId;
  /** Número de sección en el documento (1 a 16, o 1 a 3 en fertilizantes). */
  numero: number;
  nombre: string;
  documento: "160" | "fertilizantes";
  /** Módulo principal del prototipo donde están sus ideas. */
  ruta: string;
}

export interface Idea {
  id: string;
  /** "12.2" en las 160 ideas, "F3.1" en fertilizantes. */
  codigo: string;
  nicho: NichoIdeaId;
  /** Número de la idea dentro de su nicho o área. */
  n: number;
  nombre: string;
  descripcion: string;
  estrella: boolean;
  /** Ruta del prototipo donde se ve aplicada. */
  ruta: string;
  etapa: EtapaIdea;
  ranking?: { lista: ListaRanking; puesto: number; nivel: NivelRanking; nombre: string; porque: string };
}

export const NICHOS_IDEAS: NichoIdeas[] = [
  { id: "socios", numero: 1, nombre: "Socios", documento: "160", ruta: "/socios" },
  { id: "cultivo", numero: 2, nombre: "Cultivo", documento: "160", ruta: "/cultivo" },
  { id: "automatizacion", numero: 3, nombre: "Automatización", documento: "160", ruta: "/automatizacion" },
  { id: "trazabilidad", numero: 4, nombre: "Trazabilidad", documento: "160", ruta: "/trazabilidad" },
  { id: "dispensa", numero: 5, nombre: "Stock y dispensa", documento: "160", ruta: "/dispensa" },
  { id: "finanzas", numero: 6, nombre: "Finanzas", documento: "160", ruta: "/finanzas" },
  { id: "legal", numero: 7, nombre: "Legal y cumplimiento", documento: "160", ruta: "/cumplimiento" },
  { id: "calidad", numero: 8, nombre: "Calidad", documento: "160", ruta: "/calidad" },
  { id: "growshop", numero: 9, nombre: "Growshop", documento: "160", ruta: "/growshop" },
  { id: "comunicacion", numero: 10, nombre: "Comunicación", documento: "160", ruta: "/comunicacion" },
  { id: "fidelizacion", numero: 11, nombre: "Fidelización", documento: "160", ruta: "/fidelizacion" },
  { id: "datos", numero: 12, nombre: "Datos e IA", documento: "160", ruta: "/cosechas" },
  { id: "equipo", numero: 13, nombre: "Equipo", documento: "160", ruta: "/equipo" },
  { id: "seguridad", numero: 14, nombre: "Seguridad", documento: "160", ruta: "/seguridad" },
  { id: "educacion", numero: 15, nombre: "Educación y comunidad", documento: "160", ruta: "/academia" },
  { id: "salud", numero: 16, nombre: "Salud", documento: "160", ruta: "/salud" },
  { id: "fert-com", numero: 1, nombre: "Comercialización", documento: "fertilizantes", ruta: "/fertilizantes" },
  { id: "fert-inf", numero: 2, nombre: "Infraestructura", documento: "fertilizantes", ruta: "/fertilizantes" },
  { id: "fert-log", numero: 3, nombre: "Logística", documento: "fertilizantes", ruta: "/logistica" },
];

export const IDEAS: Idea[] = [
  // Socios
  { id: "socios-1", codigo: "1.1", nicho: "socios", n: 1, nombre: "Alta en 5 minutos desde el celular", descripcion: "El aspirante saca foto al DNI y a su REPROCANN, el sistema lee los datos solo (OCR), valida que coincidan y deja la ficha lista para que la directiva apruebe con un toque.", estrella: true, ruta: "/socios/alta", etapa: 1, ranking: { lista: "top30", puesto: 6, nivel: "Excelente", nombre: "Alta en 5 minutos desde el celular", porque: "Elimina papeles y carga manual desde el primer día" } },
  { id: "socios-2", codigo: "1.2", nicho: "socios", n: 2, nombre: "Carnet digital con QR dinámico", descripcion: "Cada socio tiene un carnet en el celular (Apple y Google Wallet) con un QR que cambia cada 30 segundos, así no se puede fotocopiar ni prestar.", estrella: false, ruta: "/socios", etapa: 1, ranking: { lista: "top30", puesto: 19, nivel: "Muy buena", nombre: "Carnet digital con QR dinámico", porque: "Seguro, moderno e imposible de prestar" } },
  { id: "socios-3", codigo: "1.3", nicho: "socios", n: 3, nombre: "Semáforo de cada socio", descripcion: "Verde, amarillo o rojo según REPROCANN, cuota, cupo y documentación. En la sede se ve de un vistazo si puede retirar.", estrella: false, ruta: "/socios", etapa: 1 },
  { id: "socios-4", codigo: "1.4", nicho: "socios", n: 4, nombre: "Renovación de REPROCANN acompañada", descripcion: "A los 60, 30 y 7 días del vencimiento llega un aviso con el paso a paso y un botón para pedir turno con un médico de la red.", estrella: false, ruta: "/socios", etapa: 1, ranking: { lista: "top30", puesto: 24, nivel: "Buena", nombre: "Renovación de REPROCANN acompañada", porque: "Menos socios con autorización vencida" } },
  { id: "socios-5", codigo: "1.5", nicho: "socios", n: 5, nombre: "Perfil de gustos que aprende solo", descripcion: "Cada retiro y cada puntuación alimentan un perfil de sabores, efectos y formatos preferidos, sin que el socio tenga que completar encuestas.", estrella: false, ruta: "/socios", etapa: 1 },
  { id: "socios-6", codigo: "1.6", nicho: "socios", n: 6, nombre: "Padrinazgo de nuevos socios", descripcion: "Un socio puede avalar a un aspirante desde la app; el sistema registra quién trajo a quién y premia a los padrinos activos.", estrella: false, ruta: "/socios", etapa: 1 },
  { id: "socios-7", codigo: "1.7", nicho: "socios", n: 7, nombre: "Grupo familiar o de cuidadores", descripcion: "Para pacientes que no pueden retirar solos, se vincula un cuidador autorizado con su propia credencial y permisos limitados.", estrella: false, ruta: "/socios", etapa: 1 },
  { id: "socios-8", codigo: "1.8", nicho: "socios", n: 8, nombre: "Lista de espera inteligente", descripcion: "Si el club tiene cupo de socios lleno, los aspirantes quedan en una fila ordenada y el sistema los invita automáticamente cuando se libera un lugar.", estrella: false, ruta: "/socios", etapa: 1 },
  { id: "socios-9", codigo: "1.9", nicho: "socios", n: 9, nombre: "Baja y pausa sin papeles", descripcion: "El socio puede pausar su membresía (viaje, tratamiento) o darse de baja desde la app, con constancia y sin perder su historial.", estrella: false, ruta: "/socios", etapa: 1 },
  { id: "socios-10", codigo: "1.10", nicho: "socios", n: 10, nombre: "Legajo único y portable", descripcion: "Si el socio se muda, puede descargar su historial en PDF firmado digitalmente para presentarlo en otro club o ante su médico.", estrella: false, ruta: "/socios", etapa: 1 },
  // Cultivo
  { id: "cultivo-1", codigo: "2.1", nicho: "cultivo", n: 1, nombre: "Calendario que se arma solo", descripcion: "Al cargar una genética y la fecha de siembra, el sistema genera todas las tareas del ciclo (trasplante, poda, cambio de fotoperíodo, lavado de raíces) con el plan de nutrición Holistic semana a semana.", estrella: true, ruta: "/cultivo", etapa: 2, ranking: { lista: "top30", puesto: 17, nivel: "Muy buena", nombre: "Calendario que se arma solo", porque: "Nadie se olvida una tarea del ciclo" } },
  { id: "cultivo-2", codigo: "2.2", nicho: "cultivo", n: 2, nombre: "Ficha viva de cada planta", descripcion: "Cada maceta tiene un QR; al escanearlo se ve su historia completa y se registra una tarea, una foto o una observación en segundos.", estrella: false, ruta: "/cultivo", etapa: 2 },
  { id: "cultivo-3", codigo: "2.3", nicho: "cultivo", n: 3, nombre: "Diagnóstico por foto", descripcion: "El cultivador saca una foto de una hoja y la IA sugiere carencias, plagas u hongos probables, con el tratamiento recomendado.", estrella: false, ruta: "/cultivo", etapa: 4, ranking: { lista: "top30", puesto: 15, nivel: "Muy buena", nombre: "Diagnóstico por foto", porque: "Detecta problemas antes de que se propaguen" } },
  { id: "cultivo-4", codigo: "2.4", nicho: "cultivo", n: 4, nombre: "Seguimiento de crecimiento con cámara", descripcion: "Una cámara fija por sala toma una foto diaria y arma un timelapse; la IA detecta plantas que crecen menos que el resto.", estrella: false, ruta: "/cultivo", etapa: 4 },
  { id: "cultivo-5", codigo: "2.5", nicho: "cultivo", n: 5, nombre: "Banco de madres y esquejes", descripcion: "Control de cuántos esquejes salen de cada madre, cuál prende mejor y cuándo conviene renovar la madre.", estrella: false, ruta: "/cultivo", etapa: 2 },
  { id: "cultivo-6", codigo: "2.6", nicho: "cultivo", n: 6, nombre: "Plano de la sala arrastrable", descripcion: "Un mapa de cada sala donde se mueven las plantas con el dedo; el sistema avisa si una genética queda en una zona con mal clima.", estrella: false, ruta: "/cultivo", etapa: 2 },
  { id: "cultivo-7", codigo: "2.7", nicho: "cultivo", n: 7, nombre: "Recetas de cultivo por genética", descripcion: "Cada genética guarda su mejor receta (luz, nutrición, días de flora) según los resultados reales de cosechas anteriores.", estrella: false, ruta: "/cultivo", etapa: 2 },
  { id: "cultivo-8", codigo: "2.8", nicho: "cultivo", n: 8, nombre: "Comparador de ciclos", descripcion: "Poner dos cosechas lado a lado y ver qué cambió: clima, nutrición, rendimiento y calidad.", estrella: false, ruta: "/cultivo", etapa: 2 },
  { id: "cultivo-9", codigo: "2.9", nicho: "cultivo", n: 9, nombre: "Libro de cultivo de cada lote", descripcion: "Todo lo que pasó en el ciclo queda escrito en un diario automático, listo para auditoría o para aprender.", estrella: false, ruta: "/cultivo", etapa: 2 },
  { id: "cultivo-10", codigo: "2.10", nicho: "cultivo", n: 10, nombre: "Modo exterior", descripcion: "Para cultivo al aire libre: pronóstico del clima integrado, alertas de heladas, granizo o lluvia, y la fecha óptima de cosecha según la latitud.", estrella: false, ruta: "/cultivo", etapa: 3 },
  // Automatización
  { id: "automatizacion-1", codigo: "3.1", nicho: "automatizacion", n: 1, nombre: "Clima por etapa en piloto automático", descripcion: "Cada sala sabe en qué semana está y ajusta sola temperatura, humedad y VPD al objetivo de esa etapa, sin que nadie toque un controlador.", estrella: true, ruta: "/automatizacion", etapa: 3, ranking: { lista: "top30", puesto: 4, nivel: "Excelente", nombre: "Clima por etapa en piloto automático", porque: "Las salas se cuidan solas y protegen la cosecha" } },
  { id: "automatizacion-2", codigo: "3.2", nicho: "automatizacion", n: 2, nombre: "Fertirriego con receta Holistic", descripcion: "Un dosificador mezcla la solución con las dosis exactas de la línea Holistic de esa semana, mide pH y EC, y corrige antes de regar.", estrella: false, ruta: "/automatizacion", etapa: 3, ranking: { lista: "top30", puesto: 12, nivel: "Muy buena", nombre: "Fertirriego con receta Holistic", porque: "Une el club con la línea de fertilizantes" } },
  { id: "automatizacion-3", codigo: "3.3", nicho: "automatizacion", n: 3, nombre: "Riego por necesidad real", descripcion: "Sensores de humedad de sustrato y peso de maceta deciden cuándo y cuánto regar, en vez de horarios fijos.", estrella: false, ruta: "/automatizacion", etapa: 3 },
  { id: "automatizacion-4", codigo: "3.4", nicho: "automatizacion", n: 4, nombre: "Amanecer y atardecer", descripcion: "Las luces suben y bajan de a poco para imitar el sol y evitar estrés, y el fotoperíodo cambia solo al pasar a floración.", estrella: false, ruta: "/automatizacion", etapa: 3 },
  { id: "automatizacion-5", codigo: "3.5", nicho: "automatizacion", n: 5, nombre: "Modo apagón", descripcion: "Si se corta la luz, el sistema avisa al instante, registra cuánto duró y al volver arranca los equipos de a uno para no saltar la térmica.", estrella: false, ruta: "/automatizacion", etapa: 3 },
  { id: "automatizacion-6", codigo: "3.6", nicho: "automatizacion", n: 6, nombre: "Ahorro de energía", descripcion: "Programa los equipos de mayor consumo según la tarifa y muestra cuánto cuesta en pesos cada sala por día.", estrella: false, ruta: "/automatizacion", etapa: 3 },
  { id: "automatizacion-7", codigo: "3.7", nicho: "automatizacion", n: 7, nombre: "Alarmas que escalan", descripcion: "Si el cultivador no responde una alerta en 10 minutos, avisa al siguiente responsable, y después llama por teléfono.", estrella: false, ruta: "/automatizacion", etapa: 3, ranking: { lista: "top30", puesto: 23, nivel: "Buena", nombre: "Alarmas que escalan", porque: "Ninguna alerta queda sin respuesta" } },
  { id: "automatizacion-8", codigo: "3.8", nicho: "automatizacion", n: 8, nombre: "Escenas con un toque", descripcion: "\"Modo cosecha\", \"modo limpieza\" o \"modo visita\" cambian varios equipos a la vez desde el celular.", estrella: false, ruta: "/automatizacion", etapa: 3 },
  { id: "automatizacion-9", codigo: "3.9", nicho: "automatizacion", n: 9, nombre: "Mantenimiento predictivo", descripcion: "Mide las horas de uso y el consumo de cada equipo y avisa cuándo cambiar un filtro de carbón, una bomba o un sensor antes de que falle.", estrella: false, ruta: "/automatizacion", etapa: 3 },
  { id: "automatizacion-10", codigo: "3.10", nicho: "automatizacion", n: 10, nombre: "Integración con lo que ya tienen", descripcion: "Conexión con controladores comerciales y enchufes inteligentes existentes para no tirar equipos que funcionan.", estrella: false, ruta: "/automatizacion", etapa: 3 },
  // Trazabilidad
  { id: "trazabilidad-1", codigo: "4.1", nicho: "trazabilidad", n: 1, nombre: "Pasaporte del lote", descripcion: "Cada frasco lleva un QR que muestra genética, fechas de siembra, cosecha y curado, análisis de laboratorio y el plan de nutrición que se usó.", estrella: true, ruta: "/lote/L-2610-GG", etapa: 2, ranking: { lista: "top30", puesto: 5, nivel: "Excelente", nombre: "Pasaporte del lote", porque: "Transparencia total y marketing para la marca Holistic" } },
  { id: "trazabilidad-2", codigo: "4.2", nicho: "trazabilidad", n: 2, nombre: "Línea de tiempo de semilla a socio", descripcion: "Una vista que muestra cada paso del lote con fecha, responsable y foto, sin huecos.", estrella: false, ruta: "/trazabilidad", etapa: 2 },
  { id: "trazabilidad-3", codigo: "4.3", nicho: "trazabilidad", n: 3, nombre: "Pesajes conectados", descripcion: "Las balanzas de cosecha, secado y envasado mandan el peso directo al sistema; nadie tipea números.", estrella: false, ruta: "/trazabilidad", etapa: 2 },
  { id: "trazabilidad-4", codigo: "4.4", nicho: "trazabilidad", n: 4, nombre: "Merma explicada", descripcion: "El sistema compara el peso húmedo, el seco y el envasado, y marca cualquier diferencia fuera de lo normal para revisar.", estrella: false, ruta: "/trazabilidad", etapa: 2 },
  { id: "trazabilidad-5", codigo: "4.5", nicho: "trazabilidad", n: 5, nombre: "Etiquetas que se imprimen solas", descripcion: "Al envasar, sale la etiqueta con QR, lote, peso y fecha, con el diseño de la marca.", estrella: false, ruta: "/trazabilidad", etapa: 2 },
  { id: "trazabilidad-6", codigo: "4.6", nicho: "trazabilidad", n: 6, nombre: "Recall en un minuto", descripcion: "Si un lote tiene un problema, el sistema dice exactamente qué socios lo recibieron y les avisa.", estrella: false, ruta: "/trazabilidad", etapa: 2, ranking: { lista: "top30", puesto: 20, nivel: "Muy buena", nombre: "Recall en un minuto", porque: "Ante un problema, actúan con precisión" } },
  { id: "trazabilidad-7", codigo: "4.7", nicho: "trazabilidad", n: 7, nombre: "Precinto de seguridad", descripcion: "Frascos con precinto numerado vinculado al QR; si el número no coincide, se detecta.", estrella: false, ruta: "/trazabilidad", etapa: 2 },
  { id: "trazabilidad-8", codigo: "4.8", nicho: "trazabilidad", n: 8, nombre: "Trazabilidad de insumos", descripcion: "También se registra qué lote de sustrato, fertilizante o semilla se usó, para encontrar el origen de cualquier problema.", estrella: false, ruta: "/trazabilidad", etapa: 2 },
  { id: "trazabilidad-9", codigo: "4.9", nicho: "trazabilidad", n: 9, nombre: "Registro inalterable", descripcion: "Cada movimiento queda firmado con fecha y usuario, y no se puede borrar, solo anular con motivo.", estrella: false, ruta: "/trazabilidad", etapa: 1 },
  { id: "trazabilidad-10", codigo: "4.10", nicho: "trazabilidad", n: 10, nombre: "Mapa del lote", descripcion: "Ver en qué sala y en qué zona estuvo cada planta del lote, cruzado con el clima que tuvo.", estrella: false, ruta: "/trazabilidad", etapa: 3 },
  // Stock y dispensa
  { id: "dispensa-1", codigo: "5.1", nicho: "dispensa", n: 1, nombre: "Retiro express con QR", descripcion: "El socio reserva desde la app, llega, muestra su carnet y el sistema valida identidad, REPROCANN, cupo y stock en dos segundos.", estrella: true, ruta: "/dispensa", etapa: 1, ranking: { lista: "top30", puesto: 3, nivel: "Excelente", nombre: "Retiro express con QR", porque: "Valida identidad, REPROCANN, cupo y stock en dos segundos" } },
  { id: "dispensa-2", codigo: "5.2", nicho: "dispensa", n: 2, nombre: "Pre-armado de pedidos", descripcion: "Las reservas del día generan una lista de preparación, así los frascos están listos antes de que llegue el socio.", estrella: false, ruta: "/dispensa", etapa: 1 },
  { id: "dispensa-3", codigo: "5.3", nicho: "dispensa", n: 3, nombre: "Turnos para evitar filas", descripcion: "Franjas horarias con cupo máximo; el socio elige la suya y recibe un recordatorio.", estrella: false, ruta: "/dispensa", etapa: 1 },
  { id: "dispensa-4", codigo: "5.4", nicho: "dispensa", n: 4, nombre: "Cupo que se ve en vivo", descripcion: "El socio ve en la app cuántos gramos le quedan en el mes y cuándo se renueva.", estrella: false, ruta: "/dispensa", etapa: 1 },
  { id: "dispensa-5", codigo: "5.5", nicho: "dispensa", n: 5, nombre: "Inventario por cíclico", descripcion: "El sistema pide contar un frasco o estante distinto cada día en vez de un inventario completo una vez al mes.", estrella: false, ruta: "/dispensa", etapa: 2 },
  { id: "dispensa-6", codigo: "5.6", nicho: "dispensa", n: 6, nombre: "Alerta de stock mínimo por genética", descripcion: "Cuando una genética baja de un umbral, avisa y muestra cuándo entra la próxima cosecha.", estrella: false, ruta: "/dispensa", etapa: 2 },
  { id: "dispensa-7", codigo: "5.7", nicho: "dispensa", n: 7, nombre: "Control de curado", descripcion: "Sensores de humedad dentro de los frascos (Boveda o similares) para saber cuándo un lote está listo para entregar.", estrella: false, ruta: "/dispensa", etapa: 3 },
  { id: "dispensa-8", codigo: "5.8", nicho: "dispensa", n: 8, nombre: "Firma digital del retiro", descripcion: "El socio firma en una tablet y recibe el comprobante por WhatsApp o mail.", estrella: false, ruta: "/dispensa", etapa: 1 },
  { id: "dispensa-9", codigo: "5.9", nicho: "dispensa", n: 9, nombre: "Punto de dispensa offline", descripcion: "Si se cae internet, la tablet sigue registrando y sincroniza después.", estrella: false, ruta: "/dispensa", etapa: 1 },
  { id: "dispensa-10", codigo: "5.10", nicho: "dispensa", n: 10, nombre: "Vista de vitrina", descripcion: "Una pantalla en la sede muestra qué genéticas hay hoy, con sus perfiles y colores, como un menú.", estrella: false, ruta: "/vitrina", etapa: 2 },
  // Finanzas
  { id: "finanzas-1", codigo: "6.1", nicho: "finanzas", n: 1, nombre: "Costo real por gramo", descripcion: "El sistema reparte luz, insumos, sueldos y alquiler entre los lotes y calcula cuánto cuesta producir cada gramo de cada genética.", estrella: true, ruta: "/finanzas", etapa: 2, ranking: { lista: "top30", puesto: 9, nivel: "Excelente", nombre: "Costo real por gramo", porque: "Por primera vez saben cuánto cuesta producir" } },
  { id: "finanzas-2", codigo: "6.2", nicho: "finanzas", n: 2, nombre: "Cuotas con débito automático", descripcion: "Cobro mensual por MercadoPago con reintentos y aviso amable si falla la tarjeta.", estrella: false, ruta: "/finanzas", etapa: 1 },
  { id: "finanzas-3", codigo: "6.3", nicho: "finanzas", n: 3, nombre: "Gastos con una foto", descripcion: "Se saca foto al ticket o factura, la IA lee el monto, el proveedor y la categoría, y lo carga solo.", estrella: false, ruta: "/finanzas", etapa: 2, ranking: { lista: "top30", puesto: 22, nivel: "Buena", nombre: "Gastos con una foto", porque: "Ahorra tiempo de carga administrativa" } },
  { id: "finanzas-4", codigo: "6.4", nicho: "finanzas", n: 4, nombre: "Conciliación bancaria automática", descripcion: "Cruza los movimientos del banco y de MercadoPago con lo registrado y marca lo que no coincide.", estrella: false, ruta: "/finanzas", etapa: 1 },
  { id: "finanzas-5", codigo: "6.5", nicho: "finanzas", n: 5, nombre: "Presupuesto por sala", descripcion: "Cada sala tiene su presupuesto mensual y el sistema avisa si se está pasando.", estrella: false, ruta: "/finanzas", etapa: 2 },
  { id: "finanzas-6", codigo: "6.6", nicho: "finanzas", n: 6, nombre: "Simulador de cuota", descripcion: "Si sube la luz o el alquiler, muestra cuánto debería ajustarse la cuota para cubrir los costos.", estrella: false, ruta: "/finanzas", etapa: 2 },
  { id: "finanzas-7", codigo: "6.7", nicho: "finanzas", n: 7, nombre: "Tablero para la comisión directiva", descripcion: "Ingresos, gastos, resultado y deuda de socios en una pantalla, con el comparativo del mes anterior.", estrella: false, ruta: "/finanzas", etapa: 1 },
  { id: "finanzas-8", codigo: "6.8", nicho: "finanzas", n: 8, nombre: "Balance listo para el contador", descripcion: "Exporta los movimientos en el formato que pide el estudio contable cada mes.", estrella: false, ruta: "/finanzas", etapa: 1 },
  { id: "finanzas-9", codigo: "6.9", nicho: "finanzas", n: 9, nombre: "Fondo de reserva", descripcion: "Separa automáticamente un porcentaje de cada cuota para emergencias o inversiones.", estrella: false, ruta: "/finanzas", etapa: 1 },
  { id: "finanzas-10", codigo: "6.10", nicho: "finanzas", n: 10, nombre: "Aportes voluntarios y donaciones", descripcion: "Un botón para que los socios hagan aportes extra para un proyecto concreto, con el avance a la vista.", estrella: false, ruta: "/finanzas", etapa: 1 },
  // Legal y cumplimiento
  { id: "legal-1", codigo: "7.1", nicho: "legal", n: 1, nombre: "Carpeta de inspección en un clic", descripcion: "Un botón arma un PDF con padrón de socios autorizados, lotes, stock, retiros y documentación de la ONG, listo para mostrar.", estrella: true, ruta: "/cumplimiento", etapa: 1, ranking: { lista: "top30", puesto: 8, nivel: "Excelente", nombre: "Carpeta de inspección en un clic", porque: "Tranquilidad frente a cualquier control" } },
  { id: "legal-2", codigo: "7.2", nicho: "legal", n: 2, nombre: "Vencimientos de la ONG", descripcion: "Personería, balances, asambleas, habilitaciones y seguros con alertas antes de vencer.", estrella: false, ruta: "/cumplimiento", etapa: 1 },
  { id: "legal-3", codigo: "7.3", nicho: "legal", n: 3, nombre: "Libros digitales", descripcion: "Libro de actas, de socios y de asambleas digitalizados, con firma de los miembros de la comisión.", estrella: false, ruta: "/cumplimiento", etapa: 1 },
  { id: "legal-4", codigo: "7.4", nicho: "legal", n: 4, nombre: "Asambleas online", descripcion: "Convocatoria, quórum, votación desde la app y acta generada automáticamente.", estrella: false, ruta: "/cumplimiento", etapa: 1 },
  { id: "legal-5", codigo: "7.5", nicho: "legal", n: 5, nombre: "Límites legales configurados", descripcion: "Las cantidades máximas por socio y por cultivo quedan cargadas como reglas que el sistema no deja superar.", estrella: false, ruta: "/cumplimiento", etapa: 1 },
  { id: "legal-6", codigo: "7.6", nicho: "legal", n: 6, nombre: "Consentimientos firmados", descripcion: "Cada socio firma digitalmente el reglamento, el consentimiento informado y la política de datos al darse de alta.", estrella: false, ruta: "/cumplimiento", etapa: 1 },
  { id: "legal-7", codigo: "7.7", nicho: "legal", n: 7, nombre: "Registro de accesos a datos sensibles", descripcion: "Queda registrado quién miró la ficha de salud de cada socio y cuándo.", estrella: false, ruta: "/cumplimiento", etapa: 1 },
  { id: "legal-8", codigo: "7.8", nicho: "legal", n: 8, nombre: "Alertas de cambios normativos", descripcion: "Un resumen mensual con novedades de REPROCANN y la normativa cannabis, explicado en simple.", estrella: false, ruta: "/cumplimiento", etapa: 4 },
  { id: "legal-9", codigo: "7.9", nicho: "legal", n: 9, nombre: "Contratos con vencimiento", descripcion: "Alquiler, proveedores y empleados con fechas de renovación y alertas.", estrella: false, ruta: "/cumplimiento", etapa: 1 },
  { id: "legal-10", codigo: "7.10", nicho: "legal", n: 10, nombre: "Simulacro de auditoría", descripcion: "Un chequeo automático que revisa si falta algo antes de una inspección real y dice qué corregir.", estrella: false, ruta: "/cumplimiento", etapa: 2 },
  // Calidad
  { id: "calidad-1", codigo: "8.1", nicho: "calidad", n: 1, nombre: "Huella química de cada lote", descripcion: "Los análisis de cannabinoides y terpenos se muestran como un gráfico de radar con colores, fácil de entender para el socio.", estrella: true, ruta: "/calidad", etapa: 2, ranking: { lista: "top30", puesto: 16, nivel: "Muy buena", nombre: "Huella química de cada lote", porque: "Hace visible la calidad de una forma fácil de entender" } },
  { id: "calidad-2", codigo: "8.2", nicho: "calidad", n: 2, nombre: "Carga automática del laboratorio", descripcion: "El PDF del análisis se sube y la IA extrae los valores al lote, sin tipear.", estrella: false, ruta: "/calidad", etapa: 4 },
  { id: "calidad-3", codigo: "8.3", nicho: "calidad", n: 3, nombre: "Muestreo inteligente", descripcion: "El sistema sugiere qué lotes mandar a analizar según el riesgo y el presupuesto.", estrella: false, ruta: "/calidad", etapa: 4 },
  { id: "calidad-4", codigo: "8.4", nicho: "calidad", n: 4, nombre: "Checklist de calidad en cosecha", descripcion: "Inspección guiada con fotos: tricomas, hongos, humedad, aroma; si algo falla, el lote queda en cuarentena.", estrella: false, ruta: "/calidad", etapa: 2 },
  { id: "calidad-5", codigo: "8.5", nicho: "calidad", n: 5, nombre: "Fotos de tricomas con el celular", descripcion: "Con una lupa de clip, la IA estima el porcentaje de tricomas ámbar y sugiere el día de corte.", estrella: false, ruta: "/calidad", etapa: 4 },
  { id: "calidad-6", codigo: "8.6", nicho: "calidad", n: 6, nombre: "Cuarentena de lotes", descripcion: "Un lote dudoso queda bloqueado para dispensa hasta que alguien con permiso lo libere.", estrella: false, ruta: "/calidad", etapa: 2 },
  { id: "calidad-7", codigo: "8.7", nicho: "calidad", n: 7, nombre: "Panel de cata", descripcion: "Socios voluntarios puntúan aroma, sabor y efecto de cada lote; se cruza con el análisis.", estrella: false, ruta: "/calidad", etapa: 2 },
  { id: "calidad-8", codigo: "8.8", nicho: "calidad", n: 8, nombre: "Mejora genética", descripcion: "Ranking de qué fenotipos dieron mejor calidad y rendimiento para decidir qué madres conservar.", estrella: false, ruta: "/calidad", etapa: 2 },
  { id: "calidad-9", codigo: "8.9", nicho: "calidad", n: 9, nombre: "Control de humedad en curado", descripcion: "Curva de humedad de cada frasco hasta llegar al punto óptimo.", estrella: false, ruta: "/calidad", etapa: 3 },
  { id: "calidad-10", codigo: "8.10", nicho: "calidad", n: 10, nombre: "Sello de calidad Holistic", descripcion: "Lotes que cumplen todos los controles llevan un sello visible en la etiqueta y en la app.", estrella: false, ruta: "/calidad", etapa: 2 },
  // Growshop
  { id: "growshop-1", codigo: "9.1", nicho: "growshop", n: 1, nombre: "Calculadora de dosis con carrito", descripcion: "El cliente elige línea, tipo de planta, litros y semana; recibe las dosis exactas y un botón \"comprá lo que te falta\" con el carrito armado.", estrella: true, ruta: "/growshop", etapa: 4, ranking: { lista: "top30", puesto: 10, nivel: "Excelente", nombre: "Calculadora de dosis con carrito", porque: "Vende más productos Holistic mientras ayuda al cliente" } },
  { id: "growshop-2", codigo: "9.2", nicho: "growshop", n: 2, nombre: "Plan de cultivo personalizado", descripcion: "Un calendario semana a semana con productos Holistic para el que cultiva en casa, que se descarga o llega por WhatsApp.", estrella: false, ruta: "/growshop", etapa: 4 },
  { id: "growshop-3", codigo: "9.3", nicho: "growshop", n: 3, nombre: "Recompra automática", descripcion: "Según lo que compró y la dosis, el sistema calcula cuándo se le termina y le manda un link de pago antes.", estrella: false, ruta: "/growshop", etapa: 4, ranking: { lista: "top30", puesto: 14, nivel: "Muy buena", nombre: "Recompra automática", porque: "Ventas recurrentes sin esfuerzo comercial" } },
  { id: "growshop-4", codigo: "9.4", nicho: "growshop", n: 4, nombre: "Suscripción de nutrientes", descripcion: "El cliente recibe en su casa los productos de cada etapa justo cuando los necesita, con descuento por suscribirse.", estrella: false, ruta: "/growshop", etapa: 4 },
  { id: "growshop-5", codigo: "9.5", nicho: "growshop", n: 5, nombre: "Stock único en todos los canales", descripcion: "Web, MercadoLibre, local y WhatsApp descuentan del mismo inventario.", estrella: false, ruta: "/growshop", etapa: 4 },
  { id: "growshop-6", codigo: "9.6", nicho: "growshop", n: 6, nombre: "Compras a proveedores sugeridas", descripcion: "El sistema calcula qué y cuánto reponer según las ventas y el tiempo de entrega de cada proveedor.", estrella: false, ruta: "/growshop", etapa: 4 },
  { id: "growshop-7", codigo: "9.7", nicho: "growshop", n: 7, nombre: "Diagnóstico por foto que vende", descripcion: "El cliente sube una foto de su planta, la IA detecta la carencia y recomienda el producto Holistic indicado.", estrella: false, ruta: "/growshop", etapa: 4 },
  { id: "growshop-8", codigo: "9.8", nicho: "growshop", n: 8, nombre: "Kits armados por la IA", descripcion: "Combos sugeridos según el tipo de cultivo del cliente (indoor, exterior, hidro) con precio especial.", estrella: false, ruta: "/growshop", etapa: 4 },
  { id: "growshop-9", codigo: "9.9", nicho: "growshop", n: 9, nombre: "Mayoristas y revendedores", descripcion: "Portal propio para growshops que revenden Holistic, con lista de precios, pedidos y seguimiento.", estrella: false, ruta: "/growshop", etapa: 4 },
  { id: "growshop-10", codigo: "9.10", nicho: "growshop", n: 10, nombre: "Reseñas con fotos de cosecha", descripcion: "Los clientes suben fotos de sus resultados con el producto que usaron; se convierte en contenido para la marca.", estrella: false, ruta: "/growshop", etapa: 4 },
  // Comunicación
  { id: "comunicacion-1", codigo: "10.1", nicho: "comunicacion", n: 1, nombre: "Asistente de WhatsApp 24 h", descripcion: "Responde dudas de socios y clientes con los datos reales del sistema (cupo, turnos, stock, dosis) y pasa a una persona solo lo complejo.", estrella: true, ruta: "/comunicacion", etapa: 4, ranking: { lista: "top30", puesto: 7, nivel: "Excelente", nombre: "Asistente de WhatsApp 24 h", porque: "Libera al equipo de las preguntas repetidas" } },
  { id: "comunicacion-2", codigo: "10.2", nicho: "comunicacion", n: 2, nombre: "Aviso de \"llegó tu genética\"", descripcion: "Cuando entra una cosecha de una genética que el socio prefiere, recibe un aviso para reservar.", estrella: false, ruta: "/comunicacion", etapa: 2 },
  { id: "comunicacion-3", codigo: "10.3", nicho: "comunicacion", n: 3, nombre: "Novedades segmentadas", descripcion: "Mensajes solo a quien le interesa: socios que cultivan en casa, pacientes de dolor crónico, compradores de Línea Pro.", estrella: false, ruta: "/comunicacion", etapa: 1 },
  { id: "comunicacion-4", codigo: "10.4", nicho: "comunicacion", n: 4, nombre: "Bandeja unificada", descripcion: "WhatsApp, Instagram y mail en una sola pantalla para el equipo, con historial del socio al lado.", estrella: false, ruta: "/comunicacion", etapa: 1 },
  { id: "comunicacion-5", codigo: "10.5", nicho: "comunicacion", n: 5, nombre: "Encuestas de un toque", descripcion: "Después de cada retiro, una pregunta simple por WhatsApp: \"¿Cómo te fue con esta flor?\".", estrella: false, ruta: "/comunicacion", etapa: 1 },
  { id: "comunicacion-6", codigo: "10.6", nicho: "comunicacion", n: 6, nombre: "Newsletter que se escribe sola", descripcion: "La IA arma el resumen mensual del club (nuevas genéticas, eventos, números) y la directiva solo aprueba.", estrella: false, ruta: "/comunicacion", etapa: 4 },
  { id: "comunicacion-7", codigo: "10.7", nicho: "comunicacion", n: 7, nombre: "Cartelera digital en la sede", descripcion: "Pantalla con genéticas disponibles, próximos talleres y avisos, que se actualiza sola.", estrella: false, ruta: "/comunicacion", etapa: 2 },
  { id: "comunicacion-8", codigo: "10.8", nicho: "comunicacion", n: 8, nombre: "Mensajes con voz", descripcion: "El socio puede mandar un audio y el asistente lo entiende y responde; ideal para personas mayores.", estrella: false, ruta: "/comunicacion", etapa: 4 },
  { id: "comunicacion-9", codigo: "10.9", nicho: "comunicacion", n: 9, nombre: "Avisos de urgencia", descripcion: "Si cambia un horario o hay un problema en la sede, llega a todos en segundos.", estrella: false, ruta: "/comunicacion", etapa: 1 },
  { id: "comunicacion-10", codigo: "10.10", nicho: "comunicacion", n: 10, nombre: "Respuestas sugeridas al equipo", descripcion: "Cuando un socio escribe, el sistema propone una respuesta con sus datos y el equipo solo la revisa y envía.", estrella: false, ruta: "/comunicacion", etapa: 4 },
  // Fidelización
  { id: "fidelizacion-1", codigo: "11.1", nicho: "fidelizacion", n: 1, nombre: "Sommelier de genéticas", descripcion: "El socio cuenta qué busca (dormir, relajarse, crear, sabor) y la app recomienda qué retirar según el stock y lo que le gustó antes.", estrella: true, ruta: "/fidelizacion", etapa: 4, ranking: { lista: "top30", puesto: 1, nivel: "Excelente", nombre: "Sommelier de genéticas", porque: "El socio siente que el club lo conoce, y el club aprende qué funciona" } },
  { id: "fidelizacion-2", codigo: "11.2", nicho: "fidelizacion", n: 2, nombre: "Holistic Points sin fricción", descripcion: "Los puntos se suman solos en todos los canales con el DNI o el teléfono; nadie carga códigos.", estrella: false, ruta: "/fidelizacion", etapa: 4, ranking: { lista: "top30", puesto: 18, nivel: "Muy buena", nombre: "Holistic Points sin fricción", porque: "Saca la carga manual del programa que ya tienen" } },
  { id: "fidelizacion-3", codigo: "11.3", nicho: "fidelizacion", n: 3, nombre: "Niveles de socio", descripcion: "Semilla, Planta, Cosecha: beneficios que crecen con la antigüedad y la participación.", estrella: false, ruta: "/fidelizacion", etapa: 1 },
  { id: "fidelizacion-4", codigo: "11.4", nicho: "fidelizacion", n: 4, nombre: "Pasaporte de sabores", descripcion: "Una colección visual de las genéticas que el socio probó, con insignias al completar familias (cítricas, terrosas, dulces).", estrella: false, ruta: "/fidelizacion", etapa: 1 },
  { id: "fidelizacion-5", codigo: "11.5", nicho: "fidelizacion", n: 5, nombre: "Resumen anual personal", descripcion: "Cada diciembre el socio recibe su \"año en el club\": flores favoritas, talleres, puntos, en formato lindo para compartir.", estrella: false, ruta: "/fidelizacion", etapa: 4, ranking: { lista: "top30", puesto: 30, nivel: "Buena", nombre: "Resumen anual personal", porque: "Contenido lindo que los socios comparten" } },
  { id: "fidelizacion-6", codigo: "11.6", nicho: "fidelizacion", n: 6, nombre: "Votación de la próxima genética", descripcion: "Los socios votan qué nueva genética sembrar; el club cultiva la ganadora.", estrella: false, ruta: "/fidelizacion", etapa: 1, ranking: { lista: "top30", puesto: 25, nivel: "Buena", nombre: "Votación de la próxima genética", porque: "Los socios sienten el club como propio" } },
  { id: "fidelizacion-7", codigo: "11.7", nicho: "fidelizacion", n: 7, nombre: "Regalo de cumpleaños", descripcion: "Un beneficio automático el día del cumple del socio.", estrella: false, ruta: "/fidelizacion", etapa: 1 },
  { id: "fidelizacion-8", codigo: "11.8", nicho: "fidelizacion", n: 8, nombre: "Detección de socios que se alejan", descripcion: "Si un socio deja de retirar o de pagar, el sistema avisa y sugiere un mensaje para reconectar.", estrella: false, ruta: "/fidelizacion", etapa: 4 },
  { id: "fidelizacion-9", codigo: "11.9", nicho: "fidelizacion", n: 9, nombre: "Beneficios con aliados", descripcion: "Descuentos en comercios amigos (médicos, terapeutas, gastronomía) que se muestran en la app.", estrella: false, ruta: "/fidelizacion", etapa: 1 },
  { id: "fidelizacion-10", codigo: "11.10", nicho: "fidelizacion", n: 10, nombre: "Muro de la comunidad", descripcion: "Fotos de cultivos caseros, recetas y experiencias, moderado por el club.", estrella: false, ruta: "/fidelizacion", etapa: 4 },
  // Datos e IA
  { id: "datos-1", codigo: "12.1", nicho: "datos", n: 1, nombre: "Planificador de siembra por demanda", descripcion: "Cruza lo que retiran los socios con el ciclo de cada genética y dice qué sembrar y cuánto para no quedarse sin stock dentro de 3 meses.", estrella: true, ruta: "/cosechas", etapa: 4, ranking: { lista: "top30", puesto: 2, nivel: "Excelente", nombre: "Planificador de siembra por demanda", porque: "Evita quedarse sin la flor que más piden y sembrar de más" } },
  { id: "datos-2", codigo: "12.2", nicho: "datos", n: 2, nombre: "Asistente de la directiva", descripcion: "Preguntar por chat o WhatsApp \"¿quiénes deben la cuota?\" o \"¿cuánto cosechamos de Gorilla este año?\" y recibir la respuesta al instante.", estrella: false, ruta: "/asistente", etapa: 4, ranking: { lista: "top30", puesto: 11, nivel: "Muy buena", nombre: "Asistente de la directiva", porque: "Respuestas al instante sin abrir planillas" } },
  { id: "datos-3", codigo: "12.3", nicho: "datos", n: 3, nombre: "Predicción de rendimiento", descripcion: "Estima los gramos que va a dar cada sala según genética, clima y ciclos anteriores.", estrella: false, ruta: "/cosechas", etapa: 4 },
  { id: "datos-4", codigo: "12.4", nicho: "datos", n: 4, nombre: "Detección de anomalías", descripcion: "Avisa si algo se sale del patrón: un consumo de luz raro, un socio con retiros extraños, una merma alta.", estrella: false, ruta: "/cosechas", etapa: 4 },
  { id: "datos-5", codigo: "12.5", nicho: "datos", n: 5, nombre: "Informe semanal en lenguaje simple", descripcion: "Cada lunes llega un resumen escrito: qué pasó, qué mejoró, qué revisar.", estrella: false, ruta: "/cosechas", etapa: 4 },
  { id: "datos-6", codigo: "12.6", nicho: "datos", n: 6, nombre: "Tablero de indicadores en la TV", descripcion: "Los números clave del club en una pantalla grande en la oficina, actualizados en vivo.", estrella: false, ruta: "/tv", etapa: 4 },
  { id: "datos-7", codigo: "12.7", nicho: "datos", n: 7, nombre: "Simulador \"qué pasa si\"", descripcion: "¿Qué pasa si sumamos 50 socios? ¿Y si agregamos una sala? Muestra el impacto en stock, costos y cuota.", estrella: false, ruta: "/cosechas", etapa: 4 },
  { id: "datos-8", codigo: "12.8", nicho: "datos", n: 8, nombre: "Clustering de socios", descripcion: "Agrupa socios por perfil de consumo y objetivo para diseñar genéticas y beneficios a medida.", estrella: false, ruta: "/cosechas", etapa: 4 },
  { id: "datos-9", codigo: "12.9", nicho: "datos", n: 9, nombre: "IA que aprende del cultivo", descripcion: "Con cada ciclo ajusta las recomendaciones de clima y nutrición que mejor rinden en sus salas.", estrella: false, ruta: "/cosechas", etapa: 4 },
  { id: "datos-10", codigo: "12.10", nicho: "datos", n: 10, nombre: "Datos anonimizados para investigación", descripcion: "Con consentimiento, el club puede compartir estadísticas sin nombres con universidades o médicos.", estrella: false, ruta: "/cosechas", etapa: 4 },
  // Equipo
  { id: "equipo-1", codigo: "13.1", nicho: "equipo", n: 1, nombre: "Tareas del día en el celular", descripcion: "Cada persona abre la app y ve solo sus tareas de hoy, ordenadas por sala, con un botón para marcarlas hechas con foto.", estrella: true, ruta: "/equipo", etapa: 2, ranking: { lista: "top30", puesto: 21, nivel: "Buena", nombre: "Tareas del día en el celular", porque: "Ordena el trabajo diario del equipo" } },
  { id: "equipo-2", codigo: "13.2", nicho: "equipo", n: 2, nombre: "Roles y permisos finos", descripcion: "Presidencia, cultivo, dispensa y tesorería ven y tocan solo lo suyo; los cambios sensibles piden doble aprobación.", estrella: false, ruta: "/equipo", etapa: 1 },
  { id: "equipo-3", codigo: "13.3", nicho: "equipo", n: 3, nombre: "Fichaje con QR", descripcion: "Entrada y salida escaneando un QR en la sede, con registro de horas.", estrella: false, ruta: "/equipo", etapa: 1 },
  { id: "equipo-4", codigo: "13.4", nicho: "equipo", n: 4, nombre: "Turnos y guardias", descripcion: "Calendario de quién está de guardia cada día para las alarmas de las salas.", estrella: false, ruta: "/equipo", etapa: 3 },
  { id: "equipo-5", codigo: "13.5", nicho: "equipo", n: 5, nombre: "Manuales vivos", descripcion: "Procedimientos con fotos y videos cortos (cómo trasplantar, cómo envasar) que se abren desde la tarea misma.", estrella: false, ruta: "/equipo", etapa: 2 },
  { id: "equipo-6", codigo: "13.6", nicho: "equipo", n: 6, nombre: "Onboarding de voluntarios", descripcion: "Un recorrido guiado en la app para que alguien nuevo aprenda el sistema en una tarde.", estrella: false, ruta: "/equipo", etapa: 1 },
  { id: "equipo-7", codigo: "13.7", nicho: "equipo", n: 7, nombre: "Registro de quién hizo qué", descripcion: "Cada acción queda firmada con nombre y hora, sin culpas pero con claridad.", estrella: false, ruta: "/equipo", etapa: 1 },
  { id: "equipo-8", codigo: "13.8", nicho: "equipo", n: 8, nombre: "Reconocimientos", descripcion: "El sistema destaca quién completó más tareas o tuvo mejores resultados en su sala.", estrella: false, ruta: "/equipo", etapa: 2 },
  { id: "equipo-9", codigo: "13.9", nicho: "equipo", n: 9, nombre: "Comunicación interna por tarea", descripcion: "Comentarios y fotos dentro de cada tarea en vez de grupos de WhatsApp desordenados.", estrella: false, ruta: "/equipo", etapa: 2 },
  { id: "equipo-10", codigo: "13.10", nicho: "equipo", n: 10, nombre: "Delegación temporal", descripcion: "Si alguien se va de vacaciones, pasa sus permisos a otra persona por un período definido.", estrella: false, ruta: "/equipo", etapa: 1 },
  // Seguridad
  { id: "seguridad-1", codigo: "14.1", nicho: "seguridad", n: 1, nombre: "Accesos con credencial a cada sala", descripcion: "Cerraduras inteligentes que abren con el celular o una tarjeta; el sistema registra quién entró a qué sala y cuándo.", estrella: true, ruta: "/seguridad", etapa: 3, ranking: { lista: "top30", puesto: 27, nivel: "Buena", nombre: "Accesos con credencial a cada sala", porque: "Saben siempre quién entró a cada sala" } },
  { id: "seguridad-2", codigo: "14.2", nicho: "seguridad", n: 2, nombre: "Cámaras con eventos", descripcion: "Las cámaras marcan movimiento fuera de horario y lo vinculan con el registro de accesos.", estrella: false, ruta: "/seguridad", etapa: 3 },
  { id: "seguridad-3", codigo: "14.3", nicho: "seguridad", n: 3, nombre: "Bóveda de stock", descripcion: "El depósito de flores tiene acceso restringido y un conteo obligatorio al abrir y cerrar.", estrella: false, ruta: "/seguridad", etapa: 2 },
  { id: "seguridad-4", codigo: "14.4", nicho: "seguridad", n: 4, nombre: "Datos cifrados de punta a punta", descripcion: "La información de salud de los socios está cifrada y solo la ven roles autorizados, como pide la Ley 25.326.", estrella: false, ruta: "/seguridad", etapa: 1 },
  { id: "seguridad-5", codigo: "14.5", nicho: "seguridad", n: 5, nombre: "Ingreso con doble factor", descripcion: "Todo usuario del panel entra con contraseña y un código en el celular.", estrella: false, ruta: "/seguridad", etapa: 1 },
  { id: "seguridad-6", codigo: "14.6", nicho: "seguridad", n: 6, nombre: "Botón de pánico", descripcion: "Un botón en la app del equipo que avisa a la directiva y al servicio de seguridad con la ubicación.", estrella: false, ruta: "/seguridad", etapa: 1 },
  { id: "seguridad-7", codigo: "14.7", nicho: "seguridad", n: 7, nombre: "Backups automáticos", descripcion: "Copias diarias cifradas en dos lugares distintos, con prueba de restauración mensual.", estrella: false, ruta: "/seguridad", etapa: 1 },
  { id: "seguridad-8", codigo: "14.8", nicho: "seguridad", n: 8, nombre: "Auditoría de movimientos sensibles", descripcion: "Cambios de stock, anulaciones o ediciones de socios generan una alerta a la directiva.", estrella: false, ruta: "/seguridad", etapa: 1 },
  { id: "seguridad-9", codigo: "14.9", nicho: "seguridad", n: 9, nombre: "Modo invitado para visitas", descripcion: "Inspectores o visitantes reciben un acceso temporal que expira solo.", estrella: false, ruta: "/seguridad", etapa: 1 },
  { id: "seguridad-10", codigo: "14.10", nicho: "seguridad", n: 10, nombre: "Detección de fraude", descripcion: "La IA marca patrones raros: un carnet usado en dos lugares, retiros a horas extrañas o un operador con muchas anulaciones.", estrella: false, ruta: "/seguridad", etapa: 4, ranking: { lista: "top30", puesto: 29, nivel: "Buena", nombre: "Detección de fraude", porque: "Protege el stock y el cupo de cada socio" } },
  // Educación y comunidad
  { id: "educacion-1", codigo: "15.1", nicho: "educacion", n: 1, nombre: "Academia Holistic", descripcion: "Cursos cortos en video (cultivo inicial, nutrición, cosecha y curado) con certificado, gratis para socios y pagos para el público.", estrella: true, ruta: "/academia", etapa: 4, ranking: { lista: "top30", puesto: 26, nivel: "Buena", nombre: "Academia Holistic", porque: "Suma valor y una fuente de ingresos extra" } },
  { id: "educacion-2", codigo: "15.2", nicho: "educacion", n: 2, nombre: "Talleres con inscripción y cupo", descripcion: "Calendario de talleres presenciales con reserva, recordatorio y lista de asistencia por QR.", estrella: false, ruta: "/academia", etapa: 1 },
  { id: "educacion-3", codigo: "15.3", nicho: "educacion", n: 3, nombre: "Mentoría de cultivo en casa", descripcion: "El socio carga su cultivo casero y recibe seguimiento semanal del equipo agronómico desde la app.", estrella: false, ruta: "/academia", etapa: 4 },
  { id: "educacion-4", codigo: "15.4", nicho: "educacion", n: 4, nombre: "Biblioteca de genéticas", descripcion: "Fichas de cada genética con historia, perfil, fotos y opiniones de socios.", estrella: false, ruta: "/academia", etapa: 2 },
  { id: "educacion-5", codigo: "15.5", nicho: "educacion", n: 5, nombre: "Preguntas frecuentes que aprenden", descripcion: "Las dudas que más llegan por WhatsApp se convierten automáticamente en artículos.", estrella: false, ruta: "/academia", etapa: 4 },
  { id: "educacion-6", codigo: "15.6", nicho: "educacion", n: 6, nombre: "Eventos con entrada digital", descripcion: "Copas, ferias o encuentros con entrada QR, cupo y venta anticipada.", estrella: false, ruta: "/academia", etapa: 1 },
  { id: "educacion-7", codigo: "15.7", nicho: "educacion", n: 7, nombre: "Foro moderado", descripcion: "Un espacio para que los socios compartan dudas y experiencias, con moderación del club.", estrella: false, ruta: "/academia", etapa: 4 },
  { id: "educacion-8", codigo: "15.8", nicho: "educacion", n: 8, nombre: "Contenido para redes listo", descripcion: "La IA convierte fotos de cosechas y talleres en posteos con la estética de Holistic.", estrella: false, ruta: "/academia", etapa: 4 },
  { id: "educacion-9", codigo: "15.9", nicho: "educacion", n: 9, nombre: "Programa de embajadores", descripcion: "Socios con experiencia ayudan a nuevos y suman beneficios.", estrella: false, ruta: "/academia", etapa: 4 },
  { id: "educacion-10", codigo: "15.10", nicho: "educacion", n: 10, nombre: "Charlas con profesionales", descripcion: "Ciclo de charlas con médicos, abogados y agrónomos, grabadas y disponibles en la app.", estrella: false, ruta: "/academia", etapa: 4 },
  // Salud
  { id: "salud-1", codigo: "16.1", nicho: "salud", n: 1, nombre: "Diario de bienestar", descripcion: "El socio registra en segundos cómo dormió, su dolor o su ánimo después de usar cada flor; con el tiempo ve qué le funciona mejor.", estrella: true, ruta: "/salud", etapa: 1, ranking: { lista: "top30", puesto: 13, nivel: "Muy buena", nombre: "Diario de bienestar", porque: "Datos propios del club sobre qué le sirve a cada perfil" } },
  { id: "salud-2", codigo: "16.2", nicho: "salud", n: 2, nombre: "Informe para el médico", descripcion: "Con un clic el socio genera un PDF con su historial de genéticas y su diario, para llevar a la consulta.", estrella: false, ruta: "/salud", etapa: 1, ranking: { lista: "top30", puesto: 28, nivel: "Buena", nombre: "Informe para el médico", porque: "Acerca el club a los profesionales de la salud" } },
  { id: "salud-3", codigo: "16.3", nicho: "salud", n: 3, nombre: "Red de médicos aliados", descripcion: "Directorio de profesionales que trabajan con cannabis medicinal, con turnos desde la app.", estrella: false, ruta: "/salud", etapa: 1 },
  { id: "salud-4", codigo: "16.4", nicho: "salud", n: 4, nombre: "Recordatorios de uso", descripcion: "Si el socio lo pide, la app le recuerda horarios y dosis indicados por su médico.", estrella: false, ruta: "/salud", etapa: 1 },
  { id: "salud-5", codigo: "16.5", nicho: "salud", n: 5, nombre: "Alertas de interacciones", descripcion: "El socio carga su medicación y la app le sugiere consultar con su médico si hay combinaciones a revisar; siempre como aviso, nunca como diagnóstico.", estrella: false, ruta: "/salud", etapa: 4 },
  { id: "salud-6", codigo: "16.6", nicho: "salud", n: 6, nombre: "Perfil por objetivo terapéutico", descripcion: "Genéticas agrupadas por lo que buscan los socios (descanso, dolor, apetito), según datos propios del club.", estrella: false, ruta: "/salud", etapa: 4 },
  { id: "salud-7", codigo: "16.7", nicho: "salud", n: 7, nombre: "Acompañamiento a principiantes", descripcion: "Guía paso a paso para quien empieza: cómo dosificar con cuidado y qué observar.", estrella: false, ruta: "/salud", etapa: 1 },
  { id: "salud-8", codigo: "16.8", nicho: "salud", n: 8, nombre: "Consentimiento y privacidad", descripcion: "El socio decide qué datos de salud comparte y con quién, y puede borrarlos cuando quiera.", estrella: false, ruta: "/salud", etapa: 1 },
  { id: "salud-9", codigo: "16.9", nicho: "salud", n: 9, nombre: "Estadísticas anónimas del club", descripcion: "Con consentimiento, el club puede mostrar qué objetivos mejoran más con qué perfiles, sin datos personales.", estrella: false, ruta: "/salud", etapa: 4 },
  { id: "salud-10", codigo: "16.10", nicho: "salud", n: 10, nombre: "Puente con investigación", descripcion: "Base de datos lista para colaborar con universidades o estudios clínicos, cumpliendo la normativa.", estrella: false, ruta: "/salud", etapa: 4 },
  // Fertilizantes · Comercialización
  { id: "fert-com-1", codigo: "F1.1", nicho: "fert-com", n: 1, nombre: "Ensayos lado a lado documentados", descripcion: "Salas o carpas gemelas, misma genética y mismo clima: una con Holistic y otra con una marca genérica. Se registra todo con sensores, fotos diarias y pesaje final. Esos datos reales alimentan el comparador 3D y respaldan cada afirmación de venta.", estrella: true, ruta: "/fertilizantes", etapa: "marca", ranking: { lista: "top15", puesto: 1, nivel: "Excelente", nombre: "Ensayos lado a lado documentados", porque: "Convierten la promesa en datos reales y alimentan el comparador 3D" } },
  { id: "fert-com-2", codigo: "F1.2", nicho: "fert-com", n: 2, nombre: "Comparador 3D en la web y en el local", descripcion: "La herramienta interactiva que muestra la planta Holistic contra la genérica semana a semana, usada como gancho en la web, en ferias y en una tablet del mostrador.", estrella: false, ruta: "/fertilizantes", etapa: "marca", ranking: { lista: "top15", puesto: 2, nivel: "Excelente", nombre: "Comparador 3D en la web y el local", porque: "Muestra la diferencia en segundos, sin explicaciones" } },
  { id: "fert-com-3", codigo: "F1.3", nicho: "fert-com", n: 3, nombre: "Plan de cultivo personalizado gratis", descripcion: "El cliente carga qué cultiva (auto, fotoperiódica, exterior, hidro) y recibe un calendario semana a semana con qué producto Holistic usar y cuánto. Al final, el carrito armado.", estrella: false, ruta: "/growshop", etapa: "marca", ranking: { lista: "top15", puesto: 5, nivel: "Excelente", nombre: "Plan de cultivo personalizado gratis", porque: "Ayuda al cliente y termina en un carrito armado" } },
  { id: "fert-com-4", codigo: "F1.4", nicho: "fert-com", n: 4, nombre: "Suscripción por ciclo", descripcion: "El cliente paga un abono y recibe en su casa los productos de cada etapa justo cuando los necesita, con 10 a 15% de descuento.", estrella: false, ruta: "/growshop", etapa: "marca", ranking: { lista: "top15", puesto: 4, nivel: "Excelente", nombre: "Suscripción por ciclo", porque: "Ingresos recurrentes y clientes que no se van a otra marca" } },
  { id: "fert-com-5", codigo: "F1.5", nicho: "fert-com", n: 5, nombre: "Kits de inicio por perfil", descripcion: "\"Primer cultivo\", \"Indoor pro\", \"Exterior\": cajas con la línea completa, guía impresa y QR al plan digital.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-com-6", codigo: "F1.6", nicho: "fert-com", n: 6, nombre: "Programa de growshops aliados", descripcion: "Portal mayorista con precios por volumen, material de punto de venta, capacitación y ranking de los locales que más venden.", estrella: false, ruta: "/fertilizantes", etapa: "marca", ranking: { lista: "top15", puesto: 6, nivel: "Muy buena", nombre: "Programa de growshops aliados", porque: "Multiplica los puntos de venta sin abrir locales" } },
  { id: "fert-com-7", codigo: "F1.7", nicho: "fert-com", n: 7, nombre: "Embajadores cultivadores", descripcion: "Cultivadores reconocidos documentan un ciclo completo con Holistic en redes; ganan comisión por código de descuento.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-com-8", codigo: "F1.8", nicho: "fert-com", n: 8, nombre: "Garantía de resultado", descripcion: "\"Si seguís el plan y no ves diferencia, te devolvemos el dinero\", con condiciones claras. Transmite confianza en el producto.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-com-9", codigo: "F1.9", nicho: "fert-com", n: 9, nombre: "Copa Holistic", descripcion: "Competencia anual de cultivo con productos Holistic, con categorías por línea y premios en productos y equipamiento.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-com-10", codigo: "F1.10", nicho: "fert-com", n: 10, nombre: "Precio por litro de solución", descripcion: "Comunicar cuánto cuesta nutrir un litro o una planta por semana, en vez del precio del envase. Muestra el rendimiento real, sobre todo de la Línea Pro en polvo.", estrella: false, ruta: "/fertilizantes", etapa: "marca", ranking: { lista: "top15", puesto: 9, nivel: "Muy buena", nombre: "Precio por litro de solución", porque: "Muestra que Holistic rinde más de lo que parece" } },
  { id: "fert-com-11", codigo: "F1.11", nicho: "fert-com", n: 11, nombre: "Muestras en cada compra del club", descripcion: "Los socios del club reciben un sobre de 25 g de Línea Pro para probar en su cultivo casero.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-com-12", codigo: "F1.12", nicho: "fert-com", n: 12, nombre: "Contenido de \"un ciclo en vivo\"", descripcion: "Una carpa transmitida en redes de semilla a cosecha, con datos de sensores visibles.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-com-13", codigo: "F1.13", nicho: "fert-com", n: 13, nombre: "Venta B2B a clubes y cultivadores solidarios", descripcion: "Paquetes por volumen para otras ONG, con plan de nutrición y seguimiento agronómico incluido.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-com-14", codigo: "F1.14", nicho: "fert-com", n: 14, nombre: "Etiqueta con QR a la guía", descripcion: "Cada envase lleva un QR a la guía de dosis, el plan de cultivo y el asistente por WhatsApp.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-com-15", codigo: "F1.15", nicho: "fert-com", n: 15, nombre: "Remarketing por etapa", descripcion: "Si alguien compró Vegetativo, a las 4 semanas recibe la oferta de Preflora y Flora.", estrella: false, ruta: "/fertilizantes", etapa: "marca", ranking: { lista: "top15", puesto: 10, nivel: "Muy buena", nombre: "Remarketing por etapa", porque: "Vende la etapa siguiente justo cuando el cliente la necesita" } },
  // Fertilizantes · Infraestructura
  { id: "fert-inf-1", codigo: "F2.1", nicho: "fert-inf", n: 1, nombre: "Centro de ensayos Holistic", descripcion: "Un espacio con carpas gemelas monitoreadas donde se prueban formulaciones nuevas y se generan los datos comparativos para vender. Puede funcionar en las salas del club.", estrella: true, ruta: "/fertilizantes", etapa: "marca", ranking: { lista: "top15", puesto: 7, nivel: "Muy buena", nombre: "Centro de ensayos Holistic", porque: "Base técnica para mejorar fórmulas y respaldar la venta" } },
  { id: "fert-inf-2", codigo: "F2.2", nicho: "fert-inf", n: 2, nombre: "Laboratorio de control de calidad por lote", descripcion: "Cada partida de fertilizante se mide (NPK, pH, conductividad, solubilidad) y el resultado queda vinculado al QR del envase.", estrella: false, ruta: "/fertilizantes", etapa: "marca", ranking: { lista: "top15", puesto: 8, nivel: "Muy buena", nombre: "Control de calidad por lote", porque: "Cada envase demuestra lo que promete" } },
  { id: "fert-inf-3", codigo: "F2.3", nicho: "fert-inf", n: 3, nombre: "Dosificador inteligente Holistic", descripcion: "Un equipo para cultivadores grandes que mezcla la solución exacta de la semana con las líneas Holistic, conectado a la app.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-inf-4", codigo: "F2.4", nicho: "fert-inf", n: 4, nombre: "Planta de fraccionamiento semiautomática", descripcion: "Envasado y etiquetado con balanza conectada para los formatos de 25 g a 1 kg y de 250 ml a 20 L, con registro de lote automático.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-inf-5", codigo: "F2.5", nicho: "fert-inf", n: 5, nombre: "ERP de producción", descripcion: "Control de materias primas, fórmulas, órdenes de producción y costos por envase, integrado con el stock de venta.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-inf-6", codigo: "F2.6", nicho: "fert-inf", n: 6, nombre: "Formatos a granel para profesionales", descripcion: "Bidones de 20 L y bolsas de 5 a 25 kg de Línea Pro para clubes y cultivadores grandes, con bomba dosificadora.", estrella: false, ruta: "/fertilizantes", etapa: "marca", ranking: { lista: "top15", puesto: 13, nivel: "Buena", nombre: "Formatos a granel", porque: "Abre el mercado de clubes y cultivadores grandes" } },
  { id: "fert-inf-7", codigo: "F2.7", nicho: "fert-inf", n: 7, nombre: "Recarga de envases", descripcion: "Estaciones de recarga en growshops aliados para los líquidos (Elite y Race), más barato y con menos plástico.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-inf-8", codigo: "F2.8", nicho: "fert-inf", n: 8, nombre: "App del agrónomo", descripcion: "Herramienta para el equipo técnico: ve el cultivo y el historial de compras de cada cliente antes de asesorar.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-inf-9", codigo: "F2.9", nicho: "fert-inf", n: 9, nombre: "Registro y habilitaciones al día", descripcion: "Seguimiento de las inscripciones de cada producto ante SENASA y sus vencimientos, con alertas.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-inf-10", codigo: "F2.10", nicho: "fert-inf", n: 10, nombre: "Banco de fórmulas versionado", descripcion: "Cada cambio de fórmula queda documentado con fecha, motivo y resultados de ensayo.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-inf-11", codigo: "F2.11", nicho: "fert-inf", n: 11, nombre: "Sensores en depósito", descripcion: "Temperatura y humedad del almacén monitoreadas para cuidar la vida útil (5 a 25 °C según su ficha).", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-inf-12", codigo: "F2.12", nicho: "fert-inf", n: 12, nombre: "Integración con controladores de terceros", descripcion: "Que los controladores de riego más usados en Argentina tengan las recetas Holistic precargadas.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-inf-13", codigo: "F2.13", nicho: "fert-inf", n: 13, nombre: "API para growshops", descripcion: "Los locales aliados ven stock y precio Holistic en tiempo real desde su propio sistema o tienda online.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  { id: "fert-inf-14", codigo: "F2.14", nicho: "fert-inf", n: 14, nombre: "Investigación con universidades", descripcion: "Convenios con facultades de agronomía para ensayos independientes que validen los resultados.", estrella: false, ruta: "/fertilizantes", etapa: "marca", ranking: { lista: "top15", puesto: 15, nivel: "Buena", nombre: "Investigación con universidades", porque: "Prestigio y validación independiente a largo plazo" } },
  { id: "fert-inf-15", codigo: "F2.15", nicho: "fert-inf", n: 15, nombre: "Línea de producción escalable", descripcion: "Planificar la capacidad para duplicar producción sin frenar ventas si el comparador y el canal mayorista funcionan.", estrella: false, ruta: "/fertilizantes", etapa: "marca" },
  // Fertilizantes · Logística
  { id: "fert-log-1", codigo: "F3.1", nicho: "fert-log", n: 1, nombre: "Reposición automática a growshops", descripcion: "El sistema mira las ventas de cada local aliado y le propone el pedido antes de que se quede sin stock; el local solo confirma.", estrella: true, ruta: "/logistica", etapa: "marca", ranking: { lista: "top15", puesto: 3, nivel: "Excelente", nombre: "Reposición automática a growshops", porque: "Los locales nunca se quedan sin Holistic en la góndola" } },
  { id: "fert-log-2", codigo: "F3.2", nicho: "fert-log", n: 2, nombre: "Envío en el día en AMBA", descripcion: "Con un depósito o punto de despacho bien ubicado, entrega en el día para pedidos antes de las 13 h, sumado al envío en 24 h al resto del país.", estrella: false, ruta: "/logistica", etapa: "marca", ranking: { lista: "top15", puesto: 14, nivel: "Buena", nombre: "Envío en el día en AMBA", porque: "Diferencial frente a marcas que tardan días" } },
  { id: "fert-log-3", codigo: "F3.3", nicho: "fert-log", n: 3, nombre: "Puntos de retiro", descripcion: "Los growshops aliados funcionan como punto de retiro de compras online, y el cliente pasa por el local.", estrella: false, ruta: "/logistica", etapa: "marca", ranking: { lista: "top15", puesto: 11, nivel: "Buena", nombre: "Puntos de retiro en growshops", porque: "Menos costo de envío y más visitas a los aliados" } },
  { id: "fert-log-4", codigo: "F3.4", nicho: "fert-log", n: 4, nombre: "Mini depósitos regionales", descripcion: "Stock en 3 o 4 ciudades clave (Córdoba, Rosario, Mendoza) para bajar costos y tiempos de envío.", estrella: false, ruta: "/logistica", etapa: "marca" },
  { id: "fert-log-5", codigo: "F3.5", nicho: "fert-log", n: 5, nombre: "Ruteo inteligente", descripcion: "Las entregas propias se ordenan solas por zona y horario para hacer menos kilómetros.", estrella: false, ruta: "/logistica", etapa: "marca" },
  { id: "fert-log-6", codigo: "F3.6", nicho: "fert-log", n: 6, nombre: "Seguimiento en vivo por WhatsApp", descripcion: "El cliente recibe el estado del envío y la hora estimada sin preguntar.", estrella: false, ruta: "/logistica", etapa: "marca" },
  { id: "fert-log-7", codigo: "F3.7", nicho: "fert-log", n: 7, nombre: "Envíos programados de la suscripción", descripcion: "Las cajas de cada etapa salen solas en la fecha justa del ciclo del cliente.", estrella: false, ruta: "/logistica", etapa: "marca" },
  { id: "fert-log-8", codigo: "F3.8", nicho: "fert-log", n: 8, nombre: "Packaging que protege y vende", descripcion: "Cajas con la estética de la marca, separadores para que no se rompan los envases y un QR al plan de cultivo.", estrella: false, ruta: "/logistica", etapa: "marca" },
  { id: "fert-log-9", codigo: "F3.9", nicho: "fert-log", n: 9, nombre: "Integración con varios correos", descripcion: "Andreani, OCA, Correo Argentino y mensajerías en una sola pantalla; el sistema elige el más barato o rápido para cada destino.", estrella: false, ruta: "/logistica", etapa: "marca" },
  { id: "fert-log-10", codigo: "F3.10", nicho: "fert-log", n: 10, nombre: "Control de vencimientos FIFO", descripcion: "El depósito despacha primero lo que vence antes, y avisa qué lotes conviene promocionar.", estrella: false, ruta: "/logistica", etapa: "marca" },
  { id: "fert-log-11", codigo: "F3.11", nicho: "fert-log", n: 11, nombre: "Logística inversa de envases", descripcion: "Retiro de envases vacíos para reciclar o recargar, con puntos Holistic como premio.", estrella: false, ruta: "/logistica", etapa: "marca" },
  { id: "fert-log-12", codigo: "F3.12", nicho: "fert-log", n: 12, nombre: "Previsión de demanda por temporada", descripcion: "El sistema anticipa los picos (siembra de exterior en primavera) y avisa cuánto producir y stockear.", estrella: false, ruta: "/logistica", etapa: "marca", ranking: { lista: "top15", puesto: 12, nivel: "Buena", nombre: "Previsión de demanda por temporada", porque: "Evita faltantes en primavera" } },
  { id: "fert-log-13", codigo: "F3.13", nicho: "fert-log", n: 13, nombre: "Pedidos mayoristas por WhatsApp", descripcion: "Un growshop manda \"lo mismo que el mes pasado\" y el asistente arma el pedido.", estrella: false, ruta: "/logistica", etapa: "marca" },
  { id: "fert-log-14", codigo: "F3.14", nicho: "fert-log", n: 14, nombre: "Etiquetas y remitos automáticos", descripcion: "Cada venta genera la etiqueta del correo, el remito y la factura sin tipear nada.", estrella: false, ruta: "/logistica", etapa: "marca" },
  { id: "fert-log-15", codigo: "F3.15", nicho: "fert-log", n: 15, nombre: "Panel logístico", descripcion: "Pedidos pendientes, demoras, costo de envío por zona y reclamos en una sola pantalla.", estrella: false, ruta: "/logistica", etapa: "marca" },
];

export const NICHO_IDEAS = Object.fromEntries(NICHOS_IDEAS.map((n) => [n.id, n])) as Record<NichoIdeaId, NichoIdeas>;

/** Nombre legible del nicho o área ("Fertilizantes · Logística" para las áreas). */
export const nombreNicho = (id: NichoIdeaId) => {
  const n = NICHO_IDEAS[id];
  return n.documento === "fertilizantes" ? `Fertilizantes · ${n.nombre}` : n.nombre;
};

export const ETAPAS_IDEA: { id: EtapaIdea; nombre: string; detalle: string }[] = [
  { id: 1, nombre: "Etapa 1", detalle: "Socios y dispensas" },
  { id: 2, nombre: "Etapa 2", detalle: "Cultivo y stock" },
  { id: 3, nombre: "Etapa 3", detalle: "Clima y riego" },
  { id: 4, nombre: "Etapa 4", detalle: "IA y growshop" },
  { id: "marca", nombre: "Marca Holistic", detalle: "Fertilizantes: comercialización, infraestructura y logística" },
];

export const etapaNombre = (e: EtapaIdea) => {
  const x = ETAPAS_IDEA.find((y) => y.id === e)!;
  return e === "marca" ? x.nombre : `${x.nombre} · ${x.detalle}`;
};

/** Colores del ranking como en el PDF: verde excelente, amarillo muy buena, naranja buena. */
export const NIVEL_COLOR: Record<NivelRanking, string> = {
  Excelente: "#5fd38d",
  "Muy buena": "#f2c25e",
  Buena: "#f0965e",
};

/** Nombre de cada módulo del prototipo, para los links. */
export const MODULOS: Record<string, string> = {
  "/socios": "Socios",
  "/socios/alta": "Alta de socios",
  "/cultivo": "Salas y cultivo",
  "/automatizacion": "Automatización",
  "/trazabilidad": "Trazabilidad",
  "/lote/L-2610-GG": "Pasaporte de lote",
  "/dispensa": "Dispensa",
  "/vitrina": "Vitrina de la sede",
  "/finanzas": "Finanzas",
  "/cumplimiento": "Legal y cumplimiento",
  "/calidad": "Calidad",
  "/growshop": "Growshop",
  "/comunicacion": "Comunicación",
  "/fidelizacion": "Fidelización",
  "/cosechas": "Cosechas y datos",
  "/asistente": "Asistente IA",
  "/tv": "Tablero en la TV",
  "/equipo": "Equipo",
  "/seguridad": "Seguridad",
  "/academia": "Academia y comunidad",
  "/salud": "Salud y bienestar",
  "/fertilizantes": "Fertilizantes",
  "/logistica": "Logística",
};

/** Pantallas que se abren fuera del panel (otra pestaña). */
export const esPantallaSuelta = (ruta: string) => ruta === "/vitrina" || ruta === "/tv" || ruta.startsWith("/lote/") || ruta === "/socio";

export const RANKING_TOP30 = IDEAS.filter((i) => i.ranking?.lista === "top30").sort((a, b) => a.ranking!.puesto - b.ranking!.puesto);
export const RANKING_TOP15 = IDEAS.filter((i) => i.ranking?.lista === "top15").sort((a, b) => a.ranking!.puesto - b.ranking!.puesto);

export const ideasDe = (nicho: NichoIdeaId) => IDEAS.filter((i) => i.nicho === nicho);
export const ideaPorNombre = (nombre: string) => IDEAS.find((i) => i.nombre === nombre);
