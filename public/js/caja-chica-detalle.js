/* ============================================================
   Mi Gestión 2026 · POS
   Caja Chica: detalle de una transacción ("Ver detalles")

   Página: /caja-chica/movimiento/{id} (vista caja-chica/detalle.blade.php)

   Resolución del movimiento:
     1. Semilla: movimientos demo del JSON #datos-caja (los pasa el controlador).
     2. Si existe localStorage (mg2026_caja_chica_v1), esa lista manda, para
        incluir los movimientos creados/aprobados desde el navegador.
     3. Se busca por id o por código; si no aparece se muestra #cd-noencontrado.

   Acciones: copiar ID, aprobar / marcar pendiente (persiste en localStorage),
   imprimir ticket (delega en CajaChicaTicket) y volver a Caja Chica.
   ============================================================ */
(function () {
    'use strict';

    var $ = function (sel) { return document.querySelector(sel); };
    var datosEl = $('#datos-caja');
    if (!datosEl || !window.CajaChicaTicket) { return; }

    var datos = {};
    try { datos = JSON.parse(datosEl.textContent) || {}; } catch (err) { datos = {}; }

    var utils = window.CajaChicaTicket.utils;
    var esc = utils.esc;
    var money = utils.money;
    var fechaCorta = utils.fechaCorta;
    var fechaHora = utils.fechaHora;
    var ahoraTexto = utils.ahoraTexto;

    var CLAVE = 'mg2026_caja_chica_v1';
    var ID = String(datos.movimientoId || '');
    var USUARIO_ACTUAL = datos.usuario || 'Administrador';

    var toast = function (mensaje, tipo) {
        if (typeof window.posToast === 'function') { window.posToast(mensaje, tipo); }
    };

    function normalizar(m) {
        return window.CajaChicaTicket.normalizar(m);
    }

    var semilla = Array.isArray(datos.movimientos) ? datos.movimientos.map(normalizar) : [];
    var movimientos = semilla.slice();
    try {
        var guardado = window.localStorage.getItem(CLAVE);
        if (guardado) {
            var parseado = JSON.parse(guardado);
            if (Array.isArray(parseado)) { movimientos = parseado.map(normalizar); }
        }
    } catch (err) { /* sin localStorage */ }

    function guardar() {
        try { window.localStorage.setItem(CLAVE, JSON.stringify(movimientos)); } catch (err) { /* nada */ }
    }

    function buscar(id) {
        for (var i = 0; i < movimientos.length; i++) {
            var m = movimientos[i];
            if (String(m.id) === String(id) || String(m.codigo) === String(id)) { return m; }
        }
        return null;
    }

    var actual = buscar(ID);

    if (!actual) {
        var contenido = $('#cd-contenido');
        var noEncontrado = $('#cd-noencontrado');
        if (contenido) { contenido.hidden = true; }
        if (noEncontrado) { noEncontrado.hidden = false; }
        ['#cd-ticket', '#cd-estado-btn', '#cd-copiar-id', '#cd-tipo-pill'].forEach(function (sel) {
            var el = $(sel);
            if (el) { el.hidden = true; }
        });
        document.title = 'Movimiento no encontrado · Caja Chica · Mi Gestión 2026';
        return;
    }

    /**
     * Pinta lo que depende solo del estado/tipo: etiqueta (Entrada/Salida),
     * chip de estado, botón de aprobar/marcar pendiente y bloque "Aprobado".
     */
    function pintarEstadoActual() {
        var n = normalizar(actual);
        var aprobado = n.estado === 'aprobado';

        var pill = $('#cd-tipo-pill');
        var esEntrada = n.tipo === 'entrada';
        if (pill) {
            pill.hidden = false;
            pill.textContent = esEntrada ? '(Entrada)' : '(Salida)';
            pill.className = 'cd-tipo-pill ' + (esEntrada ? 'is-in' : 'is-out');
        }

        var estado = $('#cd-estado');
        if (estado) {
            estado.className = 'cc-estado cc-estado--' + (aprobado ? 'aprobado' : 'pendiente');
            estado.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-' + (aprobado ? 'check' : 'reloj') + '"></use></svg>' + (aprobado ? 'Aprobado' : 'Pendiente');
        }

        var btnEstado = $('#cd-estado-btn');
        if (btnEstado) {
            btnEstado.hidden = false;
            btnEstado.className = 'btn btn-sm ' + (aprobado ? 'btn-soft' : 'btn-dark');
            btnEstado.innerHTML = '<svg class="icon icon-sm" aria-hidden="true"><use href="#i-' + (aprobado ? 'reloj' : 'check') + '"></use></svg>' +
                (aprobado ? 'Marcar pendiente' : 'Aprobar movimiento');
            btnEstado.setAttribute('data-estado', aprobado ? 'aprobado' : 'pendiente');
        }

        var aprobadoPor = $('#cd-aprobado-por');
        if (aprobadoPor) {
            if (n.aprobado_por) {
                aprobadoPor.innerHTML = '<span class="cd-approved"><svg class="icon icon-xs" aria-hidden="true"><use href="#i-check"></use></svg>' + esc(n.aprobado_por) + '</span>';
            } else {
                aprobadoPor.innerHTML = '<span class="cd-muted">Pendiente</span>';
            }
        }

        var aprobadoEl = $('#cd-aprobado-el');
        if (aprobadoEl) {
            if (n.aprobado_el) {
                aprobadoEl.textContent = fechaHora(n.aprobado_el);
                aprobadoEl.classList.remove('is-muted');
            } else {
                aprobadoEl.textContent = 'Pendiente de aprobación';
                aprobadoEl.classList.add('is-muted');
            }
        }

        return n;
    }

    /**
     * Render completo del detalle: cabecera, card resumen, Información General,
     * Adjuntos y Comprobantes, Participantes y Datos del Sistema.
     */
    function pintar() {
        var n = pintarEstadoActual();
        var esEntrada = n.tipo === 'entrada';

        document.title = 'Transacción #' + n.codigo + ' · Caja Chica · Mi Gestión 2026';

        var idEl = $('#cd-id');
        if (idEl) { idEl.textContent = '#' + n.codigo; }
        var crumb = $('#cd-crumb-id');
        if (crumb) { crumb.textContent = '#' + n.codigo; }

        var summary = $('#cd-summary');
        if (summary) {
            summary.classList.toggle('is-in', esEntrada);
            summary.classList.toggle('is-out', !esEntrada);
        }

        var monto = $('#cd-monto');
        if (monto) {
            monto.textContent = (esEntrada ? '+' : '-') + ' ' + money(n.monto);
            monto.className = esEntrada ? 'is-in' : 'is-out';
        }

        var fecha = $('#cd-fecha');
        if (fecha) { fecha.textContent = fechaCorta(n.fecha) || '—'; }
        var hora = $('#cd-hora');
        if (hora) { hora.textContent = n.hora || ''; }

        var categoria = $('#cd-categoria');
        if (categoria) { categoria.textContent = n.categoria; }
        var credito = $('#cd-credito');
        if (credito) { credito.textContent = n.credito_fiscal; }

        var descripcion = $('#cd-descripcion');
        if (descripcion) { descripcion.textContent = n.descripcion; }
        var observaciones = $('#cd-observaciones');
        if (observaciones) { observaciones.textContent = n.observaciones; }

        var comprobante = $('#cd-comprobante');
        if (comprobante) {
            comprobante.textContent = n.comprobante || 'No registrado';
            comprobante.classList.toggle('is-muted', !n.comprobante);
        }

        var adjunto = $('#cd-adjunto');
        if (adjunto) {
            if (n.adjunto) {
                adjunto.classList.add('is-file');
                adjunto.innerHTML = '<svg class="icon icon-sm" aria-hidden="true"><use href="#i-adjunto"></use></svg><span>' + esc(n.adjunto) + '</span>';
            } else {
                adjunto.classList.remove('is-file');
                adjunto.innerHTML = '<svg class="icon icon-sm" aria-hidden="true"><use href="#i-adjunto"></use></svg><span>Sin archivo adjunto</span>';
            }
        }

        var setTexto = function (sel, valor) {
            var el = $(sel);
            if (el) { el.textContent = valor; }
        };
        setTexto('#cd-sucursal', n.sucursal);
        setTexto('#cd-usuario', n.usuario);
        setTexto('#cd-empleado', n.empleado || '—');
        setTexto('#cd-proveedor', n.proveedor || '—');
        setTexto('#cd-id-sys', '#' + n.codigo);
        setTexto('#cd-forma-pago', n.forma_pago || 'Efectivo');
        setTexto('#cd-creado', fechaHora(n.creado_el) || '—');
        setTexto('#cd-pago-a', n.pago_a || 'N/A');
    }

    /* Copia al portapapeles con fallback para navegadores/contextos sin Clipboard API. */
    function copiar(texto, mensaje) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(texto).then(function () {
                toast(mensaje, 'ok');
            }, function () {
                copiarFallback(texto, mensaje);
            });
            return;
        }
        copiarFallback(texto, mensaje);
    }

    function copiarFallback(texto, mensaje) {
        try {
            var ta = document.createElement('textarea');
            ta.value = texto;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            toast(mensaje, 'ok');
        } catch (err) {
            toast('No se pudo copiar.', 'warn');
        }
    }

    var btnCopiarId = $('#cd-copiar-id');
    if (btnCopiarId) {
        btnCopiarId.addEventListener('click', function () {
            var n = normalizar(actual);
            copiar('#' + n.codigo, 'ID copiado: #' + n.codigo);
        });
    }

    /* Aprobar / Marcar pendiente desde el detalle.
       Guarda en localStorage y repinta; al volver a Caja Chica el estado
       del movimiento aparece sincronizado en la tabla y en los KPIs. */
    var btnEstado = $('#cd-estado-btn');
    if (btnEstado) {
        btnEstado.addEventListener('click', function () {
            var aprobado = actual.estado === 'aprobado';
            if (aprobado) {
                actual.estado = 'pendiente';
                actual.aprobado_por = '';
                actual.aprobado_el = '';
            } else {
                actual.estado = 'aprobado';
                actual.aprobado_por = actual.aprobado_por || USUARIO_ACTUAL;
                actual.aprobado_el = ahoraTexto();
                if (!actual.forma_pago) { actual.forma_pago = 'Efectivo'; }
            }
            guardar();
            pintar();
            toast(aprobado ? 'Movimiento marcado como pendiente.' : 'Movimiento aprobado.', 'ok');
        });
    }

    var btnTicket = $('#cd-ticket');
    if (btnTicket) {
        btnTicket.addEventListener('click', function () {
            window.CajaChicaTicket.abrir(actual);
        });
    }

    pintar();
})();
