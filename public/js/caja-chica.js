/* ============================================================
   Mi Gestión 2026 · POS
   Caja Chica: filtros, totales, movimientos y acciones rápidas

   Lee los datos demo desde el JSON #datos-caja (CajaChicaController) y
   persiste los cambios del usuario en localStorage con la clave
   mg2026_caja_chica_v1. Depende de:
     - window.posToast          (app.js)
     - window.CajaChicaTicket   (caja-chica-ticket.js, vista previa/ticket)
   ============================================================ */
(function () {
    'use strict';

    var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
    var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

    var toast = function (mensaje, tipo) {
        if (typeof window.posToast === 'function') {
            window.posToast(mensaje, tipo);
        }
    };

    var datosEl = $('#datos-caja');
    if (!datosEl) { return; }

    var datos = {};
    try { datos = JSON.parse(datosEl.textContent) || {}; } catch (err) { datos = {}; }

    var USUARIO_ACTUAL = datos.usuario || 'Administrador';
    var CLAVE = 'mg2026_caja_chica_v1';
    var BASE_DETALLE = String(datos.baseDetalle || '/caja-chica/movimiento').replace(/\/$/, '');

    var movimientos = Array.isArray(datos.movimientos) ? datos.movimientos.slice() : [];
    try {
        var guardado = window.localStorage.getItem(CLAVE);
        if (guardado) {
            var parseado = JSON.parse(guardado);
            if (Array.isArray(parseado)) { movimientos = parseado; }
        }
    } catch (err) { /* sin localStorage */ }

    var filtro = 'todas';
    var fechaFiltro = '';
    var verEquipo = true;
    var busqueda = '';
    var limite = 25;

    var CATEGORIAS = {
        entrada: ['Sencillo / Cambio', 'Abono cliente en efectivo', 'Sobrante de venta', 'Ventas 2 del Sistema Gestión', 'Otro ingreso'],
        salida: ['Gasto / Mensajería', 'Retiro parcial a bóveda', 'Subsidios Canjeo', 'Gasto / Papelería', 'Otro egreso']
    };

    function guardar() {
        try { window.localStorage.setItem(CLAVE, JSON.stringify(movimientos)); } catch (err) { /* nada */ }
    }

    function esc(txt) {
        return String(txt == null ? '' : txt)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function money(n) {
        return '$' + Math.abs(Number(n) || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    function fechaCorta(iso) {
        if (!iso) { return ''; }
        var p = String(iso).split('-');
        return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso;
    }

    function dosDigitos(n) { return n < 10 ? '0' + n : '' + n; }

    function hoyISO() {
        var d = new Date();
        return d.getFullYear() + '-' + dosDigitos(d.getMonth() + 1) + '-' + dosDigitos(d.getDate());
    }

    function ahoraHora() {
        var d = new Date();
        return dosDigitos(d.getHours()) + ':' + dosDigitos(d.getMinutes());
    }

    function buscarMovimiento(id) {
        for (var i = 0; i < movimientos.length; i++) {
            if (String(movimientos[i].id) === String(id)) { return movimientos[i]; }
        }
        return null;
    }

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

    /* ---------------- Filtros y datos ----------------
       Toda la pantalla se repinta desde "movimientos" (memoria + localStorage):
       - pintarKpis: tarjetas de totales (entradas, salidas, balance, por aprobar)
       - pintarTabla: filas visibles según pestaña, búsqueda, fecha y límite
       - renderAll: recalcula KPIs y vuelve a pintar la tabla tras cada cambio.
    */

    // Movimientos dentro del alcance de fecha y del switch de equipo (base para los KPI).
    function visiblesBase() {
        return movimientos.filter(function (m) {
            if (fechaFiltro && m.fecha !== fechaFiltro) { return false; }
            if (!verEquipo && m.usuario !== USUARIO_ACTUAL) { return false; }
            return true;
        });
    }

    // Aplica pestaña (Todas / Entradas / Salidas / Pendientes / Aprobados) y búsqueda.
    function aplicarFiltro(lista) {
        var q = busqueda.trim().toLowerCase();
        return lista.filter(function (m) {
            if (filtro === 'entradas' && m.tipo !== 'entrada') { return false; }
            if (filtro === 'salidas' && m.tipo !== 'salida') { return false; }
            if (filtro === 'pendientes' && m.estado !== 'pendiente') { return false; }
            if (filtro === 'aprobados' && m.estado !== 'aprobado') { return false; }
            if (q) {
                var texto = [m.codigo, m.categoria, m.descripcion, m.comprobante, m.usuario, m.pago_a].join(' ').toLowerCase();
                if (texto.indexOf(q) === -1) { return false; }
            }
            return true;
        });
    }

    function pintarKpis(base) {
        var entradas = 0, countIn = 0, salidas = 0, countOut = 0, pendCount = 0, pendMonto = 0;

        base.forEach(function (m) {
            var monto = Math.abs(Number(m.monto) || 0);
            if (m.tipo === 'entrada') { entradas += monto; countIn++; }
            else { salidas += monto; countOut++; }
            if (m.estado === 'pendiente') { pendCount++; pendMonto += monto; }
        });

        var balance = entradas - salidas;

        var elIn = $('#cc-total-entradas');
        var elOut = $('#cc-total-salidas');
        var elNet = $('#cc-total-balance');
        var elWait = $('#cc-total-poraprobar');

        if (elIn) { elIn.textContent = '+ ' + money(entradas); }
        if (elOut) { elOut.textContent = '- ' + money(salidas); }
        if (elNet) { elNet.textContent = (balance < 0 ? '- ' : (balance > 0 ? '+ ' : '')) + money(balance); }
        if (elWait) { elWait.textContent = String(pendCount); }

        var cIn = $('#cc-count-entradas');
        var cOut = $('#cc-count-salidas');
        var mWait = $('#cc-monto-poraprobar');
        if (cIn) { cIn.textContent = countIn + ' movimiento' + (countIn === 1 ? '' : 's'); }
        if (cOut) { cOut.textContent = countOut + ' movimiento' + (countOut === 1 ? '' : 's'); }
        if (mWait) { mWait.textContent = money(pendMonto) + ' en revisión'; }

        var btnTodos = $('#cc-aprobar-todos');
        if (btnTodos) { btnTodos.disabled = pendCount === 0; }
    }

    function filaHtml(m) {
        var esEntrada = m.tipo === 'entrada';
        var aprobado = m.estado === 'aprobado';
        return '' +
            '<tr data-id="' + esc(m.id) + '">' +
                '<td>' +
                    '<span class="cc-code">' + esc(m.codigo) +
                        '<button type="button" class="cc-copy" data-cc-copiar="' + esc(m.codigo) + '" title="Copiar código" aria-label="Copiar código ' + esc(m.codigo) + '">' +
                            '<svg class="icon icon-xs" aria-hidden="true"><use href="#i-copiar"></use></svg>' +
                        '</button>' +
                    '</span>' +
                '</td>' +
                '<td><span class="cc-datetime"><strong>' + esc(fechaCorta(m.fecha)) + '</strong><small>' + esc(m.hora || '') + '</small></span></td>' +
                '<td>' +
                    '<span class="cc-tipo cc-tipo--' + (esEntrada ? 'entrada' : 'salida') + '">' +
                        '<svg class="icon" aria-hidden="true"><use href="#i-' + (esEntrada ? 'entrada-circulo' : 'salida-circulo') + '"></use></svg>' +
                        (esEntrada ? 'Entrada' : 'Salida') +
                    '</span>' +
                '</td>' +
                '<td><span class="cc-cat">' + esc(m.categoria) + '</span></td>' +
                '<td><span class="cc-desc" title="' + esc(m.descripcion) + '">' + esc(m.descripcion) + '</span></td>' +
                '<td><span class="cc-comp">' + esc(m.comprobante || '-') + '</span></td>' +
                '<td>' +
                    '<span class="cc-monto ' + (esEntrada ? 'cc-monto--in' : 'cc-monto--out') + '">' +
                        (esEntrada ? '+' : '-') + money(m.monto) +
                    '</span>' +
                '</td>' +
                '<td><span class="cc-user">' + esc(m.usuario) + '</span></td>' +
                '<td><span class="cc-pago">' + esc(m.pago_a || 'N/A') + '</span></td>' +
                '<td>' +
                    '<span class="cc-estado cc-estado--' + (aprobado ? 'aprobado' : 'pendiente') + '">' +
                        '<svg class="icon" aria-hidden="true"><use href="#i-' + (aprobado ? 'check' : 'reloj') + '"></use></svg>' +
                        (aprobado ? 'Aprobado' : 'Pendiente') +
                    '</span>' +
                '</td>' +
                '<td>' +
                    '<div class="cc-actions">' +
                        '<button type="button" class="cc-actions-btn" data-cc-menu="' + esc(m.id) + '" aria-haspopup="menu" aria-expanded="false">' +
                            'Acciones <svg class="icon icon-xs" aria-hidden="true"><use href="#i-flecha-abajo"></use></svg>' +
                        '</button>' +
                    '</div>' +
                '</td>' +
            '</tr>';
    }

    function pintarTabla(filtradas) {
        var tbody = $('#cc-tabla-body');
        var vacio = $('#cc-vacio');
        var totalEl = $('#cc-total');
        if (totalEl) { totalEl.textContent = String(filtradas.length); }
        if (!tbody) { return; }

        if (filtradas.length === 0) {
            tbody.innerHTML = '';
            if (vacio) { vacio.hidden = false; }
            return;
        }
        if (vacio) { vacio.hidden = true; }

        tbody.innerHTML = filtradas.slice(0, limite).map(filaHtml).join('');
    }

    function renderAll() {
        cerrarMenu();
        var base = visiblesBase();
        pintarKpis(base);
        pintarTabla(aplicarFiltro(base));
    }

    /* ---------------- Menú flotante de acciones ----------------
       Opciones por fila (en orden): Ver detalles, Vista Rápida, Imprimir Ticket,
       separador, Aprobar/Marcar pendiente y Copiar código.
       El mismo menú se reutiliza para "Aprobar todos" (solo aprobar) y para
       filas: cada botón lleva data-cc-menu-accion + data-id.
    */

    var menuFlotante = $('#cc-row-menu');

    function cerrarMenu() {
        if (menuFlotante) { menuFlotante.hidden = true; }
        $$('.cc-actions-btn[aria-expanded="true"]').forEach(function (b) {
            b.setAttribute('aria-expanded', 'false');
        });
    }

    function abrirMenu(btn, id) {
        var m = buscarMovimiento(id);
        if (!m || !menuFlotante) { return; }

        var pendiente = m.estado !== 'aprobado';
        var icono = function (nombre) {
            return '<span class="cc-menu-ic" aria-hidden="true"><svg class="icon"><use href="#i-' + nombre + '"></use></svg></span>';
        };
        menuFlotante.innerHTML = '' +
            '<button type="button" role="menuitem" data-cc-menu-accion="ver" data-id="' + esc(m.id) + '">' + icono('ojo') + ' Ver detalles</button>' +
            '<button type="button" role="menuitem" data-cc-menu-accion="rapida" data-id="' + esc(m.id) + '">' + icono('ojo') + ' Vista Rápida</button>' +
            '<button type="button" role="menuitem" data-cc-menu-accion="ticket" data-id="' + esc(m.id) + '">' + icono('impresora') + ' Imprimir Ticket</button>' +
            '<div class="cc-row-sep" role="separator"></div>' +
            (pendiente
                ? '<button type="button" role="menuitem" data-cc-menu-accion="aprobar" data-id="' + esc(m.id) + '">' + icono('check') + ' Aprobar movimiento</button>'
                : '<button type="button" role="menuitem" data-cc-menu-accion="reabrir" data-id="' + esc(m.id) + '">' + icono('reloj') + ' Marcar pendiente</button>') +
            '<button type="button" role="menuitem" data-cc-menu-accion="copiar" data-id="' + esc(m.id) + '">' + icono('copiar') + ' Copiar código</button>';

        menuFlotante.style.left = '0px';
        menuFlotante.style.top = '0px';
        menuFlotante.hidden = false;

        var r = btn.getBoundingClientRect();
        var mw = menuFlotante.offsetWidth;
        var mh = menuFlotante.offsetHeight;
        var left = Math.max(8, Math.min(window.innerWidth - mw - 8, r.right - mw));
        var top = r.bottom + 6;
        if (top + mh > window.innerHeight - 8) { top = Math.max(8, r.top - mh - 6); }

        menuFlotante.style.left = left + 'px';
        menuFlotante.style.top = top + 'px';
        btn.setAttribute('aria-expanded', 'true');
    }

    /**
     * Cambia el estado de un movimiento y mantiene coherentes los campos de
     * aprobación: al aprobar guarda quién y cuándo; al reabrir los limpia.
     */
    function cambiarEstado(m, estado) {
        m.estado = estado;
        if (estado === 'aprobado') {
            m.aprobado_por = m.aprobado_por || USUARIO_ACTUAL;
            m.aprobado_el = m.aprobado_el || (hoyISO() + ' ' + ahoraHora());
        } else {
            m.aprobado_por = '';
            m.aprobado_el = '';
        }
    }

    function aprobarMovimiento(id, estado) {
        var m = buscarMovimiento(id);
        if (!m) { return; }
        cambiarEstado(m, estado);
        guardar();
        renderAll();
        toast(estado === 'aprobado' ? 'Movimiento aprobado.' : 'Movimiento marcado como pendiente.', 'ok');
    }

    var tbody = $('#cc-tabla-body');
    if (tbody) {
        tbody.addEventListener('click', function (e) {
            var copiarBtn = e.target.closest ? e.target.closest('[data-cc-copiar]') : null;
            if (copiarBtn) {
                copiar(copiarBtn.getAttribute('data-cc-copiar'), 'Código copiado.');
                return;
            }
            var btn = e.target.closest ? e.target.closest('[data-cc-menu]') : null;
            if (btn) {
                e.stopPropagation();
                var abierto = btn.getAttribute('aria-expanded') === 'true';
                cerrarMenu();
                if (!abierto) { abrirMenu(btn, btn.getAttribute('data-cc-menu')); }
            }
        });
    }

    if (menuFlotante) {
        menuFlotante.addEventListener('click', function (e) {
            var item = e.target.closest ? e.target.closest('[data-cc-menu-accion]') : null;
            if (!item) { return; }
            var accion = item.getAttribute('data-cc-menu-accion');
            var id = item.getAttribute('data-id');
            var m = buscarMovimiento(id);
            cerrarMenu();
            if (!m) { return; }
            if (accion === 'aprobar') { aprobarMovimiento(id, 'aprobado'); }
            else if (accion === 'reabrir') { aprobarMovimiento(id, 'pendiente'); }
            else if (accion === 'copiar') { copiar(m.codigo, 'Código copiado.'); }
            else if (accion === 'ver') { irADetalle(m); }
            else if (accion === 'rapida') { abrirVistaRapida(m); }
            else if (accion === 'ticket') { if (window.CajaChicaTicket) { window.CajaChicaTicket.abrir(m); } }
        });
    }

    document.addEventListener('click', function (e) {
        if (!menuFlotante || menuFlotante.hidden) { return; }
        if (menuFlotante.contains(e.target)) { return; }
        if (e.target.closest && e.target.closest('[data-cc-menu]')) { return; }
        cerrarMenu();
    });

    window.addEventListener('resize', cerrarMenu);
    window.addEventListener('scroll', function () {
        if (menuFlotante && !menuFlotante.hidden) { cerrarMenu(); }
    }, true);

    /* ---------------- Ver detalles / Vista rápida / Ticket ----------------
       - Ver detalles: navega a /caja-chica/movimiento/{id} (página propia).
       - Vista Rápida: modal #cc-modal-rapida con resumen y accesos directos.
       - Imprimir Ticket: delega en CajaChicaTicket.abrir() (modal + impresión).
    */

    function normalizarMov(m) {
        if (window.CajaChicaTicket && window.CajaChicaTicket.normalizar) {
            return window.CajaChicaTicket.normalizar(m);
        }
        return m;
    }

    function urlDetalle(m) {
        return BASE_DETALLE + '/' + encodeURIComponent(m.id);
    }

    function irADetalle(m) {
        window.location.href = urlDetalle(m);
    }

    var modalRapida = $('#cc-modal-rapida');
    var rapidaBody = $('#cc-rapida-body');
    var rapidaSub = $('#cc-rapida-sub');
    var rapidaDetalle = $('#cc-rapida-detalle');
    var rapidaTicket = $('#cc-rapida-ticket');
    var rapidaActual = null;

    function itemRapida(label, valor) {
        return '<div class="cc-rapida-item"><dt>' + esc(label) + '</dt><dd>' + esc(valor) + '</dd></div>';
    }

    function abrirVistaRapida(m) {
        if (!modalRapida || !rapidaBody) { return; }
        var n = normalizarMov(m);
        var esEntrada = n.tipo === 'entrada';
        rapidaActual = m;

        if (rapidaSub) {
            rapidaSub.textContent = 'Movimiento #' + n.codigo + ' · ' + (esEntrada ? 'Entrada' : 'Salida');
        }
        if (rapidaDetalle) {
            rapidaDetalle.setAttribute('href', urlDetalle(m));
        }

        rapidaBody.innerHTML = '' +
            '<div class="cc-rapida-top">' +
                '<div class="cc-rapida-tags">' +
                    '<span class="cc-rapida-code">#' + esc(n.codigo) + '</span>' +
                    '<span class="cc-tipo cc-tipo--' + (esEntrada ? 'entrada' : 'salida') + '">' +
                        '<svg class="icon" aria-hidden="true"><use href="#i-' + (esEntrada ? 'entrada-circulo' : 'salida-circulo') + '"></use></svg>' +
                        (esEntrada ? 'Entrada' : 'Salida') +
                    '</span>' +
                    '<span class="cc-estado cc-estado--' + (n.estado === 'aprobado' ? 'aprobado' : 'pendiente') + '">' +
                        '<svg class="icon" aria-hidden="true"><use href="#i-' + (n.estado === 'aprobado' ? 'check' : 'reloj') + '"></use></svg>' +
                        (n.estado === 'aprobado' ? 'Aprobado' : 'Pendiente') +
                    '</span>' +
                '</div>' +
                '<strong class="cc-rapida-monto ' + (esEntrada ? 'is-in' : 'is-out') + '">' +
                    (esEntrada ? '+' : '-') + ' ' + money(n.monto) +
                '</strong>' +
            '</div>' +
            '<dl class="cc-rapida-grid">' +
                itemRapida('Fecha', fechaCorta(n.fecha) + ' · ' + n.hora) +
                itemRapida('Categoría', n.categoria) +
                itemRapida('Usuario responsable', n.usuario) +
                itemRapida('Comprobante', n.comprobante || 'No registrado') +
                itemRapida('Crédito fiscal', n.credito_fiscal) +
                itemRapida('Sucursal', n.sucursal) +
            '</dl>' +
            '<div class="cc-rapida-desc"><span>Descripción</span><p>' + esc(n.descripcion) + '</p></div>' +
            '<div class="cc-rapida-desc"><span>Observaciones</span><p>' + esc(n.observaciones) + '</p></div>';

        modalRapida.hidden = false;
    }

    function cerrarVistaRapida() {
        if (modalRapida && !modalRapida.hidden) { modalRapida.hidden = true; }
    }

    if (modalRapida) {
        modalRapida.addEventListener('click', function (e) {
            if (e.target === modalRapida) { cerrarVistaRapida(); }
        });
    }
    var rapidaCerrar = $('#cc-rapida-cerrar');
    var rapidaOk = $('#cc-rapida-ok');
    if (rapidaCerrar) { rapidaCerrar.addEventListener('click', cerrarVistaRapida); }
    if (rapidaOk) { rapidaOk.addEventListener('click', cerrarVistaRapida); }
    if (rapidaTicket) {
        rapidaTicket.addEventListener('click', function () {
            var m = rapidaActual;
            cerrarVistaRapida();
            if (m && window.CajaChicaTicket) { window.CajaChicaTicket.abrir(m); }
        });
    }

    /* ---------------- Controles de filtro ---------------- */

    var inputFecha = $('#cc-fecha');
    var btnHoy = $('#cc-solo-hoy');
    var switchEquipo = $('#cc-switch-equipo');
    var equipoDetalle = $('#cc-equipo-detalle');
    var selectMostrar = $('#cc-mostrar');
    var inputBuscar = $('#cc-buscar');
    var tabsFiltro = $$('[data-cc-filtro]');

    function pintarBotonHoy() {
        if (!btnHoy) { return; }
        var esHoy = fechaFiltro === hoyISO();
        btnHoy.classList.toggle('is-active', esHoy);
        btnHoy.setAttribute('aria-pressed', esHoy ? 'true' : 'false');
    }

    if (inputFecha) {
        inputFecha.addEventListener('change', function () {
            fechaFiltro = inputFecha.value || '';
            pintarBotonHoy();
            renderAll();
        });
    }

    if (btnHoy) {
        btnHoy.addEventListener('click', function () {
            var hoy = hoyISO();
            if (fechaFiltro === hoy) {
                fechaFiltro = '';
                if (inputFecha) { inputFecha.value = ''; }
                toast('Mostrando todo el historial.', 'ok');
            } else {
                fechaFiltro = hoy;
                if (inputFecha) { inputFecha.value = hoy; }
            }
            pintarBotonHoy();
            renderAll();
        });
    }

    if (switchEquipo) {
        switchEquipo.addEventListener('click', function () {
            verEquipo = !verEquipo;
            switchEquipo.classList.toggle('is-on', verEquipo);
            switchEquipo.setAttribute('aria-checked', verEquipo ? 'true' : 'false');
            if (equipoDetalle) {
                equipoDetalle.textContent = verEquipo ? 'Mostrando todo el equipo' : 'Mostrando solo tus movimientos';
            }
            renderAll();
        });
    }

    function activarFiltro(valor) {
        filtro = valor;
        tabsFiltro.forEach(function (t) {
            var activo = t.getAttribute('data-cc-filtro') === valor;
            t.classList.toggle('is-active', activo);
            t.setAttribute('aria-pressed', activo ? 'true' : 'false');
        });
    }

    tabsFiltro.forEach(function (tab) {
        tab.addEventListener('click', function () {
            activarFiltro(tab.getAttribute('data-cc-filtro'));
            renderAll();
        });
    });

    if (selectMostrar) {
        selectMostrar.addEventListener('change', function () {
            limite = parseInt(selectMostrar.value, 10) || 25;
            renderAll();
        });
    }

    if (inputBuscar) {
        inputBuscar.addEventListener('input', function () {
            busqueda = inputBuscar.value;
            renderAll();
        });
    }

    /* ---------------- Acciones de la cabecera ----------------
       Copiar PIN, Ventas (próximamente), Exportar CSV (descarga real según
       los filtros activos), Finanzas (próximamente) y Aprobar todos.
    */

    var btnPin = $('#cc-copiar-pin');
    if (btnPin) {
        btnPin.addEventListener('click', function () {
            var pin = $('#cc-pin');
            copiar(pin ? pin.textContent.trim() : '', 'PIN copiado.');
        });
    }

    function exportarCsv() {
        var filas = aplicarFiltro(visiblesBase());
        if (filas.length === 0) {
            toast('No hay movimientos para exportar.', 'warn');
            return;
        }

        var lineas = [['Código', 'Fecha', 'Hora', 'Tipo', 'Categoría', 'Descripción', 'Comprobante', 'Monto', 'Usuario', 'Pago a', 'Estado']];
        filas.forEach(function (m) {
            lineas.push([
                m.codigo,
                fechaCorta(m.fecha),
                m.hora || '',
                m.tipo === 'entrada' ? 'Entrada' : 'Salida',
                m.categoria,
                m.descripcion,
                m.comprobante || '',
                (Number(m.monto) || 0).toFixed(2),
                m.usuario,
                m.pago_a || 'N/A',
                m.estado === 'aprobado' ? 'Aprobado' : 'Pendiente'
            ]);
        });

        var csv = lineas.map(function (fila) {
            return fila.map(function (celda) {
                return '"' + String(celda == null ? '' : celda).replace(/"/g, '""') + '"';
            }).join(',');
        }).join('\r\n');

        var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'caja-chica-' + (fechaFiltro || 'historial') + '.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
        toast('CSV exportado (' + filas.length + ' movimiento' + (filas.length === 1 ? '' : 's') + ').', 'ok');
    }

    var btnExportar = $('#cc-exportar');
    if (btnExportar) { btnExportar.addEventListener('click', exportarCsv); }

    var btnAprobarTodos = $('#cc-aprobar-todos');
    if (btnAprobarTodos) {
        btnAprobarTodos.addEventListener('click', function () {
            var base = visiblesBase();
            var pendientes = base.filter(function (m) { return m.estado === 'pendiente'; });
            if (pendientes.length === 0) {
                toast('No hay movimientos pendientes por aprobar.', 'ok');
                return;
            }
            pendientes.forEach(function (m) { cambiarEstado(m, 'aprobado'); });
            guardar();
            renderAll();
            toast(pendientes.length + ' movimiento' + (pendientes.length === 1 ? '' : 's') + ' aprobado' + (pendientes.length === 1 ? '' : 's') + '.', 'ok');
        });
    }

    var btnUrgente = $('#cc-urgente');
    if (btnUrgente) {
        btnUrgente.addEventListener('click', function () {
            toast('No hay avisos urgentes en Caja Chica.', 'ok');
        });
    }

    /* ---------------- Modal de Ingreso / Egreso ----------------
       Valida categoría, monto (> 0) y descripción; el monto se firma según el
       tipo (entrada positivo / salida negativo) para que los KPIs cuadren.
       El nuevo movimiento queda "pendiente" y se guarda en localStorage.
    */

    var modalMov = $('#cc-modal-mov');
    var formMov = $('#cc-form-mov');
    var modalTitulo = $('#cc-modal-titulo');
    var modalSub = $('#cc-modal-sub');
    var movTipo = $('#cc-mov-tipo');
    var movCategoria = $('#cc-mov-categoria');
    var movMonto = $('#cc-mov-monto');
    var movDescripcion = $('#cc-mov-descripcion');
    var movUsuario = $('#cc-mov-usuario');
    var movPago = $('#cc-mov-pago');
    var movError = $('#cc-mov-error');
    var modalCerrar = $('#cc-modal-cerrar');
    var modalCancelar = $('#cc-mov-cancelar');

    function abrirModalMov(tipo) {
        if (!modalMov) { return; }
        var esEntrada = tipo !== 'salida';

        if (movTipo) { movTipo.value = esEntrada ? 'entrada' : 'salida'; }
        if (modalTitulo) { modalTitulo.textContent = esEntrada ? 'Registrar ingreso' : 'Registrar egreso'; }
        if (modalSub) { modalSub.textContent = 'El movimiento queda pendiente de aprobación.'; }

        if (movCategoria) {
            var opciones = esEntrada ? CATEGORIAS.entrada : CATEGORIAS.salida;
            movCategoria.innerHTML = opciones.map(function (c) {
                return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
            }).join('');
            movCategoria.value = opciones[0];
        }

        if (movMonto) { movMonto.value = ''; }
        if (movDescripcion) { movDescripcion.value = ''; }
        if (movUsuario) { movUsuario.value = USUARIO_ACTUAL; }
        if (movPago) { movPago.value = 'N/A'; }
        if (movError) { movError.hidden = true; }

        modalMov.hidden = false;
        if (movMonto) { movMonto.focus(); }
    }

    function cerrarModalMov() {
        if (modalMov && !modalMov.hidden) { modalMov.hidden = true; }
    }

    $$('[data-cc-accion]').forEach(function (btn) {
        var clave = btn.getAttribute('data-cc-accion');
        if (clave !== 'ingreso' && clave !== 'egreso') { return; }
        btn.addEventListener('click', function () {
            abrirModalMov(clave === 'ingreso' ? 'entrada' : 'salida');
        });
    });

    if (modalCerrar) { modalCerrar.addEventListener('click', cerrarModalMov); }
    if (modalCancelar) { modalCancelar.addEventListener('click', cerrarModalMov); }
    if (modalMov) {
        modalMov.addEventListener('click', function (e) {
            if (e.target === modalMov) { cerrarModalMov(); }
        });
    }
    [movMonto, movDescripcion, movCategoria].forEach(function (campo) {
        if (!campo) { return; }
        campo.addEventListener('input', function () {
            if (movError && !movError.hidden) { movError.hidden = true; }
        });
        campo.addEventListener('change', function () {
            if (movError && !movError.hidden) { movError.hidden = true; }
        });
    });

    function siguienteId() {
        return movimientos.reduce(function (max, m) {
            return Math.max(max, parseInt(m.id, 10) || 0);
        }, 46000) + 1;
    }

    function siguienteComprobante() {
        var max = 0;
        movimientos.forEach(function (m) {
            var match = /MOV-(\d+)/i.exec(m.comprobante || '');
            if (match) { max = Math.max(max, parseInt(match[1], 10) || 0); }
        });
        var num = String(max + 1);
        while (num.length < 4) { num = '0' + num; }
        return 'MOV-' + num;
    }

    if (formMov) {
        formMov.addEventListener('submit', function (e) {
            e.preventDefault();

            var tipo = movTipo ? movTipo.value : 'entrada';
            var categoria = movCategoria ? movCategoria.value : '';
            var monto = parseFloat(movMonto ? movMonto.value : '');
            var descripcion = movDescripcion ? movDescripcion.value.trim() : '';

            if (!categoria || !(monto > 0) || !descripcion) {
                if (movError) { movError.hidden = false; }
                if (!(monto > 0) && movMonto) { movMonto.focus(); }
                else if (!descripcion && movDescripcion) { movDescripcion.focus(); }
                return;
            }

            var id = siguienteId();
            var montoFirmado = (tipo === 'salida' ? -1 : 1) * Math.abs(monto);

            movimientos.unshift({
                id: id,
                codigo: String(id),
                fecha: hoyISO(),
                hora: ahoraHora(),
                tipo: tipo,
                categoria: categoria,
                descripcion: descripcion,
                comprobante: siguienteComprobante(),
                monto: Number(montoFirmado.toFixed(2)),
                usuario: USUARIO_ACTUAL,
                pago_a: (movPago && movPago.value.trim()) ? movPago.value.trim() : 'N/A',
                estado: 'pendiente',
                observaciones: 'Movimiento registrado desde Caja Chica.',
                credito_fiscal: 'No aplica',
                adjunto: null,
                sucursal: (datos.caja && datos.caja.sucursal) || 'Casa Matriz · Sucursal Central',
                empleado: '',
                proveedor: '',
                aprobado_por: '',
                creado_el: hoyISO() + ' ' + ahoraHora(),
                aprobado_el: ''
            });

            guardar();
            cerrarModalMov();

            // Limpia filtros para que el movimiento recién creado quede visible arriba.
            fechaFiltro = '';
            if (inputFecha) { inputFecha.value = ''; }
            pintarBotonHoy();
            busqueda = '';
            if (inputBuscar) { inputBuscar.value = ''; }
            activarFiltro('todas');
            renderAll();

            toast((tipo === 'entrada' ? 'Ingreso registrado' : 'Egreso registrado') + '. Código ' + id + '.', 'ok');
        });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') { return; }
        if (modalMov && !modalMov.hidden) { cerrarModalMov(); return; }
        if (modalRapida && !modalRapida.hidden) { cerrarVistaRapida(); return; }
        if (menuFlotante && !menuFlotante.hidden) { cerrarMenu(); }
    });

    /* ---------------- Inicio ---------------- */
    if (movUsuario) { movUsuario.value = USUARIO_ACTUAL; }
    pintarBotonHoy();
    renderAll();
})();
