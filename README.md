# Mi Gestion 2026

POS independiente (Laravel 11 + PHP 8.2 + CSS/JS propios, sin frameworks de front)
para registrar ventas, arqueos, cuadraturas y vouchers del POS. Se conecta con
`Sistema-Ventas-2026` por API REST (`/api/v1`, pendiente de contrato).

## Requisitos

- PHP 8.2+ y Composer
- `.env` con `APP_TIMEZONE=America/El_Salvador`, `APP_LOCALE=es`
- `SESSION_DRIVER=file`, `CACHE_STORE=file`, `QUEUE_CONNECTION=sync` (no requiere BD para la demo)

## Ejecutar en local

```bash
php artisan serve --port=8096
```

Abrir `http://localhost:8096`.

## Pantallas

| Ruta | Descripción |
| --- | --- |
| `/` | Inicio: caja del turno, 6 acciones rápidas, tareas del turno (con recargas), notas y atajos F2/F3/F4/F6 y Ctrl+K. |
| `/caja-chica` | Caja Chica: hero con PIN y efectivo esperado, 4 KPIs, 9 acciones rápidas, filtros, tabla "Mis Movimientos" y menú Acciones por fila. Los botones Ingreso / Egreso abren el formulario a pantalla completa. |
| `/caja-chica/ingreso` | Nuevo Ingreso a Caja a pantalla completa (misma ventana, sin ventana emergente): formulario optimizado con cabecera verde. |
| `/caja-chica/egreso` | Nuevo Egreso de Caja a pantalla completa (misma ventana, sin ventana emergente): formulario optimizado con cabecera roja. |
| `/caja-chica/movimiento/{id}` | Ver detalles de una transacción: resumen, Información General, Adjuntos y Comprobantes, Participantes y Datos del Sistema. |

Barra superior compartida: notificaciones, Mensajes (panel, pantalla completa, Mensaje Masivo y chat flotante), Activos Hoy y Perfil. Menú lateral con "Operación diaria" y "Módulos del sistema" en acordeones.

### Caja Chica · Nuevo ingreso / egreso de caja (pantalla completa)

Ya **no es un modal emergente**: los botones **Ingreso** y **Egreso** de Caja Chica navegan en la misma ventana a `/caja-chica/ingreso` y `/caja-chica/egreso` (`CajaChicaController@form`, vista `caja-chica/form.blade.php`, JS `public/js/caja-chica-form.js`). La página se recarga con el formulario a pantalla completa (cabecera verde para ingreso, roja para egreso) y conserva los mismos controles:

- **Plantillas rápidas** de ingreso: Apertura $100, Sencillo $20, Fondo extra $50, Reintegro empleado y Devolución proveedor.
- **Monto** con chips +$5 / +$10 / +$20 / +$50 / +$100 / +$200 ("Contar billetes").
- **Categoría** con texto de ayuda (24 categorías de ingreso y 46 de egreso, definidas en `CATEGORIAS` de `public/js/caja-chica-form.js`; las de egreso incluyen Agua, Alquiler, Servicios, Impuestos, RapiBAC, Créditos, Salarios, Vouchers, etc.).
- **Forma de ingreso** (Efectivo / Transferencia), caja destino, N° comprobante (Autogenerar / manual / Sin comprobante), fecha, descripción y observaciones.
- **Switches** Devolución de Proveedor (F4) y Reintegro / Vale de Empleado (F8) con selector de proveedor/empleado.
- **Foto / comprobante** por clic (Examinar) o pegando una captura con Ctrl+V.
- **Panel derecho** "Impacto en vivo en caja": saldo actual, ingreso/egreso, nuevo efectivo esperado y aviso de aprobación de supervisor para montos ≥ $200.
- **Atajos** en la página del formulario: F2 categoría, F4 proveedor, F8 empleado, F10 guardar, Esc volver a Caja Chica.
- **Acciones**: Guardar (F10) registra y regresa a `/caja-chica`; Guardar y registrar otro registra y recarga el formulario limpio; Guardar e imprimir recibo registra y abre el ticket compartido sobre la misma página; Cancelar (Esc) vuelve a Caja Chica.
- **Aviso de guardado**: el formulario deja un mensaje en `sessionStorage` (`mg2026_cc_flash`) y Caja Chica lo muestra como toast al volver.

Los movimientos nuevos (pendientes) guardan además `forma_pago` (Efectivo / Transferencia), `proveedor`, `empleado`, `adjunto` y `observaciones`, visibles en el detalle y en el ticket.

## Datos de ejemplo

Mientras no exista backend real, los datos viven en `InicioController` y
`CajaChicaController`. Los cambios del usuario (movimientos nuevos, aprobaciones,
notas y chats) se guardan en `localStorage`:

- `mg2026_caja_chica_v1` — movimientos de Caja Chica (incluye los campos del formulario: `forma_pago`, `proveedor`, `empleado`, `adjunto`, `observaciones`)
- `mg2026_notas_v1` — notas del turno
- `mg2026_chats_v2` — conversaciones y respuestas
- `mg2026_avisos_v1` — preferencia de avisos

## Estructura relevante

- `routes/web.php` — rutas del POS
- `app/Http/Controllers/InicioController.php` — dashboard y datos demo de mensajes/notificaciones
- `app/Http/Controllers/CajaChicaController.php` — Caja Chica (listado, formulario de ingreso/egreso y detalle)
- `resources/views/layouts/main.blade.php` — layout, topbar, drawer y paneles
- `resources/views/caja-chica/` — `index`, `form` (ingreso/egreso a pantalla completa), `detalle` y `_ticket` (ticket compartido)
- `public/js/app.js` — interacción general; `caja-chica.js` (listado), `caja-chica-form.js` (ingreso/egreso), `caja-chica-detalle.js`, `caja-chica-ticket.js`
- `public/css/app.css` — estilos (prefijos `msg-`, `mfs-`, `cc-`, `cc-mov-*`, `cc-tpl`, `cd-`)
- `resources/views/partials/icons.blade.php` — iconos SVG (`#i-...`).
