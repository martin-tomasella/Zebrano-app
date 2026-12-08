# Changelog

## v19 — 08/12/2026
- **Sin marcar nada:** en el paso Render las paredes se generan solas, de a una. El cotizador (v90) le pasa a la IA (FLUX.2 klein 9b, Cloudflare gratis) la foto del lugar y el plano de frente exacto de la pared, y la IA coloca el mueble. "Rehacer render" da otra versión.

## v18 — 08/12/2026
- **Marcar con dos toques:** el arrastre no andaba con el S Pen ni con el dedo. Ahora se toca la esquina de arriba a la izquierda y la de abajo a la derecha del mueble (con lápiz o dedo); otro toque corrige la esquina más cercana. Las coordenadas se toman del contenedor de la foto (antes podían salir relativas a la imagen interna).

## v17 — 08/12/2026
- **Marcás una vez dónde va el mueble y sale el render:** en cada pared, "Marcar dónde va el mueble" abre la foto a pantalla completa; se arrastra el dedo de una esquina del mueble a la opuesta (se ve el dibujo exacto mientras tanto) y "Listo, generar render" genera solo el render fotorrealista. Se sacan la ubicación automática y el arrastre sobre la foto en la pantalla con scroll (lo disparaba el scroll). Cotizador v89.

## v16 — 08/12/2026
- **Ubicación automática mirando la foto:** el cotizador (v88) ubica el mueble en cada foto con Gemini (gratis); "Ubicar automáticamente" lo vuelve a pedir.
- **Corrección rápida:** arrastrar el dedo de una esquina a la opuesta encuadra todo el mueble ahí; un toque sigue moviendo la esquina más cercana.
- **Arreglo:** una columna con "alacena" en el nombre se dibujaba colgada (Pared 1 salía de 3,45 m de alto).

## v15 — 08/12/2026
- **El dibujo sobre la foto aparece solo:** ya no hay que marcar esquinas. Cada pared muestra el mueble en una posición automática (apoyado en el piso, centrado). Si no calza, un toque en la foto lleva ahí la esquina más cercana; "Posición automática" vuelve al inicio.
- **El render fotorrealista se ve en la app:** el cotizador (v87) devuelve la imagen ya compuesta (foto original + mueble renderizado); la app la muestra como imagen común en vez de recortarla en SVG.

## v14 — 07/12/2026
- **Render fotorrealista desde el dibujo aprobado:** con las 4 esquinas marcadas, cada pared tiene el botón "Render fotorrealista". El cotizador (v86, accion `fotorrealista`) manda la foto con el dibujo exacto a la IA con intensidad baja (Cloudflare gratis, después Gemini y kontext) y la app muestra el resultado recortado a la silueta del mueble sobre la foto original, así el fondo queda idéntico. Selector "Dibujo exacto / Fotorrealista" para comparar.

## v13 — 07/12/2026
- **Render exacto sobre la foto del lugar (sin IA):** en el paso Render de Nuevo trabajo, cada foto de pared muestra el mueble dibujado en perspectiva con sus medidas, puertas, cajones y hueco de microondas reales (secciones de abajo hacia arriba). Se tocan una vez las 4 esquinas de donde va el mueble (abajo a la altura del piso) y quedan guardadas (cotizador v85, `guardar_puntos`). Sin costo y sin límite de vueltas; la IA cambiaba puertas y medidas.

## v11 — 11/11/2026
Replica los cambios de la web del 11/11 (sin tocar el backend).
- **Vista previa del diseño** en el asistente y en Nuevo trabajo: tarjeta de vidrio con pestañas Render / Plano técnico / Plano subido y el precio sin IVA y en USD. En el teléfono va arriba; en tablet horizontal, al costado (55% / 45%).
- **Visor a pantalla completa** al tocar la vista previa: pellizcar para zoom, arrastrar para moverse, Ajustar / 100% / 200% / 300%, pestañas y Compartir. Los planos sobre fondo blanco.
- **↻ para girar 90°** los planos adjuntos antes de mandarlos, con la ayuda «Si el plano está de costado, giralo con ↻ hasta que los textos se lean derechos».
- **Terminación** en el paso 2 de Nuevo trabajo (cotizador v68): sin definir, melamina, laqueado sintético, laqueado al agua o lustrado; con laqueado o lustrado, m² a terminar (vacío = cálculo del cotizador). Se manda en `guardar_diseno` y `cotizar`, y `leer` trae la guardada.

