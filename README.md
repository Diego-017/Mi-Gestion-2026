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
| `/caja-chica` | Caja Chica: hero con PIN y efectivo esperado, 4 KPIs, 9 acciones rápidas, filtros, tabla "Mis Movimientos" y menú Acciones por fila. |
| `/caja-chica/movimiento/{id}` | Ver detalles de una transacción: resumen, Información General, Adjuntos y Comprobantes, Participantes y Datos del Sistema. |

Barra superior compartida: notificaciones, Mensajes (panel, pantalla completa, Mensaje Masivo y chat flotante), Activos Hoy y Perfil. Menú lateral con "Operación diaria" y "Módulos del sistema" en acordeones.

## Datos de ejemplo

Mientras no exista backend real, los datos viven en `InicioController` y
`CajaChicaController`. Los cambios del usuario (movimientos nuevos, aprobaciones,
notas y chats) se guardan en `localStorage`:

- `mg2026_caja_chica_v1` — movimientos de Caja Chica
- `mg2026_notas_v1` — notas del turno
- `mg2026_chats_v2` — conversaciones y respuestas
- `mg2026_avisos_v1` — preferencia de avisos

## Estructura relevante

- `routes/web.php` — rutas del POS
- `app/Http/Controllers/InicioController.php` — dashboard y datos demo de mensajes/notificaciones
- `app/Http/Controllers/CajaChicaController.php` — Caja Chica (listado y detalle)
- `resources/views/layouts/main.blade.php` — layout, topbar, drawer y paneles
- `resources/views/caja-chica/` — `index`, `detalle` y `_ticket` (ticket compartido)
- `public/js/app.js` — interacción general; `caja-chica.js`, `caja-chica-detalle.js`, `caja-chica-ticket.js`
- `public/css/app.css` — estilos (prefijos `msg-`, `mfs-`, `cc-`, `cd-`)
- `resources/views/partials/icons.blade.php` — iconos SVG (`#i-...`)
