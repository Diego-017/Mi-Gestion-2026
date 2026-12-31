/* ============================================================
   Mi Gestión 2026 · POS
   Caja Chica · Facturas de Proveedor (Carga rápida & cuadre)

   Ruta: /caja-chica/facturas-proveedor
   Permite seleccionar proveedor, agregar múltiples facturas con Enter,
   adjuntar fotos por clic o Ctrl+V, comparar en vivo contra lo entregado
   al proveedor y registrar el pago en Caja Chica (mg2026_caja_chica_v1).
   ============================================================ */
(function () {
    'use strict';

    var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
    var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

    var toast = function (msg, tipo) {
        if (typeof window.posToast === 'function') { window.posToast(msg, tipo); }
    };

    var datosEl = $('#datos-facturas');
    if (!datosEl) { return; }

    var datos = {};
    try { datos = JSON.parse(datosEl.textContent) || {}; } catch (err) { datos = {}; }

    var CLAVE_CC = 'mg2026_caja_chica_v1';
    var CLAVE_DRAFT = 'mg2026_facturas_prov_draft_v1';
    var VOLVER = String(datos.volver || '/caja-chica');
    var USUARIO = datos.usuario || 'Administrador';
    var SALDO_CAJA = Number((datos.caja && datos.caja.efectivo_esperado) || 0);

    var PROVEEDORES = [
        { nombre: 'AGUA ZEN', nit: '0614-120319-101-2', nrc: '00000-0', tel: '2245-8900' },
        { nombre: 'ALMAGO OFICINA (VISTA HERMOSA, LAS PALMERAS)', nit: '0614-080718-104-5', nrc: '214890-1', tel: '2260-4412' },
        { nombre: 'ARCOR DIZAC (LAS PALMERAS)', nit: '0614-220915-102-8', nrc: '198340-4', tel: '2278-3100' },
        { nombre: 'AYL inversiones', nit: '0614-150420-103-1', nrc: '355672-3', tel: '7842-1920' },
        { nombre: 'Distribuidora El Sol', nit: '0614-030114-105-0', nrc: '145210-8', tel: '2291-5500' },
        { nombre: 'Librería Central', nit: '0614-191112-101-9', nrc: '112045-2', tel: '2222-8810' },
        { nombre: 'Mensajería Expresa', nit: '0614-250621-102-4', nrc: '309112-6', tel: '7901-3344' }
    ];

    var form = $('#cc-fp-form');
    var provInput = $('#cc-fp-prov-input');
    var provClear = $('#cc-fp-prov-clear');
    var provMenu = $('#cc-fp-prov-menu');
    var provList = $('#cc-fp-prov-list');
    var provWrap = $('#cc-fp-prov-wrap');
    var fechaInput = $('#cc-fp-fecha');
    var formaBtns = $$('[data-fp-forma]');

    var montoInput = $('#cc-fp-monto');
    var descInput = $('#cc-fp-desc');
    var numInput = $('#cc-fp-num');
    var photoBtn = $('#cc-fp-photo-btn');
    var photoInput = $('#cc-fp-photo-input');
    var photoDot = $('#cc-fp-photo-dot');
    var btnAgregar = $('#cc-fp-agregar');

    var tbody = $('#cc-fp-tbody');
    var emptyBox = $('#cc-fp-empty');
    var totalCountEl = $('#cc-fp-total-count');
    var totalLoteEl = $('#cc-fp-total-lote');
    var errorEl = $('#cc-fp-error');

    var entregadoInput = $('#cc-fp-entregado');
    var btnExacto = $('#cc-fp-exacto');
    var compareSub = $('#cc-fp-compare-sub');
    var compareDiff = $('#cc-fp-compare-diff');

    var noticeBox = $('#cc-fp-notice');
    var noticeTitle = $('#cc-fp-notice-title');
    var noticeTxt = $('#cc-fp-notice-txt');

    var sumProv = $('#cc-fp-sum-prov');
    var sumCount = $('#cc-fp-sum-count');
    var sumTotal = $('#cc-fp-sum-total');
    var sumSaldo = $('#cc-fp-sum-saldo');
    var autosaveTxt = $('#cc-fp-autosave-txt');

    var btnImprimir = $('#cc-fp-imprimir');
    var btnCancelar = $('#cc-fp-cancelar');

    var proveedorSel = '';
    var formaPago = 'Efectivo';
    var fotoPendiente = null;
    var filaFotoDestino = -1;
    var facturas = [];

    function esc(txt) {
        return String(txt == null ? '' : txt)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function money(n) {
        return '$' + Math.abs(Number(n) || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    function dosDigitos(n) { return n < 10 ? '0' + n : '' + n; }

    function horaActual12() {
        var d = new Date();
        var h = d.getHours();
        var m = dosDigitos(d.getMinutes());
        var ampm = h >= 12 ? 'p. m.' : 'a. m.';
        h = h % 12 || 12;
        return dosDigitos(h) + ':' + m + ' ' + ampm;
    }

    function hoyISO() {
        var d = new Date();
        return d.getFullYear() + '-' + dosDigitos(d.getMonth() + 1) + '-' + dosDigitos(d.getDate());
    }

    function ocultarError() {
        if (errorEl && !errorEl.hidden) { errorEl.hidden = true; }
    }

    function mostrarError(msg) {
        if (!errorEl) { return; }
        errorEl.textContent = msg;
        errorEl.hidden = false;
    }

    function totalLote() {
        return facturas.reduce(function (acc, f) { return acc + (Number(f.monto) || 0); }, 0);
    }

    function guardarBorrador() {
        try {
            window.localStorage.setItem(CLAVE_DRAFT, JSON.stringify({
                proveedor: proveedorSel,
                fecha: fechaInput ? fechaInput.value : hoyISO(),
                formaPago: formaPago,
                entregado: entregadoInput ? entregadoInput.value : '',
                facturas: facturas
            }));
            if (autosaveTxt) { autosaveTxt.textContent = 'Autoguardado ' + horaActual12(); }
        } catch (err) { /* sin localStorage */ }
    }

    function cargarBorrador() {
        try {
            var raw = window.localStorage.getItem(CLAVE_DRAFT);
            if (!raw) { return; }
            var d = JSON.parse(raw);
            if (!d || typeof d !== 'object') { return; }
            if (d.proveedor) { seleccionarProveedor(d.proveedor, true); }
            if (d.fecha && fechaInput) { fechaInput.value = d.fecha; }
            if (d.formaPago) { setFormaPago(d.formaPago, true); }
            if (d.entregado && entregadoInput) { entregadoInput.value = d.entregado; }
            if (Array.isArray(d.facturas)) { facturas = d.facturas; }
            if (autosaveTxt) { autosaveTxt.textContent = 'Borrador recuperado'; }
        } catch (err) { /* nada */ }
    }

    function limpiarBorrador() {
        try { window.localStorage.removeItem(CLAVE_DRAFT); } catch (err) { /* nada */ }
    }

    /* ---------------- Proveedor buscable ---------------- */
    function renderProveedores(filtro) {
        if (!provList) { return; }
        var q = (filtro || '').trim().toLowerCase();
        var lista = PROVEEDORES.filter(function (p) {
            if (!q) { return true; }
            return (p.nombre + ' ' + p.nit + ' ' + p.nrc + ' ' + p.tel).toLowerCase().indexOf(q) !== -1;
        });

        if (!lista.length) {
            provList.innerHTML = '<li class="cc-sselect-empty">Sin proveedores coincidentes</li>';
            return;
        }
        provList.innerHTML = lista.map(function (p) {
            var sel = p.nombre === proveedorSel ? ' is-selected' : '';
            return '<li class="cc-sselect-opt' + sel + '" role="option" data-prov="' + esc(p.nombre) + '">' +
                esc(p.nombre) +
                '<span class="cc-fp-prov-meta">NRC ' + esc(p.nrc) + ' · NIT ' + esc(p.nit) + ' · Tel ' + esc(p.tel) + '</span>' +
            '</li>';
        }).join('');
    }

    function abrirProveedores() {
        if (!provMenu) { return; }
        renderProveedores(provInput ? provInput.value : '');
        provMenu.hidden = false;
    }

    function cerrarProveedores() {
        if (provMenu) { provMenu.hidden = true; }
    }

    function seleccionarProveedor(nombre, silencioso) {
        proveedorSel = nombre || '';
        if (provInput) { provInput.value = proveedorSel; }
        if (provClear) { provClear.hidden = !proveedorSel; }
        cerrarProveedores();
        actualizarResumen();
        if (!silencioso) { guardarBorrador(); }
    }

    if (provInput) {
        provInput.addEventListener('focus', abrirProveedores);
        provInput.addEventListener('input', function () {
            if (proveedorSel && provInput.value !== proveedorSel) {
                proveedorSel = '';
                if (provClear) { provClear.hidden = !provInput.value; }
                actualizarResumen();
            }
            abrirProveedores();
        });
        provInput.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') { cerrarProveedores(); }
            if (e.key === 'Enter') {
                var primera = provList ? provList.querySelector('.cc-sselect-opt') : null;
                if (primera && provMenu && !provMenu.hidden) {
                    e.preventDefault();
                    seleccionarProveedor(primera.getAttribute('data-prov') || '');
                    if (montoInput) { montoInput.focus(); }
                }
            }
        });
    }

    if (provClear) {
        provClear.addEventListener('click', function () {
            seleccionarProveedor('');
            if (provInput) { provInput.focus(); abrirProveedores(); }
        });
    }

    if (provList) {
        provList.addEventListener('click', function (e) {
            var opt = e.target.closest('.cc-sselect-opt');
            if (!opt) { return; }
            seleccionarProveedor(opt.getAttribute('data-prov') || '');
            if (montoInput) { montoInput.focus(); }
        });
    }

    document.addEventListener('click', function (e) {
        if (provWrap && !provWrap.contains(e.target)) { cerrarProveedores(); }
    });

    /* ---------------- Forma de pago ---------------- */
    function setFormaPago(forma, silencioso) {
        formaPago = forma === 'Transferencia' ? 'Transferencia' : 'Efectivo';
        formaBtns.forEach(function (b) {
            b.classList.toggle('is-active', b.getAttribute('data-fp-forma') === formaPago);
        });
        actualizarComparacion();
        if (!silencioso) { guardarBorrador(); }
    }

    formaBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            setFormaPago(btn.getAttribute('data-fp-forma') || 'Efectivo');
        });
    });

    /* ---------------- Fotos / Ctrl+V ---------------- */
    function actualizarIndicadorFoto() {
        if (photoBtn) { photoBtn.classList.toggle('has-file', !!fotoPendiente); }
        if (photoDot) { photoDot.hidden = !fotoPendiente; }
    }

    if (photoBtn && photoInput) {
        photoBtn.addEventListener('click', function () {
            filaFotoDestino = -1;
            photoInput.click();
        });
        photoInput.addEventListener('change', function () {
            var file = photoInput.files && photoInput.files[0];
            if (!file) { return; }
            var nombre = file.name || ('factura-' + Date.now() + '.png');
            if (filaFotoDestino >= 0 && facturas[filaFotoDestino]) {
                facturas[filaFotoDestino].foto = nombre;
                filaFotoDestino = -1;
                renderTabla();
                guardarBorrador();
                toast('Foto adjuntada a la factura.', 'ok');
            } else {
                fotoPendiente = nombre;
                actualizarIndicadorFoto();
                toast('Foto lista para la siguiente factura.', 'ok');
            }
            photoInput.value = '';
        });
    }

    document.addEventListener('paste', function (e) {
        var items = e.clipboardData && e.clipboardData.items;
        if (!items) { return; }
        for (var i = 0; i < items.length; i++) {
            if (items[i].kind === 'file') {
                var file = items[i].getAsFile();
                if (file) {
                    fotoPendiente = file.name || ('captura-' + Date.now() + '.png');
                    actualizarIndicadorFoto();
                    toast('Captura pegada: ' + fotoPendiente, 'ok');
                    e.preventDefault();
                }
                break;
            }
        }
    });

    /* ---------------- Tabla de facturas ---------------- */
    function renderTabla() {
        if (!tbody || !emptyBox) { return; }
        var total = totalLote();
        var n = facturas.length;

        emptyBox.hidden = n > 0;
        if (!n) {
            tbody.innerHTML = '';
        } else {
            tbody.innerHTML = facturas.map(function (f, idx) {
                var fotoLabel = f.foto ? 'Ver (' + esc(f.foto.slice(0, 12)) + ')' : '+ Foto';
                return '<tr>' +
                    '<td>' + (idx + 1) + '</td>' +
                    '<td>' + esc(f.descripcion) + '</td>' +
                    '<td>' + esc(f.numero || '—') + '</td>' +
                    '<td class="is-right cc-fp-row-monto">' + money(f.monto) + '</td>' +
                    '<td class="is-center">' +
                        '<button type="button" class="cc-fp-row-photo' + (f.foto ? ' has-file' : '') + '" data-fp-foto="' + idx + '">' + fotoLabel + '</button>' +
                    '</td>' +
                    '<td class="is-center">' +
                        '<button type="button" class="cc-fp-row-del" data-fp-del="' + idx + '" aria-label="Quitar factura">&times;</button>' +
                    '</td>' +
                '</tr>';
            }).join('');
        }

        if (totalCountEl) {
            totalCountEl.textContent = 'Total del lote (' + n + (n === 1 ? ' factura)' : ' facturas)');
        }
        if (totalLoteEl) { totalLoteEl.textContent = money(total); }
        actualizarResumen();
        actualizarComparacion();
    }

    function agregarFactura() {
        ocultarError();
        var monto = parseFloat(montoInput ? montoInput.value : '');
        if (!isFinite(monto) || monto <= 0) {
            mostrarError('Ingresa un monto mayor a $0.00 para agregar la factura.');
            if (montoInput) { montoInput.focus(); }
            return;
        }
        var desc = (descInput && descInput.value.trim()) || ('Factura ' + (facturas.length + 1));
        var num = numInput ? numInput.value.trim() : '';

        facturas.push({
            descripcion: desc,
            numero: num,
            monto: Number(monto.toFixed(2)),
            foto: fotoPendiente
        });

        if (montoInput) { montoInput.value = ''; }
        if (descInput) { descInput.value = ''; }
        if (numInput) { numInput.value = ''; }
        fotoPendiente = null;
        actualizarIndicadorFoto();

        renderTabla();
        guardarBorrador();
        if (montoInput) { montoInput.focus(); }
    }

    if (btnAgregar) { btnAgregar.addEventListener('click', agregarFactura); }

    [montoInput, descInput, numInput].forEach(function (inp) {
        if (!inp) { return; }
        inp.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                agregarFactura();
            }
        });
    });

    if (tbody) {
        tbody.addEventListener('click', function (e) {
            var del = e.target.closest('[data-fp-del]');
            if (del) {
                var idx = parseInt(del.getAttribute('data-fp-del'), 10);
                if (!isNaN(idx)) {
                    facturas.splice(idx, 1);
                    renderTabla();
                    guardarBorrador();
                }
                return;
            }
            var fotoBtn = e.target.closest('[data-fp-foto]');
            if (fotoBtn && photoInput) {
                filaFotoDestino = parseInt(fotoBtn.getAttribute('data-fp-foto'), 10);
                photoInput.click();
            }
        });
    }

    /* ---------------- Comparación en vivo ---------------- */
    function actualizarResumen() {
        var n = facturas.length;
        var total = totalLote();
        if (sumProv) { sumProv.textContent = proveedorSel || 'Sin seleccionar'; }
        if (sumCount) { sumCount.textContent = String(n); }
        if (sumTotal) { sumTotal.textContent = money(total); }
        if (sumSaldo) { sumSaldo.textContent = money(SALDO_CAJA); }
    }

    function actualizarComparacion() {
        var total = totalLote();
        var entregado = parseFloat(entregadoInput ? entregadoInput.value : '');
        var hayEntregado = isFinite(entregado) && entregado > 0;

        if (compareSub) { compareSub.textContent = 'Total facturas: ' + money(total); }
        if (btnExacto) { btnExacto.hidden = !(total > 0); }

        if (!facturas.length || !hayEntregado) {
            if (compareDiff) {
                compareDiff.textContent = '—';
                compareDiff.className = '';
            }
            if (noticeBox && noticeTitle && noticeTxt) {
                noticeBox.className = 'cc-mov-notice cc-fp-notice';
                noticeTitle.textContent = 'Listo para comparar pago';
                noticeTxt.textContent = 'Carga al menos una factura y escribe cuánto entregaste al proveedor para validar exacto, vuelto o abono.';
            }
            return;
        }

        var diff = Number((entregado - total).toFixed(2));
        if (compareDiff) {
            if (Math.abs(diff) < 0.005) {
                compareDiff.textContent = 'Exacto ($0.00)';
                compareDiff.className = 'is-ok';
            } else if (diff > 0) {
                compareDiff.textContent = 'Vuelto +' + money(diff);
                compareDiff.className = 'is-ok';
            } else {
                compareDiff.textContent = 'Falta -' + money(Math.abs(diff));
                compareDiff.className = 'is-warn';
            }
        }

        if (noticeBox && noticeTitle && noticeTxt) {
            var superaCaja = formaPago === 'Efectivo' && total > SALDO_CAJA;
            if (superaCaja) {
                noticeBox.className = 'cc-mov-notice is-strong';
                noticeTitle.textContent = 'Supera el efectivo en caja (' + money(SALDO_CAJA) + ')';
                noticeTxt.textContent = 'El lote de ' + money(total) + ' excede el saldo actual de caja o requiere reposición previa.';
            } else if (Math.abs(diff) < 0.005) {
                noticeBox.className = 'cc-mov-notice cc-fp-notice is-ok';
                noticeTitle.textContent = 'Cuadre exacto verificado';
                noticeTxt.textContent = 'Lo entregado al proveedor (' + money(entregado) + ') coincide exactamente con las ' + facturas.length + ' factura(s).';
            } else if (diff > 0) {
                noticeBox.className = 'cc-mov-notice cc-fp-notice is-ok';
                noticeTitle.textContent = 'Vuelto a recibir: ' + money(diff);
                noticeTxt.textContent = 'Entregaste ' + money(entregado) + ' por un lote de ' + money(total) + '. Verifica el vuelto al cerrar.';
            } else {
                noticeBox.className = 'cc-mov-notice is-strong';
                noticeTitle.textContent = 'Abono parcial · Saldo pendiente: ' + money(Math.abs(diff));
                noticeTxt.textContent = 'Se registrará el pago con diferencia de ' + money(Math.abs(diff)) + ' respecto al total del lote.';
            }
        }
    }

    if (entregadoInput) {
        entregadoInput.addEventListener('input', function () {
            actualizarComparacion();
            guardarBorrador();
        });
    }

    $$('[data-fp-chip]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            if (!entregadoInput) { return; }
            var val = parseFloat(btn.getAttribute('data-fp-chip')) || 0;
            var actual = parseFloat(entregadoInput.value) || 0;
            entregadoInput.value = (actual + val).toFixed(2);
            actualizarComparacion();
            guardarBorrador();
        });
    });

    if (btnExacto) {
        btnExacto.addEventListener('click', function () {
            if (!entregadoInput) { return; }
            entregadoInput.value = totalLote().toFixed(2);
            actualizarComparacion();
            guardarBorrador();
        });
    }

    if (fechaInput) { fechaInput.addEventListener('change', guardarBorrador); }

    /* ---------------- Guardar pago en Caja Chica ---------------- */
    function cargarMovimientosCC() {
        var lista = Array.isArray(datos.movimientos) ? datos.movimientos.slice() : [];
        try {
            var raw = window.localStorage.getItem(CLAVE_CC);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) { lista = parsed; }
            }
        } catch (err) { /* nada */ }
        return lista;
    }

    function registrarPago(imprimir) {
        ocultarError();
        if (!proveedorSel) {
            mostrarError('Selecciona un proveedor antes de registrar el pago.');
            if (provInput) { provInput.focus(); abrirProveedores(); }
            return;
        }
        if (!facturas.length) {
            mostrarError('Agrega al menos una factura al lote.');
            if (montoInput) { montoInput.focus(); }
            return;
        }

        var total = Number(totalLote().toFixed(2));
        var lista = cargarMovimientosCC();
        var nextId = lista.reduce(function (m, x) { return Math.max(m, parseInt(x.id, 10) || 0); }, 46085) + 1;
        var nums = facturas.map(function (f) { return f.numero; }).filter(Boolean);
        var comprobante = nums.length ? nums.slice(0, 3).join(', ') : ('FAC-' + nextId);
        var entregado = parseFloat(entregadoInput ? entregadoInput.value : '');
        var detalleObs = 'Pago de ' + facturas.length + ' factura(s) a ' + proveedorSel +
            '. Total lote: ' + money(total) +
            (isFinite(entregado) && entregado > 0 ? ('. Entregado: ' + money(entregado)) : '') + '.';

        var fecha = (fechaInput && fechaInput.value) ? fechaInput.value : hoyISO();
        var d = new Date();
        var hora = dosDigitos(d.getHours()) + ':' + dosDigitos(d.getMinutes());
        var primeraFoto = null;
        for (var i = 0; i < facturas.length; i++) {
            if (facturas[i].foto) { primeraFoto = facturas[i].foto; break; }
        }

        var mov = {
            id: nextId,
            codigo: String(nextId),
            fecha: fecha,
            hora: hora,
            tipo: 'salida',
            categoria: 'Pago a proveedores',
            descripcion: 'Pago lote ' + facturas.length + ' factura(s) · ' + proveedorSel,
            comprobante: comprobante,
            monto: -Math.abs(total),
            usuario: USUARIO,
            pago_a: proveedorSel,
            estado: 'pendiente',
            observaciones: detalleObs,
            credito_fiscal: 'Aplica',
            forma_pago: formaPago,
            adjunto: primeraFoto,
            sucursal: (datos.caja && datos.caja.sucursal) || 'Casa Matriz · Sucursal Central',
            empleado: '',
            proveedor: proveedorSel,
            aprobado_por: '',
            creado_el: fecha + ' ' + hora,
            aprobado_el: ''
        };

        lista.unshift(mov);
        try {
            window.localStorage.setItem(CLAVE_CC, JSON.stringify(lista));
            window.sessionStorage.setItem('mg2026_cc_flash', JSON.stringify({
                mensaje: 'Pago de ' + money(total) + ' registrado para ' + proveedorSel + '.',
                tipo: 'ok'
            }));
        } catch (err) { /* nada */ }

        limpiarBorrador();

        if (imprimir && window.CajaChicaTicket) {
            toast('Pago registrado. Abriendo constancia...', 'ok');
            window.CajaChicaTicket.abrir(mov);
            facturas = [];
            seleccionarProveedor('', true);
            if (entregadoInput) { entregadoInput.value = ''; }
            renderTabla();
        } else {
            window.location.href = VOLVER;
        }
    }

    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            registrarPago(false);
        });
    }
    if (btnImprimir) {
        btnImprimir.addEventListener('click', function () { registrarPago(true); });
    }
    if (btnCancelar) {
        btnCancelar.addEventListener('click', function () { window.location.href = VOLVER; });
    }

    document.addEventListener('keydown', function (e) {
        if (document.querySelector('.modal-backdrop:not([hidden])')) { return; }
        if (e.key === 'Escape') {
            if (provMenu && !provMenu.hidden) { cerrarProveedores(); return; }
            e.preventDefault();
            window.location.href = VOLVER;
        } else if (e.key === 'F2') {
            e.preventDefault();
            if (provInput) { provInput.focus(); abrirProveedores(); }
        } else if (e.key === 'F4') {
            e.preventDefault();
            if (montoInput) { montoInput.focus(); montoInput.select(); }
        } else if (e.key === 'F8') {
            e.preventDefault();
            if (photoBtn) { photoBtn.click(); }
        } else if (e.key === 'F10') {
            e.preventDefault();
            registrarPago(false);
        }
    });

    /* ---------------- Inicio ---------------- */
    cargarBorrador();
    renderTabla();
})();
