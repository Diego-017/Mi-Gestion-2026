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

    /* Catálogo de categorías de Caja Chica: { nombre, ayuda }.
       "ayuda" es la descripción que se muestra bajo el select (estilo referencia). */
    var CATEGORIAS = {
        entrada: [
            { nombre: 'Apertura del día', ayuda: 'Fondo inicial entregado para iniciar operaciones y dar cambio.' },
            { nombre: 'Deuda clientes', ayuda: 'Pagos o abonos de clientes con saldo pendiente.' },
            { nombre: 'Entrada de envíos a domicilio', ayuda: 'Cobros de envíos o entregas a domicilio.' },
            { nombre: 'Errores de apertura', ayuda: 'Correcciones de diferencias detectadas al abrir caja.' },
            { nombre: 'Ingreso efectivo proveedores', ayuda: 'Efectivo recibido de proveedores (devoluciones o anticipos).' },
            { nombre: 'Ingreso deudas asociados', ayuda: 'Pagos de deudas de asociados o socios.' },
            { nombre: 'Ingresos RapiBAC LP 041120', ayuda: 'Cobros RapiBAC de la sucursal LP (Las Palmeras).' },
            { nombre: 'Ingresos RapiBAC LU 0411121', ayuda: 'Cobros RapiBAC de la sucursal LU.' },
            { nombre: 'Ingresos RapiBAC VH 0411122', ayuda: 'Cobros RapiBAC de la sucursal VH.' },
            { nombre: 'Otros ingresos', ayuda: 'Ingresos que no encajan en otra categoría.' },
            { nombre: 'Pago de recibo servicios', ayuda: 'Pagos recibidos por servicios (agua, luz, etc.).' },
            { nombre: 'Préstamos recibidos', ayuda: 'Dinero recibido en préstamo para la operación.' },
            { nombre: 'Reposición efectivo', ayuda: 'Efectivo repuesto para sencillo o cambio de caja.' },
            { nombre: 'Servicios', ayuda: 'Cobros por servicios prestados en el POS.' },
            { nombre: 'Sobrante de arqueo', ayuda: 'Diferencia a favor detectada en el arqueo.' },
            { nombre: 'Sobrante de venta', ayuda: 'Excedente de efectivo al cerrar una venta.' },
            { nombre: 'Tarjetas de crédito', ayuda: 'Ingresos cobrados con tarjeta de crédito.' },
            { nombre: 'Transferencias de cajas', ayuda: 'Efectivo recibido desde otra caja.' },
            { nombre: 'Venta sistema POS', ayuda: 'Ventas registradas directamente en el POS.' },
            { nombre: 'Ventas 2 del sistema gestión', ayuda: 'Ventas registradas en el sistema de gestión.' },
            { nombre: 'Abono cliente en efectivo', ayuda: 'Abonos en efectivo de clientes.' },
            { nombre: 'Cobro de créditos', ayuda: 'Cuotas o saldos de créditos otorgados.' },
            { nombre: 'Devolución de proveedor', ayuda: 'Reembolso en efectivo de un proveedor.' },
            { nombre: 'Reintegro de empleado', ayuda: 'Devolución de efectivo por parte de un empleado.' }
        ],
        salida: [
            { nombre: 'Agua', ayuda: 'Pago del servicio de agua.' },
            { nombre: 'Alquiler', ayuda: 'Pago de alquiler de local, bodega u oficina.' },
            { nombre: 'Compensación variable', ayuda: 'Pagos por compensación variable al personal.' },
            { nombre: 'Consumos', ayuda: 'Gastos por consumos varios de la operación.' },
            { nombre: 'Contabilidad: contador', ayuda: 'Honorarios del contador o servicios contables.' },
            { nombre: 'Crédito LP', ayuda: 'Egresos por créditos de la sucursal LP.' },
            { nombre: 'Créditos Clientes', ayuda: 'Desembolsos o pagos de créditos a clientes.' },
            { nombre: 'Créditos LU', ayuda: 'Egresos por créditos de la sucursal LU.' },
            { nombre: 'Créditos VH', ayuda: 'Egresos por créditos de la sucursal VH.' },
            { nombre: 'Devolución productos cliente', ayuda: 'Reembolso al cliente por devolución de productos.' },
            { nombre: 'Egresos RapiBAC LP 041120', ayuda: 'Egresos RapiBAC de la sucursal LP (Las Palmeras).' },
            { nombre: 'Egresos RapiBAC LU 0411121', ayuda: 'Egresos RapiBAC de la sucursal LU.' },
            { nombre: 'Egresos RapiBAC VH 0411122', ayuda: 'Egresos RapiBAC de la sucursal VH.' },
            { nombre: 'Energía Eléctrica', ayuda: 'Pago del servicio de energía eléctrica.' },
            { nombre: 'Envío domicilio', ayuda: 'Pago por envíos o entregas a domicilio.' },
            { nombre: 'Errores de apertura', ayuda: 'Correcciones de diferencias detectadas al abrir caja.' },
            { nombre: 'Gastos de hogar', ayuda: 'Gastos de hogar o casa.' },
            { nombre: 'Gastos operativos', ayuda: 'Gastos operativos del negocio.' },
            { nombre: 'Impuestos', ayuda: 'Pago de impuestos.' },
            { nombre: 'Internet', ayuda: 'Pago del servicio de internet.' },
            { nombre: 'IVA (Impuesto al Valor Agregado)', ayuda: 'Pago de IVA o impuestos al valor agregado.' },
            { nombre: 'Pago a proveedores', ayuda: 'Pagos en efectivo a proveedores.' },
            { nombre: 'Pago a tarjeta de crédito', ayuda: 'Pago de la tarjeta de crédito.' },
            { nombre: 'Pérdidas', ayuda: 'Pérdidas o faltantes de efectivo.' },
            { nombre: 'Préstamo efectivo desembolso', ayuda: 'Desembolso de préstamos en efectivo.' },
            { nombre: 'Préstamos venta productos', ayuda: 'Préstamos para venta de productos.' },
            { nombre: 'Remesas', ayuda: 'Gastos o envíos por remesas.' },
            { nombre: 'Retiro efectivo encargado', ayuda: 'Retiro de efectivo por el encargado.' },
            { nombre: 'Retiros Tigo Money', ayuda: 'Retiros realizados por Tigo Money.' },
            { nombre: 'Salarios', ayuda: 'Pago de salarios al personal.' },
            { nombre: 'Salida intersucursal', ayuda: 'Traslado de efectivo entre sucursales.' },
            { nombre: 'Subsidios canjeo', ayuda: 'Entrega de efectivo por canje de subsidios.' },
            { nombre: 'Transferencias caja', ayuda: 'Transferencias entre cajas.' },
            { nombre: 'Transferencia QR Agrícola', ayuda: 'Transferencias por QR de Agrícola.' },
            { nombre: 'Transporte de personal', ayuda: 'Gastos de transporte del personal.' },
            { nombre: 'Venta estaba pendiente hacer', ayuda: 'Ventas que estaban pendientes de realizar.' },
            { nombre: 'Ventas no realizadas', ayuda: 'Ajustes por ventas no realizadas.' },
            { nombre: 'Vouchers', ayuda: 'Pago o emisión de vouchers.' },
            { nombre: 'Gasto / Mensajería', ayuda: 'Pagos por envíos, motorizados o mensajería.' },
            { nombre: 'Retiro parcial a bóveda', ayuda: 'Traslado de excedente de efectivo a caja fuerte.' },
            { nombre: 'Gasto / Papelería', ayuda: 'Compra de recibos, folders, papel u otros insumos.' },
            { nombre: 'Vale de empleado', ayuda: 'Entrega de vale o adelanto a un empleado.' },
            { nombre: 'Gasto / Servicios', ayuda: 'Pago de servicios (agua, luz, internet, etc.).' },
            { nombre: 'Devolución a cliente', ayuda: 'Reembolso en efectivo a un cliente.' },
            { nombre: 'Compra de sencillo', ayuda: 'Cambio de billetes por moneda fraccionaria.' },
            { nombre: 'Otro egreso', ayuda: 'Salidas que no encajan en otra categoría.' }
        ]
    };

    var PROVEEDORES = [
        'Compra directa / Sin proveedor fijo',
        'Mensajería Expresa',
        'Librería Central',
        'Distribuidora El Sol',
        'Otro proveedor'
    ];

    var EMPLEADOS = [
        'Administrador',
        'Martín Vásquez',
        'María Fernanda López',
        'Carlos Méndez',
        'Ana Ramírez'
    ];

    /* Plantillas rápidas del ingreso: precargan categoría, monto, descripción
       y, si aplica, activan el switch de proveedor o empleado. */
    var PLANTILLAS = {
        apertura: {
            categoria: 'Apertura del día',
            monto: 100,
            descripcion: 'Fondo inicial de caja — apertura del día',
            observaciones: 'Fondo inicial entregado para iniciar operaciones y dar cambio.'
        },
        sencillo: {
            categoria: 'Reposición efectivo',
            monto: 20,
            descripcion: 'Sencillo para cambio de caja'
        },
        fondo: {
            categoria: 'Reposición efectivo',
            monto: 50,
            descripcion: 'Fondo extra para sencillo y cambio'
        },
        reintegro: {
            categoria: 'Reintegro de empleado',
            descripcion: 'Reintegro de efectivo por parte de empleado',
            empleado: true
        },
        devolucion: {
            categoria: 'Devolución de proveedor',
            descripcion: 'Devolución en efectivo de proveedor',
            proveedor: true
        }
    };

    function opcionesCategoria(tipo) {
        return CATEGORIAS[tipo === 'salida' ? 'salida' : 'entrada'];
    }

    function ayudaCategoria(tipo, nombre) {
        var lista = opcionesCategoria(tipo);
        for (var i = 0; i < lista.length; i++) {
            if (lista[i].nombre === nombre) { return lista[i].ayuda; }
        }
        return '';
    }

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

    /* ---------------- Modal de Ingreso / Egreso (optimizado) ----------------
       Formulario tipo referencia: monto + conteo de billetes, categoría con
       ayuda, forma de ingreso, caja destino, comprobante (autogenerar / manual
       / sin), fecha, descripción, switches de proveedor (F4) y empleado (F8),
       adjunto (clic o Ctrl+V), observaciones e impacto en vivo en caja.

       Atajos con el modal abierto: F2 categoría, F4 proveedor, F8 empleado,
       F10 guardar, Esc cerrar. El movimiento queda "pendiente" y se guarda en
       localStorage; "Guardar y registrar otro" reinicia el formulario y
       "Guardar e imprimir recibo" abre el ticket compartido.
    */

    var modalMov = $('#cc-modal-mov');
    var modalDialog = $('#cc-mov-dialog');
    var formMov = $('#cc-form-mov');
    var modalTitulo = $('#cc-modal-titulo');
    var modalSub = $('#cc-modal-sub');
    var movHeroPill = $('#cc-mov-pill');
    var movHeroUse = $('#cc-mov-hero-use');
    var movVolver = $('#cc-mov-volver');
    var movTemplates = $('#cc-mov-templates');
    var movTipo = $('#cc-mov-tipo');
    var movCategoria = $('#cc-mov-categoria');
    var catHint = $('#cc-cat-hint');
    var movMonto = $('#cc-mov-monto');
    var movDescripcion = $('#cc-mov-descripcion');
    var movComprobante = $('#cc-mov-comprobante');
    var movAutogen = $('#cc-mov-autogen');
    var movSinComp = $('#cc-mov-sincomp');
    var movFecha = $('#cc-mov-fecha');
    var movObs = $('#cc-mov-obs');
    var movPago = $('#cc-mov-pago');
    var movPagoWrap = $('#cc-mov-pago-wrap');
    var movPagoTexto = $('#cc-mov-pago-texto');
    var movFormaWrap = $('#cc-mov-forma-wrap');
    var formaBtns = $$('[data-cc-forma]');
    var movSwProv = $('#cc-mov-sw-proveedor');
    var movProvSelect = $('#cc-mov-proveedor');
    var movSwEmp = $('#cc-mov-sw-empleado');
    var movEmpSelect = $('#cc-mov-empleado');
    var movAdjunto = $('#cc-mov-adjunto');
    var movAdjuntoTxt = $('#cc-mov-adjunto-txt');
    var movError = $('#cc-mov-error');
    var movGuardarTxt = $('#cc-mov-guardar-txt');
    var btnOtro = $('#cc-mov-otro');
    var btnImprimir = $('#cc-mov-imprimir');
    var modalCancelar = $('#cc-mov-cancelar');
    var impactSaldo = $('#cc-impact-saldo');
    var impactDelta = $('#cc-impact-delta');
    var impactDeltaLabel = $('#cc-impact-delta-label');
    var impactNuevo = $('#cc-impact-nuevo');
    var noticeBox = $('#cc-mov-notice');
    var noticeTxt = $('#cc-mov-notice-txt');
    var sumCategoria = $('#cc-sum-categoria');
    var sumComprobante = $('#cc-sum-comprobante');
    var sumOperador = $('#cc-sum-operador');
    var saldoBase = Number((datos.caja && datos.caja.efectivo_esperado) || 0);
    var formaIngreso = 'Efectivo';
    var adjuntoNombre = null;

    function esEntradaActual() {
        return !movTipo || movTipo.value !== 'salida';
    }

    function montoActual() {
        var v = parseFloat(movMonto ? movMonto.value : '');
        return isFinite(v) && v > 0 ? v : 0;
    }

    function ocultarError() {
        if (movError && !movError.hidden) { movError.hidden = true; }
    }

    function setSwitch(btn, select, activo) {
        if (btn) {
            btn.classList.toggle('is-on', activo);
            btn.setAttribute('aria-checked', activo ? 'true' : 'false');
        }
        if (select) { select.hidden = !activo; }
    }

    function swProvActivo() { return !!(movSwProv && movSwProv.classList.contains('is-on')); }
    function swEmpActivo() { return !!(movSwEmp && movSwEmp.classList.contains('is-on')); }

    function poblarSelects() {
        if (movProvSelect && !movProvSelect.options.length) {
            movProvSelect.innerHTML = PROVEEDORES.map(function (p) {
                return '<option value="' + esc(p) + '">' + esc(p) + '</option>';
            }).join('');
        }
        if (movEmpSelect && !movEmpSelect.options.length) {
            movEmpSelect.innerHTML = EMPLEADOS.map(function (e) {
                return '<option value="' + esc(e) + '">' + esc(e) + '</option>';
            }).join('');
        }
    }

    function pintarCategoriaHint() {
        if (!catHint || !movCategoria) { return; }
        var tipo = movTipo ? movTipo.value : 'entrada';
        catHint.textContent = ayudaCategoria(tipo, movCategoria.value) || 'Selecciona una categoría para ver su descripción.';
    }

    function alternarAutoComprobante() {
        if (!movComprobante) { return; }
        var auto = !!(movAutogen && movAutogen.checked);
        var sin = !!(movSinComp && movSinComp.checked);
        if (auto && sin && movSinComp) { movSinComp.checked = false; sin = false; }

        if (auto) {
            movComprobante.value = '';
            movComprobante.disabled = true;
            movComprobante.placeholder = 'Se generará al guardar (' + siguienteComprobante() + ')';
        } else if (sin) {
            movComprobante.value = '';
            movComprobante.disabled = true;
            movComprobante.placeholder = 'Sin comprobante';
        } else {
            movComprobante.disabled = false;
            movComprobante.placeholder = 'Ej. REC-0042 o folio DTE';
        }
        actualizarResumen();
    }

    function actualizarResumen() {
        if (sumCategoria) { sumCategoria.textContent = (movCategoria && movCategoria.value) || '—'; }
        if (sumOperador) { sumOperador.textContent = USUARIO_ACTUAL; }
        if (sumComprobante) {
            if (movSinComp && movSinComp.checked) {
                sumComprobante.textContent = 'Sin comprobante';
            } else if (movAutogen && movAutogen.checked) {
                sumComprobante.textContent = 'Auto al guardar (' + siguienteComprobante() + ')';
            } else {
                sumComprobante.textContent = (movComprobante && movComprobante.value.trim()) || 'Sin comprobante';
            }
        }
    }

    function actualizarImpacto() {
        var esEntrada = esEntradaActual();
        var monto = montoActual();
        var afectaEfectivo = esEntrada ? formaIngreso === 'Efectivo' : true;
        var delta = esEntrada ? monto : -monto;
        var nuevo = saldoBase + (afectaEfectivo ? delta : 0);
        var signo = delta < 0 ? '-' : '+';
        var label = esEntrada
            ? (formaIngreso === 'Efectivo' ? 'Ingreso en efectivo' : 'Ingreso por transferencia')
            : 'Egreso en efectivo';

        if (impactSaldo) { impactSaldo.textContent = money(saldoBase); }
        if (impactDelta) {
            impactDelta.textContent = signo + money(Math.abs(delta));
            impactDelta.className = delta < 0 ? 'is-out' : (monto > 0 ? 'is-in' : '');
        }
        if (impactDeltaLabel) { impactDeltaLabel.textContent = label; }
        if (impactNuevo) { impactNuevo.textContent = money(nuevo); }

        if (noticeBox && noticeTxt) {
            if (esEntrada && formaIngreso !== 'Efectivo') {
                noticeTxt.textContent = 'El ingreso por transferencia no modifica el efectivo de caja; igualmente requiere aprobación.';
            } else if (monto >= 200) {
                noticeTxt.textContent = 'Este monto (' + money(monto) + ') requiere visto bueno de un supervisor.';
            } else {
                noticeTxt.textContent = 'Montos iguales o mayores a $200.00 quedan pendientes de visto bueno.';
            }
            noticeBox.classList.toggle('is-strong', monto >= 200 || !afectaEfectivo);
        }
    }

    function actualizarAdjunto() {
        if (movAdjuntoTxt) {
            movAdjuntoTxt.textContent = adjuntoNombre
                ? 'Archivo listo: ' + adjuntoNombre
                : 'Haz clic para subir imagen/PDF o pega una captura con Ctrl+V';
        }
        var drop = $('#cc-mov-drop');
        if (drop) { drop.classList.toggle('is-file', !!adjuntoNombre); }
    }

    function resetFormulario() {
        var esEntrada = esEntradaActual();
        poblarSelects();

        if (movCategoria) {
            var opciones = opcionesCategoria(esEntrada ? 'entrada' : 'salida');
            movCategoria.innerHTML = opciones.map(function (c) {
                return '<option value="' + esc(c.nombre) + '">' + esc(c.nombre) + '</option>';
            }).join('');
            movCategoria.value = opciones[0].nombre;
        }
        if (movMonto) { movMonto.value = ''; }
        if (movDescripcion) { movDescripcion.value = ''; }
        if (movObs) { movObs.value = ''; }
        if (movFecha) { movFecha.value = hoyISO(); }
        if (movComprobante) { movComprobante.value = ''; }
        if (movAutogen) { movAutogen.checked = true; }
        if (movSinComp) { movSinComp.checked = false; }
        if (movPago) { movPago.value = 'N/A'; }
        if (movPagoTexto) { movPagoTexto.value = ''; }
        if (movPagoWrap) { movPagoWrap.hidden = esEntrada; }
        if (movError) { movError.hidden = true; }

        formaIngreso = 'Efectivo';
        formaBtns.forEach(function (b) {
            b.classList.toggle('is-active', b.getAttribute('data-cc-forma') === 'Efectivo');
        });

        if (movProvSelect) { movProvSelect.selectedIndex = 0; }
        if (movEmpSelect) { movEmpSelect.selectedIndex = 0; }
        setSwitch(movSwProv, movProvSelect, false);
        setSwitch(movSwEmp, movEmpSelect, false);

        adjuntoNombre = null;
        if (movAdjunto) { movAdjunto.value = ''; }
        actualizarAdjunto();
        alternarAutoComprobante();
        pintarCategoriaHint();
        actualizarImpacto();
    }

    function abrirModalMov(tipo) {
        if (!modalMov) { return; }
        var esEntrada = tipo !== 'salida';

        if (movTipo) { movTipo.value = esEntrada ? 'entrada' : 'salida'; }
        if (modalDialog) {
            modalDialog.classList.toggle('is-ingreso', esEntrada);
            modalDialog.classList.toggle('is-egreso', !esEntrada);
        }
        if (modalTitulo) { modalTitulo.textContent = esEntrada ? 'Nuevo Ingreso a Caja' : 'Nuevo Egreso de Caja'; }
        if (movHeroPill) { movHeroPill.textContent = esEntrada ? 'Entrada de dinero' : 'Salida de dinero'; }
        if (movHeroUse) { movHeroUse.setAttribute('href', esEntrada ? '#i-entrada-circulo' : '#i-salida-circulo'); }
        if (modalSub) {
            var cajaNombre = (datos.caja && datos.caja.nombre) || 'Caja Principal #01';
            var cajaSucursal = (datos.caja && datos.caja.sucursal) || 'Casa Matriz · Sucursal Central';
            modalSub.textContent = cajaNombre + ' · ' + cajaSucursal + ' · ' +
                (esEntrada ? 'Registra fondos de apertura, sencillo, reintegros o devoluciones.' : 'Registra pagos, retiros, vales o gastos de caja.');
        }
        if (movTemplates) { movTemplates.hidden = !esEntrada; }
        if (movFormaWrap) { movFormaWrap.hidden = !esEntrada; }
        if (movGuardarTxt) { movGuardarTxt.textContent = esEntrada ? 'Guardar ingreso (F10)' : 'Guardar egreso (F10)'; }

        var swProvTxt = $('#cc-sw-prov-txt');
        if (swProvTxt) { swProvTxt.textContent = esEntrada ? 'Devolución de Proveedor (F4)' : 'Es de un proveedor (F4)'; }
        var swEmpTxt = $('#cc-sw-emp-txt');
        if (swEmpTxt) { swEmpTxt.textContent = esEntrada ? 'Reintegro / Vale de Empleado (F8)' : 'Vale de empleado (F8)'; }
        var descLabel = document.querySelector('label[for="cc-mov-descripcion"]');
        if (descLabel) {
            descLabel.innerHTML = (esEntrada ? '4. Descripción del ingreso' : '4. Descripción del egreso') + ' <em>*</em>';
        }
        if (movDescripcion) {
            movDescripcion.placeholder = esEntrada ? 'Ej. Fondo inicial de caja, turno mañana...' : 'Ej. Pago de mensajería, compra de papelería...';
        }

        resetFormulario();
        modalMov.hidden = false;
        if (movMonto) {
            window.setTimeout(function () { movMonto.focus(); movMonto.select(); }, 30);
        }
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

    if (movVolver) { movVolver.addEventListener('click', cerrarModalMov); }
    if (modalCancelar) { modalCancelar.addEventListener('click', cerrarModalMov); }
    if (modalMov) {
        modalMov.addEventListener('click', function (e) {
            if (e.target === modalMov) { cerrarModalMov(); }
        });
    }

    if (movMonto) {
        movMonto.addEventListener('input', function () {
            ocultarError();
            actualizarImpacto();
        });
    }
    if (movCategoria) {
        movCategoria.addEventListener('change', function () {
            ocultarError();
            pintarCategoriaHint();
            actualizarResumen();
        });
    }
    if (movDescripcion) {
        movDescripcion.addEventListener('input', ocultarError);
    }
    if (movObs) {
        movObs.addEventListener('input', ocultarError);
    }
    if (movComprobante) {
        movComprobante.addEventListener('input', function () {
            ocultarError();
            actualizarResumen();
        });
    }
    if (movAutogen) {
        movAutogen.addEventListener('change', function () {
            if (movAutogen.checked && movSinComp) { movSinComp.checked = false; }
            alternarAutoComprobante();
        });
    }
    if (movSinComp) {
        movSinComp.addEventListener('change', function () {
            if (movSinComp.checked && movAutogen) { movAutogen.checked = false; }
            alternarAutoComprobante();
        });
    }

    formaBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            formaIngreso = btn.getAttribute('data-cc-forma') || 'Efectivo';
            formaBtns.forEach(function (b) {
                b.classList.toggle('is-active', b === btn);
            });
            actualizarImpacto();
        });
    });

    $$('[data-cc-suma]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            if (!movMonto) { return; }
            var suma = parseFloat(btn.getAttribute('data-cc-suma')) || 0;
            var nuevo = montoActual() + suma;
            movMonto.value = nuevo.toFixed(2);
            ocultarError();
            actualizarImpacto();
        });
    });

    $$('[data-cc-tpl]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var clave = btn.getAttribute('data-cc-tpl');
            var tpl = PLANTILLAS[clave];
            if (!tpl) { return; }

            if (movCategoria) {
                var existe = false;
                for (var i = 0; i < movCategoria.options.length; i++) {
                    if (movCategoria.options[i].value === tpl.categoria) { existe = true; break; }
                }
                if (existe) { movCategoria.value = tpl.categoria; }
            }
            if (tpl.monto != null && movMonto) {
                movMonto.value = Number(tpl.monto).toFixed(2);
            }
            if (movDescripcion) { movDescripcion.value = tpl.descripcion || ''; }
            if (tpl.observaciones && movObs) { movObs.value = tpl.observaciones; }
            if (tpl.proveedor) { setSwitch(movSwProv, movProvSelect, true); }
            if (tpl.empleado) { setSwitch(movSwEmp, movEmpSelect, true); }

            ocultarError();
            pintarCategoriaHint();
            actualizarResumen();
            actualizarImpacto();
            if (movMonto && tpl.monto == null) { movMonto.focus(); }
        });
    });

    if (movSwProv) {
        movSwProv.addEventListener('click', function () {
            var activo = !swProvActivo();
            setSwitch(movSwProv, movProvSelect, activo);
            if (activo && movProvSelect) { movProvSelect.focus(); }
        });
    }
    if (movSwEmp) {
        movSwEmp.addEventListener('click', function () {
            var activo = !swEmpActivo();
            setSwitch(movSwEmp, movEmpSelect, activo);
            if (activo && movEmpSelect) { movEmpSelect.focus(); }
        });
    }

    if (movAdjunto) {
        movAdjunto.addEventListener('change', function () {
            var file = movAdjunto.files && movAdjunto.files[0];
            adjuntoNombre = file ? (file.name || 'adjunto') : null;
            actualizarAdjunto();
        });
    }

    // Pegar una captura (Ctrl+V) con el modal abierto guarda su nombre como adjunto.
    document.addEventListener('paste', function (e) {
        if (!modalMov || modalMov.hidden) { return; }
        var items = e.clipboardData && e.clipboardData.items;
        if (!items) { return; }
        for (var i = 0; i < items.length; i++) {
            if (items[i].kind === 'file') {
                var file = items[i].getAsFile();
                if (file) {
                    adjuntoNombre = file.name || ('captura-' + Date.now() + '.png');
                    actualizarAdjunto();
                    e.preventDefault();
                }
                break;
            }
        }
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

    function guardarMovimiento(modo) {
        var tipo = movTipo ? movTipo.value : 'entrada';
        var esEntrada = tipo !== 'salida';
        var categoria = movCategoria ? movCategoria.value : '';
        var monto = montoActual();
        var descripcion = movDescripcion ? movDescripcion.value.trim() : '';

        if (!categoria || !(monto > 0) || !descripcion) {
            if (movError) {
                movError.textContent = !categoria
                    ? 'Selecciona una categoría.'
                    : (!(monto > 0) ? 'Ingresa un monto mayor a $0.00.' : 'Escribe una descripción para el movimiento.');
                movError.hidden = false;
            }
            if (!(monto > 0) && movMonto) { movMonto.focus(); }
            else if (!descripcion && movDescripcion) { movDescripcion.focus(); }
            return null;
        }

        var id = siguienteId();
        var textoComprobante = '';
        if (movSinComp && movSinComp.checked) {
            textoComprobante = '';
        } else if (movAutogen && movAutogen.checked) {
            textoComprobante = siguienteComprobante();
        } else {
            textoComprobante = movComprobante ? movComprobante.value.trim() : '';
        }

        var proveedor = '';
        if (swProvActivo() && movProvSelect) {
            proveedor = movProvSelect.value || '';
            if (proveedor === 'Compra directa / Sin proveedor fijo') { proveedor = ''; }
        }
        var empleado = swEmpActivo() && movEmpSelect ? (movEmpSelect.value || '') : '';
        var pagoA = proveedor || (movPagoTexto && movPagoTexto.value.trim()) || '';
        if (esEntrada && !proveedor && empleado) { pagoA = empleado; }

        var fecha = (movFecha && movFecha.value) ? movFecha.value : hoyISO();
        var hora = ahoraHora();
        var montoFirmado = (esEntrada ? 1 : -1) * Math.abs(monto);
        var observaciones = (movObs && movObs.value.trim()) || 'Movimiento registrado desde Caja Chica.';

        var mov = {
            id: id,
            codigo: String(id),
            fecha: fecha,
            hora: hora,
            tipo: tipo,
            categoria: categoria,
            descripcion: descripcion,
            comprobante: textoComprobante,
            monto: Number(montoFirmado.toFixed(2)),
            usuario: USUARIO_ACTUAL,
            pago_a: pagoA || 'N/A',
            estado: 'pendiente',
            observaciones: observaciones,
            credito_fiscal: 'No aplica',
            forma_pago: esEntrada ? formaIngreso : 'Efectivo',
            adjunto: adjuntoNombre,
            sucursal: (datos.caja && datos.caja.sucursal) || 'Casa Matriz · Sucursal Central',
            empleado: empleado,
            proveedor: proveedor,
            aprobado_por: '',
            creado_el: fecha + ' ' + hora,
            aprobado_el: ''
        };

        movimientos.unshift(mov);
        guardar();

        // Limpia filtros para que el movimiento recién creado quede visible arriba.
        fechaFiltro = '';
        if (inputFecha) { inputFecha.value = ''; }
        pintarBotonHoy();
        busqueda = '';
        if (inputBuscar) { inputBuscar.value = ''; }
        activarFiltro('todas');
        renderAll();

        var etiqueta = esEntrada ? 'Ingreso' : 'Egreso';
        if (modo === 'imprimir') {
            cerrarModalMov();
            toast(etiqueta + ' registrado. Código ' + id + '.', 'ok');
            if (window.CajaChicaTicket) { window.CajaChicaTicket.abrir(mov); }
        } else if (modo === 'otro') {
            toast(etiqueta + ' registrado. Código ' + id + '. Listo para el siguiente.', 'ok');
            resetFormulario();
            if (movMonto) { movMonto.focus(); movMonto.select(); }
        } else {
            cerrarModalMov();
            toast(etiqueta + ' registrado. Código ' + id + '.', 'ok');
        }
        return mov;
    }

    if (formMov) {
        formMov.addEventListener('submit', function (e) {
            e.preventDefault();
            guardarMovimiento('normal');
        });
    }
    if (btnOtro) {
        btnOtro.addEventListener('click', function () {
            guardarMovimiento('otro');
        });
    }
    if (btnImprimir) {
        btnImprimir.addEventListener('click', function () {
            guardarMovimiento('imprimir');
        });
    }

    document.addEventListener('keydown', function (e) {
        if (modalMov && !modalMov.hidden) {
            var tecla = e.key;
            if (tecla === 'Escape') { e.preventDefault(); cerrarModalMov(); return; }
            if (tecla === 'F2') {
                e.preventDefault();
                if (movCategoria) { movCategoria.focus(); }
                return;
            }
            if (tecla === 'F4') {
                e.preventDefault();
                var onP = !swProvActivo();
                setSwitch(movSwProv, movProvSelect, onP);
                if (onP && movProvSelect) { movProvSelect.focus(); }
                return;
            }
            if (tecla === 'F8') {
                e.preventDefault();
                var onE = !swEmpActivo();
                setSwitch(movSwEmp, movEmpSelect, onE);
                if (onE && movEmpSelect) { movEmpSelect.focus(); }
                return;
            }
            if (tecla === 'F10') {
                e.preventDefault();
                guardarMovimiento('normal');
                return;
            }
        }
        if (e.key !== 'Escape') { return; }
        if (modalRapida && !modalRapida.hidden) { cerrarVistaRapida(); return; }
        if (menuFlotante && !menuFlotante.hidden) { cerrarMenu(); }
    });

    /* ---------------- Inicio ---------------- */
    pintarBotonHoy();
    renderAll();
})();
