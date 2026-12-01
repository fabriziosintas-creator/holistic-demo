# Pendientes: prototipo Holistic (localhost)

> **Para retomar, leé primero `../RETOMAR-HOLISTIC.md`** (resumen de todo al 01/12/2026: dónde está cada cosa,
> cómo publicar, decisiones de diseño vigentes y pendientes). Este archivo es el historial detallado.

Pedido (27/11/2026): "aplicá todo lo que está dentro del zip y dame el localhost del proyecto".
Zip: `club canabico/Holistic-propuesta (1).zip` = propuesta + 160 ideas (16 nichos) + 45 ideas de fertilizantes.

## Cómo levantarlo
- Doble clic en `../Iniciar demo Holistic.bat` (versión de producción, rápida) → http://localhost:3000
- Desde el celular en la misma Wi-Fi: http://192.168.1.43:3000
- Para desarrollar: `npm run dev`. Después de cambiar código: `npm run build` (el .bat usa el último build).

## Código en GitHub
- Repo privado: https://github.com/fabriziosintas-creator/holistic-demo (rama main).
- Para subir cambios: `git add -A && git commit -m "..." && git push`. Para publicarlos: `npx vercel deploy --prod`.

## Versión publicada (servidor de prueba)
- https://holistic-demo-kappa.vercel.app (Vercel, equipo "yunque2", proyecto holistic-demo).
- Pide contraseña (variable DEMO_PASSWORD en Vercel, solo producción). En la compu local no pide.
- Actualizar después de cambiar código: `npx vercel deploy --prod` desde esta carpeta.
- Cambiar la contraseña: `npx vercel env rm DEMO_PASSWORD production` + `npx vercel env add DEMO_PASSWORD production` y volver a desplegar.
- No se indexa en buscadores (robots.txt + meta noindex).

## Estado: TERMINADO (28/11/2026)
- Tanda 0 (base): datos, store, UI, menú con roles, Inicio. Hecha.
- Tanda 1 (6 agentes en paralelo): 26 rutas, las 205 ideas presentes con su etiqueta. Hecha.
- Tanda 2 (integración): tsc y eslint limpios en todo el proyecto, build de producción OK (28 páginas),
  barrido de 26 rutas x escritorio y celular (375 px) sin excepciones, errores de consola, hidratación
  ni desbordes. Sincronización entre pestañas probada (pagar cuota en la app del socio baja los
  deudores en el panel sin recargar). Hecha.

## Rutas
Panel: / · /asistente · /ideas · /socios · /socios/alta · /dispensa · /fidelizacion · /salud · /comunicacion ·
/cultivo · /automatizacion · /cosechas · /calidad · /trazabilidad · /finanzas · /cumplimiento · /equipo ·
/seguridad · /academia · /growshop · /fertilizantes · /logistica
Pantallas: /socio · /sumate · /vitrina · /tv · /lote/L-2610-GG · /comparador

## Antes de mostrarlo a Holistic
- Reemplazar dosis y precios de ejemplo (`src/lib/data.ts`: PRODUCTOS y dosisEtapa) por la tabla oficial.
  Con los precios de ejemplo la Línea Pro sale la más cara por litro.
- El comparador 3D y el ensayo E-2611 son ilustrativos: publicar solo con ensayos reales.

## Sumate a Holistic (01/12/2026) — primera versión, "arranquemos así y luego vemos"
- Pantalla nueva `/sumate` (menú Pantallas → "Sumate a Holistic", se abre aparte como la app del socio; también
  desde Socios → Lista de espera). Celular con "Lo que recibe Holistic" al costado, que se llena en vivo.
- Preguntas (cambian según la primera respuesta): cómo se suma (club, cultivar yo, cultivar para otros,
  growshop) · REPROCANN (estado, modalidad y vencimiento) · edad y zona · experiencia · cultivo (lugar, m²,
  plantas, sustrato) · fertilizantes (marca, línea Holistic, qué bidón compra y cada cuánto → litros por mes).
  Growshop: edad y zona + local (si ya vende Holistic y unidades por mes). Club sin cultivo: termina en experiencia.
- Perfil al final: línea sugerida con el motivo, consumo por mes según la tabla y lo que compra, aviso de
  recompra, kit para un ciclo (al carrito del growshop), "Cómo seguís" y guardar con nombre y WhatsApp.
- Lógica y opciones en `src/lib/data/sumate.ts`. Usa las dosis, precios y tramos de ejemplo.
- Falta / para charlar: que las respuestas lleguen al panel (lista de espera, CRM); preguntas para después
  (luz, riego y controlador, dónde compra, para qué lo usa, quién lo recomendó).

