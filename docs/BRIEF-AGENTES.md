# Brief común para construir módulos del prototipo Holistic

## Contexto
Prototipo navegable del sistema integral que se le presenta a **Holistic** el sábado 28/11/2026. Holistic es una marca argentina de fertilizantes (Líneas Pro, Elite, Race y complementos), con growshop y un club cannábico (ONG con socios autorizados por REPROCANN, Ley 27.350). El prototipo usa **solo datos de ejemplo** y tiene que verse impecable porque se muestra al cliente.

Pedido del usuario: "aplicar todo" lo que está en los documentos. Por eso **cada una de las ideas de los nichos que te tocan tiene que aparecer en su módulo**:
- Las marcadas con ★ y las del ranking (top 30 de las 160, top 15 de fertilizantes) funcionan de verdad: interacción visible, datos del store, toasts.
- El resto aparece al menos como una tarjeta compacta "así funcionaría" con un pequeño visual o dato de ejemplo (no un simple texto suelto).
- Cada bloque que implementa una idea lleva `<IdeaTag>Nombre de la idea</IdeaTag>` para que el cliente vea de qué idea sale.

Documentos fuente (leelos con la herramienta Read, son PDFs):
- `C:\Users\fabri\AppData\Local\Temp\claude\bc9c1cb99ba918dd\b45b605a-0bff-4144-a2b8-82f7701e74eb\scratchpad\holistic-zip-2\Holistic-propuesta\4-Ideas\160-ideas-Holistic.pdf` (16 nichos x 10 ideas + ranking top 30)
- `...\holistic-zip-2\Holistic-propuesta\5-Fertilizantes\Ideas-fertilizantes-Holistic.pdf` (45 ideas: comercialización, infraestructura, logística + ranking top 15)
- `...\holistic-zip-2\Holistic-propuesta\3-Documento\Propuesta-Holistic.pdf` (propuesta: módulos, arquitectura, roadmap)

## Proyecto
- Ruta: `c:\Users\fabri\OneDrive\Escritorio\club canabico\holistic-app`
- Next.js 16.4 (App Router, Turbopack), React 19, TypeScript. `cacheComponents` está desactivado.
- **El servidor de desarrollo ya está corriendo en http://localhost:3000. No arranques otro ni lo frenes.**
- Dependencias disponibles: `qrcode.react`, `three` (+ `@types/three`). No instales nada más.

## Leé primero (base compartida, NO la modifiques)
- `src/lib/data.ts`: genéticas, socios (84), equipo, salas, lotes, retiros, proyección, productos Holistic, `planNutricion()`, `presentacionesPara()`, finanzas, auditoría, eventos.
- `src/lib/store.tsx`: `useStore()` con estado y acciones (registrarRetiro, validarRetiro, anularRetiro, toggleDevice, setDevice, setLoteEstado, pagarCuota, sumarPuntos, actualizarSocio, agregarSocio, agregarAlCarrito, addAudit, addEvento, toast, rol, stock, historial de sensores...).
- `src/lib/format.ts`: `HOY`, `fmt`, `money`, `dias`, `sumarDias`, `fechaCorta`, `fechaDiaMes`, `horaAhora`, `seeded`.
- `src/components/ui.tsx`: `PageHead`, `Kpi`, `Pill`, `AlertBox`, `Bar`, `Toggle`, `Tabs`, `Modal`, `QR`, `GenTag`, `GenDot`, `Radar`, `BarsH`, `Spark`, `Columns`, `Donut`, `IdeaTag`.
- `src/app/globals.css`: clases `card`, `kpi`, `grid g2/g3/g4/g5`, `stack`, `row`, `pill`, `alert`, `tablewrap`, `btn` (`ghost`, `green`, `sm`, `danger`), `chip`, `tabs`, `sensor`, `sw`, `muted`, `mono`, `note`, `empty`...
- `src/lib/nav.ts` y `src/components/Shell.tsx`: menú lateral y selector de rol.
- `src/app/(panel)/page.tsx`: ejemplo de página terminada (Inicio). Seguí ese estilo.

## Reglas
1. Páginas del panel: `src/app/(panel)/<ruta>/page.tsx` (llevan el menú lateral). Pantallas sueltas (app del socio, vitrina, TV, pasaporte de lote): `src/app/<ruta>/page.tsx`.
2. Cada página empieza con `"use client";` y exporta por defecto un componente. Podés partirla en componentes propios en `src/components/<area>/`.
3. **Hidratación:** nunca uses `Date.now()`, `new Date()` sin argumentos, `Math.random()` ni `localStorage` durante el render. "Hoy" es `HOY` (2026-11-28). Para azar en render usá `seeded()`. Lo que dependa del reloj, en `useEffect` o en handlers.
4. No edites archivos compartidos (data.ts, store.tsx, format.ts, ui.tsx, globals.css, nav.ts, Shell.tsx, layouts) ni carpetas de otros módulos. Datos extra: `src/lib/data/<area>.ts`. Estilos propios: un `.module.css` junto a tu página. Si de verdad necesitás un cambio compartido, contalo en el informe final.
5. Textos en castellano rioplatense con voseo ("tocá", "elegí"), cortos y concretos. En el club se dice "dispensa", "retiro", "aporte", nunca "venta". En growshop y fertilizantes sí se vende. Lo de salud siempre como registro y acompañamiento, nunca consejo médico. No inventes nombres de personas reales ni de empresas reales (podés nombrar MercadoPago, MercadoLibre, WhatsApp, Andreani, OCA, Correo Argentino, SENASA, que están en los documentos). Los nombres de socios y equipo salen de data.ts.
6. Precios y dosis son de ejemplo: si los mostrás, indicalo ("precio de ejemplo").
7. Tiene que funcionar a 375 px de ancho: tablas anchas dentro de `.tablewrap`, grillas con las clases `g2/g3/g4`.
8. Colores de genéticas: `GEN[id].color`. Semánticos: `var(--ok)`, `var(--warn)`, `var(--crit)`, `var(--info)`. Marca: `var(--verde)`, `var(--celeste)`, `var(--violeta)`, `var(--rosa)`.

## Verificación (obligatoria antes de terminar)
1. `npx tsc --noEmit` en la raíz del proyecto: sin errores en tus archivos (si hay errores en archivos de otros agentes, ignoralos).
2. `npx eslint <tus archivos>`: sin errores.
3. `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/<ruta>` tiene que dar 200 en cada ruta tuya.
4. Captura con Chrome headless, con un perfil propio para no chocar con otros agentes:
   `"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --user-data-dir="C:/Users/fabri/AppData/Local/Temp/claude/bc9c1cb99ba918dd/b45b605a-0bff-4144-a2b8-82f7701e74eb/scratchpad/prof-<agente>" --window-size=1440,2200 --virtual-time-budget=6000 --screenshot="C:/Users/fabri/AppData/Local/Temp/claude/bc9c1cb99ba918dd/b45b605a-0bff-4144-a2b8-82f7701e74eb/scratchpad/shots/<agente>-<ruta>.png" http://localhost:3000/<ruta>`
   Mirá la imagen con Read y corregí lo que se vea mal. Repetí con `--window-size=390,1800` para celular.
5. Si una página muestra el overlay de error de Next, leé `c:\Users\fabri\OneDrive\Escritorio\club canabico\dev-server.log` (las últimas líneas).

## Informe final
Corto: rutas creadas, ideas implementadas por ruta (interactivas vs tarjeta), lo que no llegaste a hacer y cualquier cambio compartido que haga falta.