## v10 — 10/11/2026
Replica el ERP v2 de la web (mismo backend, nada nuevo en Supabase).
- **Nuevo trabajo** como entrada principal, en 5 pasos (Para quién · Diseño · Render · Cotización · OT) contra `zebrano-cotizador` v66: cliente y obra, prospecto o cliente nuevo; texto dictado y hasta 6 fotos de 1600 px; tabla de módulos y mano de obra editables con el plano; render con pedido de cambio; precio en ARS y USD (oficial BCRA) con el PDF; aprobación que deja la OT en cola. Se entra desde Inicio, Trabajos, la ficha de cliente, cada obra y cada prospecto. El chat queda como asistente.
- **Producción:** planificación de la cola por etapa y personas (misma lógica que la web: jornada de 7 h, lunes a viernes, una OT por vez); al cambiar personas se recalculan y guardan las fechas de fin. Horas reales contra estimadas por etapa.
- **OT:** despiece por módulo, corte de placas con `corte.js` (dibujo por placa, aprovechamiento, retazos, hoja de corte para imprimir o compartir en PDF) y materiales con decisión comprar / usar stock.
- **Compras:** tickets con foto (como la v7), necesidades de todas las OT y stock con conteo físico.
- **Clientes y obras:** ficha con obras y trabajos (ARS y USD del día), cotizaciones con descuento y PDF firmado, vendido, cobrado y saldo. Prospectos con "Cotizar trabajo".
- **Prospección** (admin y gestión): bandeja de mails para aprobar, editar, descartar y pasar a prospecto. Aprobar no envía nada.
- **Tema Glass v6** como la web: foto de fondo con velo, paneles de vidrio, verde laca, claro y oscuro según el sistema o elegido en Más.
- Permisos por rol: el taller no ve precios, Trabajos ni Compras.

## v9 — 04/11/2026
- Menú inferior «liquid»: la burbuja verde se desliza con un resorte hasta la pestaña elegida, el ícono sube adentro de la burbuja y aparece la etiqueta.
- Ícono de la app y pantalla de inicio con el logo de Zebrano (mobiliario + arquitectura).

## v8 — 04/11/2026
- Rediseño «Veta», el mismo lenguaje visual que la web: verde laca y dorado veta sobre fondo oscuro, tipografía Instrument Sans, íconos Feather (sin emojis), botones de 44 px como mínimo.
- Cinco pestañas: Inicio, Producción, Cotizar (botón dorado de cámara al centro), Tickets y Más (Proyectos, Clientes, cerrar sesión).
- Producción: la cola se reordena manteniendo apretado y arrastrando; la OT en el taller muestra el tiempo corrido en grande y avisa si faltan horas estimadas.
- Cotizar: barra de etapas (Plano → Render → Presupuesto → A la cola).
- Ingreso y Tickets rediseñados. Inicio sin números de ejemplo (antes mostraba "Pendientes 2" y "Margen 38%" fijos).

## v7 — 04/11/2026
- Login de empleados (Supabase Auth). Solo entra quien tiene una fila activa en `empleados`; la sesión queda guardada.
- Sin API keys en la app: las edge functions se llaman con el JWT del empleado (se sacó la anon key hardcodeada y `src/lib/api.ts`).
- Producción: cola de fabricación con prioridad (▲▼) e "Iniciar fabricación"; OT en fabricación con días y horas transcurridos frente a los estimados, avance y entrega; entregadas recientes. Mismas funciones que la web.
- Tickets (pestaña nueva): foto de factura de proveedor (lectura con IA, a Compras, imputada a una OT o como stock) o de ticket de gasto (Caja chica con OT y foto).
- Cotizador: fotos comprimidas a 1600 px JPEG, links al presupuesto y a la hoja de taller en PDF; la OT queda en la cola.
- Build del APK con GitHub Actions al subir el `versionCode` en app.json a main (sin EAS).