## Inicio simplificado (01/12/2026) — `../REFORMA-inicio-simplificado.md`
- De 10 bloques a 6: saludo compacto (sin reloj ni pastillas; "Lo urgente está primero: empezá por …" sale
  del primer aviso amarillo o rojo) con 3 accesos en fila · 4 KPI (Salas con gráfico de salas en rango, sin
  chips S1-S4) · Necesita atención (4 avisos + "Ver N más") | Retiros de hoy + Lo más elegido en barras ·
  Salas en vivo con encabezado · Informe IA a todo el ancho.
- Movidos, no borrados: "Actividad de las salas" → /cultivo; la dona con "90 días" → /cosechas (#elegidos).
- La pastilla "N salas con alerta" de la barra superior no se muestra en el Inicio.
- No vino `maqueta-inicio.html` (la referencia visual que nombra el md); se aplicó según el texto.
- Visto aparte (no es de esta reforma): en /cosechas a ~1000 px, "Clustering de socios" desborda 8 px.

## Tipos de planta: personajes de cogollo (01/12/2026)
- Página nueva `/tipos` (menú Marca Holistic → "Tipos de planta"): Sativa, Indica, Ruderalis e Híbrida con
  su personaje, la planta, el efecto, el personaje, qué genéticas del club son de ese tipo y "Descargar PNG".
  Datos en `src/lib/data/personajes.ts`.
- El prompt para generar personajes (`../PROMPT-personajes-cepas.md`) es material interno: NO va en la web
  (se había puesto por error y se sacó el 01/12).
- Fuente: `../Personajes-tipos-Holistic.html`. Los SVG del HTML pesaban 2,2 MB
  y su letra necesita Archivo: se pasaron a PNG transparente 840×980 (`public/marca/personajes/`).
- La vitrina de la sede muestra el personaje de cada genética al lado del radar de terpenos.

## Logo 3D en la barra superior (01/12/2026)
- Barra superior: logo HOLISTIC grande y centrado. Es el logo 3D de `../Logo-3D-Holistic-5-variantes.html`
  pasado a componente (`src/components/LogoHolistic3D.tsx`, SVG + CSS, sigue al mouse). Están las 5 variantes;
  en `Shell.tsx` y en `/tv` se elige con `variante=` (resina, tricoma, etapas, brote, bidon, grafito, menta).
  Vigente: **grafito** ("Grafito y menta", elegida por Fabrizio el 01/12: letras plateadas, canto grafito
  como la carcasa del Controlador H y filo menta). El verde con gotas (resina) le resultaba demasiado.
- Usa Archivo itálica expandida (next/font, variable `--font-archivo-it`). Mientras carga la fuente se ve el PNG.
- La barra lateral sigue con el logo plano (PNG).

## Controlador H: panel y plaqueta con el mismo diseño (01/12/2026) — hecho
Guía: `../PROMPT-controlador-H.md`. Referencias: `../plaqueta holistic/` (video del Controlador H y cuadros
clave en `referencias/`). La plaqueta violeta es un prototipo viejo: no se usa como referencia.
- Sistema: el acento del panel es la menta del equipo (#96e4c0); tokens `--h-*` en globals.css; números
  grandes en Inter 300 (KPI, Inicio); interruptores y avisos (toasts) con el estilo de la pantalla del equipo;
  el widget "En vivo" de la barra lateral es la pantalla en chico.
- Componentes en `src/components/controlador/`: ControladorH (réplica con perilla: rueda, arrastre, flechas,
  Enter), pantallas Inicio / Objetivo (arco) / Riego por zonas, AvisoH, ArranqueH, EstadoH (anillo de estado),
  SalasControlador (/cultivo) y FlotaH (/automatizacion, con "Vincular un controlador").
- Datos de ejemplo en `src/lib/data/controlador.ts` (códigos H-0142…, firmware, Wi-Fi, zonas, estación de
  tomas). Nueva acción del store `setObjetivo` (el objetivo fijado con la perilla cambia el rango de la sala).
- En el celular la pantalla de la réplica pasa a 5:4 (en el equipo es 3:2) para que entre legible.
- 01/12: panel del equipo según las láminas de hardware (`../plaqueta holistic/referencias/08` y `09`):
  estación de potencia con 6 tomas (Luz, Riego, Extractor, Intractor, Humedad, Aux), 4 válvulas de 12 V
  (una por zona, en vivo con la pantalla de Riego), sensores Clima / Luz / Sustrato, enlace por cable y
  reloj con pila. Pendiente: confirmar qué mide el conector "Tierra" para sumarlo.
- Growcast (competencia) analizado en el prompt: no tiene pantalla en el equipo (4 LEDs), editor de nodos,
  apunta a agroindustria. Lo que mostramos distinto: misma pantalla en la sala y en el celular, etapa del
  cultivo siempre visible, reglas en castellano que corren en el equipo sin internet.

## VUELTA AL DISEÑO ORIGINAL (01/12/2026) — vigente
Pedido de Fabrizio: "volvé a la idea original aunque parezca hecha con IA, yo después modifico".
Motivo: los rediseños llevaron la estética de la etiqueta Race (autos, banderas, boxes) a todo el
sistema, y el club es de cultivo y salud, no de carreras.
- Se restauró `src/` y `public/` al commit 486b609 (diseño oscuro del 28/11), salvo la intro de
  Fabrizio: `src/components/intro/`, `src/app/(panel)/layout.tsx` y `src/app/api/acceso/route.ts`
  quedan como estaban (la intro se probó encima del diseño original y anda).
- package.json no se tocó: quedan instaladas motion, gsap, R3F, drei y lenis (la intro usa three,
  R3F, gsap y postprocessing).
- Los rediseños de abajo quedan como historial: se pueden recuperar de los commits 30ae8c5
  ("La etiqueta"), c7bf8f2 y d4c8036 ("La etiqueta, con volumen").

## Rediseño completo por zonas (01/12/2026) — DESHECHO, ver arriba
Etapa 1 (sistema, Inicio, acceso) commit c7bf8f2. Etapa 2 (todas las zonas) en el commit siguiente.
- Club: padrón con mini-carnets y ficha que se expande desde la fila (layoutId) · alta como trámite de
  licencia con barra líquida · dispensa como mostrador (láser, balanza, cupo-bidón, bandera roja) ·
  app del socio (carnet-licencia con inclinación, "Tu 2026 en el club" con GSAP + lenis) · fidelización
  como campeonato con medallas propias · salud calma en verde · comunicación con comunicados de carrera.
- Cultivo: gemelo digital 3D por sala (R3F) + relojes de aguja + caja de cambios · automatización como
  circuito que se ilumina · cosechas como tiempos de vuelta · calidad con sello que se estampa ·
  trazabilidad con la ola como hilo y QR por lote.
- Gestión: finanzas (marcador, libro de caja, barras a 15°) · cumplimiento (documentos sellados, simulacro
  con semáforo) · equipo (hoja de boxes, fichaje) · seguridad (plano con luces) · academia (PART 1-4 con
  la palanca) · asistente (radio de boxes) · ideas (grilla de largada).
- Marca: growshop (góndola con bidones reales, carrito-bidón) · logística (mapa de Argentina dibujado) ·
  fertilizantes (palanca PART 1-4 grande + bidón 3D que cambia de etiqueta) · comparador 3D con macetas
  de plástico, HDRI y sombras de contacto.
- Pantallas: vitrina como transmisión de carrera (cortina con la ola, GSAP) · TV como muro de boxes con
  zócalo · pasaporte del lote en claro con el circuito que avanza con el scroll (GSAP + lenis).
- Ajustes del lead en el QA: clase .celda duplicada en equipo (rompía la hoja de boxes), <Html> de drei
  reemplazado en el gemelo (fallaba al desmontar), vueltas en celular, TV, contraste AA (verde #1c7340,
  celeste #1a6d96, rosa #ad3268, warn #845a00), Ola sin desajuste de hidratación, priority→preload
  (Next 16), emojis del diario por caras dibujadas, estrella y menú dibujados.
- Para revisar con datos reales: hay una sola foto macro (tricomas) reusada por genética; vueltas de
  cosecha "ciclo anterior" reconstruidas; envíos "de ejemplo" extra en el mapa de logística; dosis y
  precios de ejemplo.
- La intro del portal (src/components/intro/) la hace Fabrizio en otra sesión: no tocarla.

## Rediseño "La etiqueta, con volumen" (30/11/2026) — DESHECHO el 01/12, ver arriba
Guía completa: `../PROMPT-rediseno-Holistic.md` (leerlo antes de seguir). Suma profundidad, fotos, 3D y movimiento.
- Etapa 1 HECHA (sistema + `/` + `/acceso`), tsc/eslint limpios, barrido de 27 rutas sin errores:
  - Tipografía: Archivo variable (wdth) en cursiva expandida para títulos y números + Plex Mono para
    rótulos y telemetría (reemplaza a SF Pro/Inter, como pide el prompt).
  - globals.css: tokens --tinta, --elite, --luz-* (duotono); grano de plástico y luz cenital; tarjeta
    `.etq` (etiqueta pegada); botones y pestañas con corte a 15°; semáforo de largada en los títulos
    (PageHead); barra lateral con borde en ola y solapa que viaja (motion layoutId); barrido de cuadros
    en cada acción que sale bien (Toasts); clase `.claro` para etiquetas claras en pantallas oscuras.
  - Componentes en src/components/marca2/: Ola, PanelFoto (duotono con filtro SVG), Etiqueta,
    Instrumentos (Odometro, Reloj, Liquido), Bidon3D (R3F). CajaCambios ahora hace el cambio animado.
  - Inicio: etiqueta grande (foto de sala en duotono del color de su etapa | saludo), tablero de
    instrumentos, podio P1-P3, salas con palanca animada.
  - Acceso: bidón 3D (gira cada 4 s y cambia la etiqueta), asfalto en duotono, formulario como etiqueta,
    salida con barrido de cuadros y ola (GSAP). En celular, foto del bidón en vez de 3D. La API de
    acceso acepta JSON. En local no se puede entrar (no hay DEMO_PASSWORD): probar la salida online.
  - Fotos y HDRI con licencia libre en public/marca/fotos y public/marca/hdri; créditos en
    public/marca/fotos/CREDITOS.md; registro en src/lib/fotos.ts (generado con medida y blur).
  - Librerías nuevas: motion, gsap, @gsap/react, @react-three/fiber, @react-three/drei.
- Falta (orden del prompt): Club (socios, dispensa, socio) → Cultivo (cultivo, cosechas, calidad,
  trazabilidad) → Gestión → Marca (growshop, fertilizantes, comparador) → Pantallas (vitrina, tv, lote).
  Componentes pendientes: Carnet (tilt), Circuito (lote), BarridoCuadros grande y Semaforo ya existen.
- Aviso conocido: three avisa "THREE.Clock deprecado" desde @react-three/fiber (es de la librería).

## Rediseño "La etiqueta" (29/11/2026) — DESHECHO el 01/12, ver arriba
Pedido: que no parezca hecho con IA, más de la marca, cada sección con algo propio, sin degradés.
Dirección: el bidón Race. Fondo claro (blanco hueso), barra lateral verde etiqueta, títulos y números
en cursiva pesada, colores planos, banderas de carrera para estados y caja de cambios "PART 1-4" para etapas.
- Hecho: Zona 1 (base en globals.css, barra lateral con pestaña que se une a la página y bandera a
  cuadros, barra superior) y Zona 2 (Inicio: etiqueta con curva, tablero, banderas, clasificación P1-P5,
  salas con caja de cambios). Piezas nuevas en src/components/carrera.tsx (Bandera, CajaCambios).
- Hecho: todos los módulos adaptados a fondo claro (sin rediseño todavía). tsc y eslint limpios, barrido
  de 27 rutas sin errores. Pantallas oscuras a propósito (clase .oscuro): acceso, tv, vitrina, socio,
  lote, comparador.
- Falta, por zonas: 3 Cultivo (caja de cambios, telemetría) · 4 Club (carnet y mostrador) ·
  5 Gestión y calidad (libro y sello) · 6 Marca y comparador (la etiqueta) · 7 Pantallas y login.
- Para revisar con Fabrizio: el carnet ahora es verde etiqueta también en /socio; "TU 2026 EN EL CLUB",
  "N CLASES · N MIN" y "HOLISTIC · ENTRADA DIGITAL" pasaron a minúscula; Lemon Haze pasó a #d6b21c.
- Local: `npm run dev` (http://localhost:3000). Para publicar cada zona: commit, push y `npx vercel deploy --prod`.

## Últimos cambios (28/11/2026)
- Login con bidones Race de 20 L (imágenes de hgrowshop.com, en public/marca), logo grande y animaciones.
- Barra lateral con íconos, colores por grupo, contadores en vivo, grupos plegables y widget "En vivo".
- Tipografía de Apple: SF Pro en Mac/iPhone, Inter de respaldo en Windows/Android.
- Inicio rediseñado: saludo con reloj, indicadores animados, avisos accionables, dona interactiva, salas con anillo de humedad, informe que se escribe solo.
- Comparador 3D nuevo (del HTML "Comparador-3D-Holistic"): /comparador y dentro de /fertilizantes.
- Corregido: la temperatura simulada ya no deriva con las horas.

## Atajos útiles para la demo
- `/dispensa`: "Escanear carnet" trae a Diego A. y bloquea por cupo agotado.
- `/calidad`: liberar el lote L-2611-AH2 sube el stock de Amnesia de 185 g a 447 g.
- `/socio?n=1057` (Sofía, debe la cuota) → "Pagar con MercadoPago" y mirar Inicio en otra pestaña.
- Selector "Ver como" arriba: cambia el menú según el rol.
- "Reiniciar demo" (menú) o F5 vuelve todo al inicio.
