# Holistic · sistema integral (prototipo)

Prototipo navegable del sistema para el club y el growshop Holistic, armado para la reunión del 28/11/2026.
Aplica la propuesta, las 160 ideas (16 nichos) y las 45 ideas de fertilizantes. **Todos los datos son de ejemplo.**

## Cómo abrirlo
- Doble clic en `../Iniciar demo Holistic.bat` (arma la versión rápida la primera vez y abre el navegador).
- O a mano: `npm run dev` (desarrollo) o `npm run demo` (build + versión rápida).
- Navegador: http://localhost:3000 · Desde el celular en la misma Wi-Fi: http://192.168.1.43:3000
- Si cambiás código, volvé a correr `npm run build` antes de `npm run start`.

## Qué hay
- Panel de gestión con menú por módulos y selector "Ver como" (presidencia, cultivo, dispensa, tesorería): cada rol ve solo lo suyo.
- Pantallas aparte: app del socio (`/socio`), vitrina de la sede (`/vitrina`), tablero para la TV (`/tv`) y pasaporte de lote (`/lote/L-2610-GG`).
- Mapa de las 205 ideas (`/ideas`) con el link al módulo donde está cada una.
- Las pestañas se sincronizan entre sí: lo que se hace en la app del socio se ve en el panel.
- `F5` vuelve todo al estado inicial (o "Reiniciar demo" en el menú).

## Estructura
- `src/lib/data.ts`: datos de ejemplo compartidos (genéticas, 84 socios, salas, lotes, retiros, productos y dosis Holistic de ejemplo, finanzas).
- `src/lib/store.tsx`: estado en memoria y acciones (un retiro descuenta stock FIFO, cupo y queda en el registro inalterable); sensores simulados con reglas automáticas.
- `src/components/ui.tsx`: piezas de interfaz y gráficos en SVG.
- `src/app/(panel)/*`: módulos del panel. `src/app/{socio,vitrina,tv,lote}`: pantallas sueltas.
- `docs/BRIEF-AGENTES.md`: reglas con las que se construyeron los módulos.

## Para el sistema real
Reemplazar el store en memoria por PostgreSQL + API, sumar autenticación con roles, integraciones (MercadoPago, WhatsApp Business, MQTT para sensores) y la tabla oficial de dosis y precios de Holistic.
