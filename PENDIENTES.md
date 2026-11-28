# Pendientes: prototipo Holistic (localhost)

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
Pantallas: /socio · /vitrina · /tv · /lote/L-2610-GG

## Antes de mostrarlo a Holistic
- Reemplazar dosis y precios de ejemplo (`src/lib/data.ts`: PRODUCTOS y dosisEtapa) por la tabla oficial.
  Con los precios de ejemplo la Línea Pro sale la más cara por litro.
- El comparador 3D y el ensayo E-2611 son ilustrativos: publicar solo con ensayos reales.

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
