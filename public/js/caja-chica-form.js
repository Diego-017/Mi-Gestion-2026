/* ============================================================
   Mi Gestión 2026 · POS
   Caja Chica · Nuevo Ingreso / Nuevo Egreso a Caja (pantalla completa)

   Formulario propio de las rutas /caja-chica/ingreso y /caja-chica/egreso
   (ya no es una ventana emergente). Lee los datos demo desde el JSON
   #datos-caja (CajaChicaController@form) y guarda el movimiento en
   localStorage con la clave mg2026_caja_chica_v1, igual que el listado.
   Depende de:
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
    var VOLVER = String(datos.volver || '/caja-chica');

    var movimientos = Array.isArray(datos.movimientos) ? datos.movimientos.slice() : [];
    try {
        var guardado = window.localStorage.getItem(CLAVE);
        if (guardado) {
            var parseado = JSON.parse(guardado);
            if (Array.isArray(parseado)) { movimientos = parseado; }
        }
    } catch (err) { /* sin localStorage */ }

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
        'AGUA ZEN · NCR 00000-0',
        'ALMAGO OFICINA (VISTA HERMOSA, LAS PALMERAS)',
        'ARCOR DIZAC (LAS PALMERAS)',
        'AYL inversiones · NCR 355672-3',
        'Mensajería Expresa',
        'Librería Central',
        'Distribuidora El Sol',
        'Compra directa / Sin proveedor fijo',
        'Otro proveedor'
    ];

    var EMPLEADOS = [
        'Administrador',
        'Martín Vásquez',
        'María Fernanda López',
        'Carlos Méndez',
        'Ana Ramírez'
    ];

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

    /* Aviso que sobrevive a la recarga/redirección del formulario. */
    function flash(mensaje, tipo) {
        try {
            window.sessionStorage.setItem('mg2026_cc_flash', JSON.stringify({ mensaje: mensaje, tipo: tipo || 'ok' }));
        } catch (err) { /* sin sessionStorage */ }
    }

    function leerFlash() {
        try {
            var raw = window.sessionStorage.getItem('mg2026_cc_flash');
            if (!raw) { return; }
            window.sessionStorage.removeItem('mg2026_cc_flash');
            var fl = JSON.parse(raw);
            if (fl && fl.mensaje) { toast(fl.mensaje, fl.tipo || 'ok'); }
        } catch (err) { /* nada */ }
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

    /* ---------------- Formulario de Ingreso / Egreso (pantalla completa) ----------------
       Formulario tipo referencia: monto + conteo de billetes, categoría con
       ayuda, forma de ingreso, caja destino, comprobante (autogenerar / manual
       / sin), fecha, descripción, switches de proveedor (F4) y empleado (F8),
       adjunto (clic o Ctrl+V), observaciones e impacto en vivo en caja.

       Atajos en la página: F2 categoría, F4 proveedor, F8 empleado, F10
       guardar, Esc volver. Al guardar el movimiento queda "pendiente" en
       localStorage y la página se refresca: "Guardar" redirige a Caja Chica,
       "Guardar y registrar otro" recarga el formulario limpio y "Guardar e
       imprimir recibo" abre el ticket compartido sobre esta misma página.
    */

    var formMov = $('#cc-form-mov');
    var movTipo = $('#cc-mov-tipo');
    var movCategoria = $('#cc-mov-categoria');
    var catHint = $('#cc-cat-hint');
    var movMonto = $('#cc-mov-monto');
    var movDescripcion = $('#cc-mov-descripcion');
    var movComprobante = $('#cc-mov-comprobante');
    var movAutogen = $('#cc-mov-autogen');
    var movAutogenBtn = $('#cc-mov-autogen-btn');
    var movSinComp = $('#cc-mov-sincomp');
    var movFecha = $('#cc-mov-fecha');
    var movObs = $('#cc-mov-obs');
    var movPago = $('#cc-mov-pago');
    var formaBtns = $$('[data-cc-forma]');
    var movSwProv = $('#cc-mov-sw-proveedor');
    var movWrapProv = $('#cc-wrap-proveedor');
    var movProvSelect = $('#cc-mov-proveedor');
    var movSsProv = $('#cc-ss-proveedor');
    var movSwEmp = $('#cc-mov-sw-empleado');
    var movWrapEmp = $('#cc-wrap-empleado');
    var movEmpSelect = $('#cc-mov-empleado');
    var movSsEmp = $('#cc-ss-empleado');
    var ssProvCtrl = null;
    var ssEmpCtrl = null;
    var movAdjunto = $('#cc-mov-adjunto');
    var movAdjuntoTxt = $('#cc-mov-adjunto-txt');
    var movError = $('#cc-mov-error');
    var btnOtro = $('#cc-mov-otro');
    var btnImprimir = $('#cc-mov-imprimir');
    var modalCancelar = $('#cc-mov-cancelar');
    var impactSaldo = $('#cc-impact-saldo');
    var impactDelta = $('#cc-impact-delta');
    var impactDeltaLabel = $('#cc-impact-delta-label');
    var impactNuevo = $('#cc-impact-nuevo');
    var noticeBox = $('#cc-mov-notice');
    var noticeTitle = $('#cc-mov-notice-title');
    var noticeTxt = $('#cc-mov-notice-txt');
    var sumCategoria = $('#cc-sum-categoria');
    var sumBeneficiario = $('#cc-sum-beneficiario');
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

    function setSwitch(btn, wrapEl, activo) {
        if (btn) {
            btn.classList.toggle('is-on', activo);
            btn.setAttribute('aria-checked', activo ? 'true' : 'false');
        }
        if (wrapEl) { wrapEl.hidden = !activo; }
    }

    function swProvActivo() { return !!(movSwProv && movSwProv.classList.contains('is-on')); }
    function swEmpActivo() { return !!(movSwEmp && movSwEmp.classList.contains('is-on')); }

    function crearSelectBuscable(selectEl, containerEl, placeholder) {
        if (!selectEl || !containerEl) { return null; }

        containerEl.innerHTML =
            '<button type="button" class="cc-sselect-trigger is-placeholder" aria-expanded="false">' +
                '<span class="cc-sselect-text">' + esc(placeholder) + '</span>' +
                '<span class="cc-sselect-caret" aria-hidden="true"></span>' +
            '</button>' +
            '<div class="cc-sselect-menu" hidden>' +
                '<div class="cc-sselect-search-wrap">' +
                    '<input type="search" class="cc-sselect-search" placeholder="Buscar..." autocomplete="off">' +
                '</div>' +
                '<ul class="cc-sselect-list" role="listbox"></ul>' +
            '</div>';

        var trigger = $('.cc-sselect-trigger', containerEl);
        var triggerText = $('.cc-sselect-text', containerEl);
        var menu = $('.cc-sselect-menu', containerEl);
        var search = $('.cc-sselect-search', containerEl);
        var list = $('.cc-sselect-list', containerEl);
        var highlighted = -1;

        function opciones() {
            return Array.prototype.slice.call(selectEl.options).filter(function (o) { return o.value !== ''; });
        }

        function sync() {
            var val = selectEl.value || '';
            if (val) {
                triggerText.textContent = val;
                trigger.classList.remove('is-placeholder');
            } else {
                triggerText.textContent = placeholder;
                trigger.classList.add('is-placeholder');
            }
        }

        function renderLista(filtro) {
            var q = (filtro || '').trim().toLowerCase();
            var items = opciones().filter(function (o) {
                return !q || o.text.toLowerCase().indexOf(q) !== -1;
            });
            highlighted = items.length ? 0 : -1;

            if (!items.length) {
                list.innerHTML = '<li class="cc-sselect-empty">Sin coincidencias</li>';
                return;
            }
            list.innerHTML = items.map(function (o, idx) {
                var sel = o.value === selectEl.value ? ' is-selected' : '';
                var hi = idx === highlighted ? ' is-highlighted' : '';
                return '<li class="cc-sselect-opt' + sel + hi + '" role="option" data-val="' + esc(o.value) + '">' + esc(o.text) + '</li>';
            }).join('');
        }

        function cerrar() {
            containerEl.classList.remove('is-open');
            menu.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');
        }

        function abrir() {
            $$('.cc-sselect.is-open').forEach(function (el) {
                if (el !== containerEl) {
                    el.classList.remove('is-open');
                    var m = $('.cc-sselect-menu', el);
                    if (m) { m.hidden = true; }
                }
            });
            containerEl.classList.add('is-open');
            menu.hidden = false;
            trigger.setAttribute('aria-expanded', 'true');
            search.value = '';
            renderLista('');
            window.setTimeout(function () { search.focus(); }, 20);
        }

        function seleccionar(val) {
            selectEl.value = val;
            sync();
            cerrar();
            actualizarResumen();
        }

        trigger.addEventListener('click', function () {
            if (menu.hidden) { abrir(); } else { cerrar(); }
        });

        search.addEventListener('input', function () {
            renderLista(search.value);
        });

        search.addEventListener('keydown', function (e) {
            var opts = $$('.cc-sselect-opt', list);
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                cerrar();
                trigger.focus();
                return;
            }
            if (!opts.length) { return; }
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                highlighted = (highlighted + 1) % opts.length;
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                highlighted = (highlighted - 1 + opts.length) % opts.length;
            } else if (e.key === 'Enter') {
                e.preventDefault();
                var target = opts[Math.max(0, highlighted)];
                if (target) { seleccionar(target.getAttribute('data-val') || ''); }
                return;
            } else {
                return;
            }
            opts.forEach(function (el, i) { el.classList.toggle('is-highlighted', i === highlighted); });
            if (opts[highlighted]) { opts[highlighted].scrollIntoView({ block: 'nearest' }); }
        });

        list.addEventListener('click', function (e) {
            var opt = e.target.closest('.cc-sselect-opt');
            if (!opt) { return; }
            seleccionar(opt.getAttribute('data-val') || '');
        });

        document.addEventListener('click', function (e) {
            if (!containerEl.contains(e.target) && !menu.hidden) { cerrar(); }
        });

        sync();
        return { sync: sync, abrir: abrir, cerrar: cerrar };
    }

    function poblarSelects() {
        if (movProvSelect && !movProvSelect.options.length) {
            movProvSelect.innerHTML = '<option value="">Seleccione una opción</option>' + PROVEEDORES.map(function (p) {
                return '<option value="' + esc(p) + '">' + esc(p) + '</option>';
            }).join('');
            ssProvCtrl = crearSelectBuscable(movProvSelect, movSsProv, 'Seleccione una opción');
        }
        if (movEmpSelect && !movEmpSelect.options.length) {
            movEmpSelect.innerHTML = '<option value="">Seleccione una opción</option>' + EMPLEADOS.map(function (e) {
                return '<option value="' + esc(e) + '">' + esc(e) + '</option>';
            }).join('');
            ssEmpCtrl = crearSelectBuscable(movEmpSelect, movSsEmp, 'Seleccione una opción');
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

        if (movAutogenBtn) {
            movAutogenBtn.classList.toggle('is-active', auto);
            movAutogenBtn.setAttribute('aria-pressed', auto ? 'true' : 'false');
        }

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
            movComprobante.placeholder = esEntradaActual() ? 'Ej. REC-0042 o folio DTE' : 'Ej. DTE-03-... o REC-0891';
        }
        actualizarResumen();
    }

    function beneficiarioActual() {
        if (swProvActivo() && movProvSelect && movProvSelect.value) {
            return movProvSelect.value === 'Compra directa / Sin proveedor fijo' ? 'General' : movProvSelect.value;
        }
        if (swEmpActivo() && movEmpSelect && movEmpSelect.value) {
            return movEmpSelect.value;
        }
        return 'General';
    }

    function actualizarResumen() {
        if (sumCategoria) { sumCategoria.textContent = (movCategoria && movCategoria.value) || '—'; }
        if (sumBeneficiario) { sumBeneficiario.textContent = beneficiarioActual(); }
        if (sumOperador) { sumOperador.textContent = USUARIO_ACTUAL; }
        if (sumComprobante) {
            if (movSinComp && movSinComp.checked) {
                sumComprobante.textContent = 'Sin comprobante';
            } else if (movAutogen && movAutogen.checked) {
                sumComprobante.textContent = 'Auto al guardar';
            } else {
                sumComprobante.textContent = (movComprobante && movComprobante.value.trim()) || 'Sin comprobante';
            }
        }
    }

    function actualizarImpacto() {
        var esEntrada = esEntradaActual();
        var monto = montoActual();
        var afectaEfectivo = formaIngreso === 'Efectivo';
        var delta = esEntrada ? monto : -monto;
        var nuevo = saldoBase + (afectaEfectivo ? delta : 0);
        var signo = esEntrada ? '+' : '-';
        var label = esEntrada
            ? (afectaEfectivo ? 'Ingreso efectivo' : 'Ingreso transferencia')
            : (afectaEfectivo ? 'Salida efectivo' : 'Salida transferencia');
        var limite = esEntrada ? 200 : 100;
        var superaLimite = monto >= limite;

        if (impactSaldo) { impactSaldo.textContent = money(saldoBase); }
        if (impactDelta) {
            impactDelta.textContent = signo + money(Math.abs(delta));
            impactDelta.className = delta < 0 ? 'is-out' : (monto > 0 ? 'is-in' : '');
        }
        if (impactDeltaLabel) { impactDeltaLabel.textContent = label; }
        if (impactNuevo) { impactNuevo.textContent = money(nuevo); }

        if (noticeBox && noticeTitle && noticeTxt) {
            if (!afectaEfectivo) {
                noticeTitle.textContent = 'Movimiento por transferencia';
                noticeTxt.textContent = 'No modifica el efectivo físico de caja; requiere validación administrativa.';
            } else if (superaLimite) {
                noticeTitle.textContent = 'Requiere aprobación de supervisor';
                noticeTxt.textContent = 'Este monto (' + money(monto) + ') supera el límite de $' + limite.toFixed(2) + ' y queda pendiente de visto bueno.';
            } else if (esEntrada) {
                noticeTitle.textContent = 'Registro directo autorizado';
                noticeTxt.textContent = 'Operación dentro del límite normal (< $200.00).';
            } else {
                noticeTitle.textContent = 'Salida dentro del límite permitido';
                noticeTxt.textContent = 'Operación autorizada sin visto bueno extra (< $100.00).';
            }
            noticeBox.classList.toggle('is-strong', superaLimite || !afectaEfectivo);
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
        if (movError) { movError.hidden = true; }

        formaIngreso = 'Efectivo';
        formaBtns.forEach(function (b) {
            b.classList.toggle('is-active', b.getAttribute('data-cc-forma') === 'Efectivo');
        });

        if (movProvSelect) { movProvSelect.selectedIndex = 0; }
        if (movEmpSelect) { movEmpSelect.selectedIndex = 0; }
        if (ssProvCtrl) { ssProvCtrl.cerrar(); ssProvCtrl.sync(); }
        if (ssEmpCtrl) { ssEmpCtrl.cerrar(); ssEmpCtrl.sync(); }
        setSwitch(movSwProv, movWrapProv, false);
        setSwitch(movSwEmp, movWrapEmp, false);

        adjuntoNombre = null;
        if (movAdjunto) { movAdjunto.value = ''; }
        actualizarAdjunto();
        alternarAutoComprobante();
        pintarCategoriaHint();
        actualizarImpacto();
    }

    function iniciarFormulario() {
        resetFormulario();
        if (movMonto) {
            window.setTimeout(function () { movMonto.focus(); movMonto.select(); }, 60);
        }
    }

    if (modalCancelar) {
        modalCancelar.addEventListener('click', function () { window.location.href = VOLVER; });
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
    if (movAutogenBtn) {
        movAutogenBtn.addEventListener('click', function () {
            if (!movAutogen) { return; }
            movAutogen.checked = !movAutogen.checked;
            if (movAutogen.checked && movSinComp) { movSinComp.checked = false; }
            alternarAutoComprobante();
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

    function toggleProveedor() {
        var activo = !swProvActivo();
        setSwitch(movSwProv, movWrapProv, activo);
        if (activo && ssProvCtrl) { ssProvCtrl.abrir(); }
        else if (ssProvCtrl) { ssProvCtrl.cerrar(); }
        actualizarResumen();
    }
    function toggleEmpleado() {
        var activo = !swEmpActivo();
        setSwitch(movSwEmp, movWrapEmp, activo);
        if (activo && ssEmpCtrl) { ssEmpCtrl.abrir(); }
        else if (ssEmpCtrl) { ssEmpCtrl.cerrar(); }
        actualizarResumen();
    }

    var headProv = $('#cc-box-proveedor .cc-mov-box-head');
    if (headProv) {
        headProv.addEventListener('click', toggleProveedor);
    } else if (movSwProv) {
        movSwProv.addEventListener('click', toggleProveedor);
    }

    var headEmp = $('#cc-box-empleado .cc-mov-box-head');
    if (headEmp) {
        headEmp.addEventListener('click', toggleEmpleado);
    } else if (movSwEmp) {
        movSwEmp.addEventListener('click', toggleEmpleado);
    }
    if (movProvSelect) { movProvSelect.addEventListener('change', actualizarResumen); }
    if (movEmpSelect) { movEmpSelect.addEventListener('change', actualizarResumen); }

    if (movAdjunto) {
        movAdjunto.addEventListener('change', function () {
            var file = movAdjunto.files && movAdjunto.files[0];
            adjuntoNombre = file ? (file.name || 'adjunto') : null;
            actualizarAdjunto();
        });
    }

    // Pegar una captura (Ctrl+V) en la página guarda su nombre como adjunto.
    document.addEventListener('paste', function (e) {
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
        var pagoA = proveedor || empleado || '';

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
            forma_pago: formaIngreso,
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

        var etiqueta = esEntrada ? 'Ingreso' : 'Egreso';
        if (modo === 'imprimir') {
            toast(etiqueta + ' registrado. Código ' + id + '.', 'ok');
            if (window.CajaChicaTicket) { window.CajaChicaTicket.abrir(mov); }
            resetFormulario();
        } else if (modo === 'otro') {
            flash(etiqueta + ' registrado. Código ' + id + '. Listo para el siguiente.', 'ok');
            window.location.reload();
        } else {
            flash(etiqueta + ' registrado. Código ' + id + '.', 'ok');
            window.location.href = VOLVER;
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
        var tecla = e.key;
        if (tecla === 'Escape') {
            // Si hay un modal abierto (p. ej. ticket) que lo cierre él primero.
            if (document.querySelector('.modal-backdrop:not([hidden])')) { return; }
            e.preventDefault();
            window.location.href = VOLVER;
            return;
        }
        // Con el ticket (u otro modal) abierto los atajos del formulario no aplican.
        if (document.querySelector('.modal-backdrop:not([hidden])')) { return; }
        if (tecla === 'F2') {
            e.preventDefault();
            if (movCategoria) { movCategoria.focus(); }
            return;
        }
        if (tecla === 'F4') {
            e.preventDefault();
            toggleProveedor();
            return;
        }
        if (tecla === 'F8') {
            e.preventDefault();
            toggleEmpleado();
            return;
        }
        if (tecla === 'F10') {
            e.preventDefault();
            guardarMovimiento('normal');
            return;
        }
    });

    /* ---------------- Inicio ---------------- */
    iniciarFormulario();
    leerFlash();
})();
