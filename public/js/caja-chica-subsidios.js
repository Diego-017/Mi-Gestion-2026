/* ============================================================
   Mi Gestión 2026 · POS
   Caja Chica · Registrar Subsidio (Gas & Productos)

   Ruta: /caja-chica/subsidios
   Permite registrar subsidios en lote, validar códigos únicos,
   liquidar pendientes al cierre, exportar CSV y registrar salida
   opcional en Caja Chica (mg2026_caja_chica_v1).
   ============================================================ */
(function () {
    'use strict';

    var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
    var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

    var toast = function (msg, tipo) {
        if (typeof window.posToast === 'function') { window.posToast(msg, tipo); }
    };

    var datosEl = $('#datos-subsidios');
    if (!datosEl) { return; }

    var datos = {};
    try { datos = JSON.parse(datosEl.textContent) || {}; } catch (err) { datos = {}; }

    var CLAVE_SUB = 'mg2026_subsidios_v1';
    var CLAVE_CC = 'mg2026_caja_chica_v1';
    var VOLVER = String(datos.volver || '/caja-chica');
    var USUARIO = datos.usuario || 'Administrador';
    var SUCURSAL = (datos.caja && datos.caja.sucursal) || 'Casa Matriz · Sucursal Central';

    var TIPOS = [
        { id: 'E804',    label: 'E804 ($7.75)',          nombre: 'E804 · Subsidio Gas', monto: 7.75 },
        { id: 'E805',    label: 'E805 ($8.04)',          nombre: 'E805 · Subsidio Gas', monto: 8.04 },
        { id: 'CANASTA', label: 'Canasta Básica ($10.00)', nombre: 'Canasta Básica',   monto: 10.00 },
        { id: 'VALE',    label: 'Vale Empresa ($5.00)',  nombre: 'Vale Empresa',       monto: 5.00 },
        { id: 'CUPON',   label: 'Cupón Tienda ($2.50)',  nombre: 'Cupón Tienda',       monto: 2.50 },
        { id: 'OTRO',    label: 'Otro (monto libre)',    nombre: 'Otro subsidio',      monto: null }
    ];

    var ACCESOS = {
        'e804-gas':  { tipo: 'E804',    monto: 7.75,  entrega: 'Gas' },
        'e804-prod': { tipo: 'E804',    monto: 7.75,  entrega: 'Productos' },
        'e805-gas':  { tipo: 'E805',    monto: 8.04,  entrega: 'Gas' },
        'canasta':   { tipo: 'CANASTA', monto: 10.00, entrega: 'Productos' },
        'vale':      { tipo: 'VALE',    monto: 5.00,  entrega: 'Productos' }
    };

    var kpiTotal = $('#cc-sub-kpi-total');
    var kpiTotalSub = $('#cc-sub-kpi-total-sub');
    var kpiPend = $('#cc-sub-kpi-pend');
    var kpiPendSub = $('#cc-sub-kpi-pend-sub');
    var btnLiquidarTodos = $('#cc-sub-liquidar-todos');
    var kpiLiq = $('#cc-sub-kpi-liq');
    var kpiGas = $('#cc-sub-kpi-gas');
    var kpiProd = $('#cc-sub-kpi-prod');

    var batchTitle = $('#cc-sub-batch-title');
    var itemsWrap = $('#cc-sub-items');
    var btnAddTop = $('#cc-sub-add-top');
    var btnAddBottom = $('#cc-sub-add-bottom');
    var errorEl = $('#cc-sub-error');

    var loteGas = $('#cc-sub-lote-gas');
    var loteProd = $('#cc-sub-lote-prod');
    var loteCount = $('#cc-sub-lote-count');
    var loteTotal = $('#cc-sub-lote-total');

    var noticeBox = $('#cc-sub-notice');
    var noticeTitle = $('#cc-sub-notice-title');
    var noticeTxt = $('#cc-sub-notice-txt');

    var swCC = $('#cc-sub-sw-cc');
    var ccToggleBox = $('#cc-sub-cc-toggle');
    var form = $('#cc-sub-form');
    var btnImprimir = $('#cc-sub-imprimir');
    var btnLimpiar = $('#cc-sub-limpiar');
    var btnCancelar = $('#cc-sub-cancelar');

    var filterBtns = $$('[data-sub-filter]');
    var buscarInput = $('#cc-sub-buscar');
    var btnCsv = $('#cc-sub-csv');
    var tbody = $('#cc-sub-tbody');
    var emptyBox = $('#cc-sub-empty');

    var historial = cargarHistorial();
    var lote = [nuevoItem()];
    var filtroActual = 'todos';

    function esc(txt) {
        return String(txt == null ? '' : txt)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function money(n) {
        return '$' + Math.abs(Number(n) || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    function dosDigitos(n) { return n < 10 ? '0' + n : '' + n; }

    function hoyISO() {
        var d = new Date();
        return d.getFullYear() + '-' + dosDigitos(d.getMonth() + 1) + '-' + dosDigitos(d.getDate());
    }

    function fechaDMY(iso) {
        var p = String(iso || '').split('-');
        return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso;
    }

    function buscarTipo(id) {
        for (var i = 0; i < TIPOS.length; i++) {
            if (TIPOS[i].id === id) { return TIPOS[i]; }
        }
        return TIPOS[0];
    }

    function nuevoItem(preset) {
        var p = preset || {};
        var tipo = p.tipo || 'E804';
        var def = buscarTipo(tipo);
        return {
            codigo: '',
            tipo: tipo,
            monto: p.monto != null ? Number(p.monto) : (def.monto != null ? def.monto : 0),
            entrega: p.entrega || 'Gas',
            cliente: '',
            observaciones: ''
        };
    }

    function cargarHistorial() {
        try {
            var raw = window.localStorage.getItem(CLAVE_SUB);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) { return parsed; }
            }
        } catch (err) { /* nada */ }
        return [];
    }

    function guardarHistorial() {
        try { window.localStorage.setItem(CLAVE_SUB, JSON.stringify(historial)); } catch (err) { /* nada */ }
    }

    function swCCActivo() { return !!(swCC && swCC.classList.contains('is-on')); }

    function ocultarError() {
        if (errorEl && !errorEl.hidden) { errorEl.hidden = true; }
    }

    function mostrarError(msg) {
        if (!errorEl) { return; }
        errorEl.textContent = msg;
        errorEl.hidden = false;
    }

    /* ---------------- Render lote ---------------- */
    function renderLote() {
        if (!itemsWrap) { return; }
        if (batchTitle) {
            var n = lote.length;
            batchTitle.textContent = 'Canje de Subsidios (' + n + (n === 1 ? ' registro en lote)' : ' registros en lote)');
        }

        itemsWrap.innerHTML = lote.map(function (item, idx) {
            var opts = TIPOS.map(function (t) {
                return '<option value="' + esc(t.id) + '"' + (t.id === item.tipo ? ' selected' : '') + '>' + esc(t.label) + '</option>';
            }).join('');

            return '<div class="cc-sub-item" data-sub-idx="' + idx + '">' +
                '<div class="cc-sub-item-head">' +
                    '<span class="cc-sub-item-badge">' +
                        '<span class="cc-sub-item-num">' + (idx + 1) + '</span>' +
                        'Subsidio #' + (idx + 1) +
                    '</span>' +
                    (lote.length > 1
                        ? '<button type="button" class="cc-sub-item-del" data-sub-remove="' + idx + '" aria-label="Quitar subsidio">&times;</button>'
                        : '') +
                '</div>' +
                '<div class="cc-sub-row4">' +
                    '<div class="cc-mov-field">' +
                        '<label>Código único</label>' +
                        '<input type="text" data-sub-field="codigo" value="' + esc(item.codigo) + '" maxlength="32" placeholder="Ej. 396388144">' +
                    '</div>' +
                    '<div class="cc-mov-field">' +
                        '<label>Tipo de subsidio</label>' +
                        '<select data-sub-field="tipo">' + opts + '</select>' +
                    '</div>' +
                    '<div class="cc-mov-field">' +
                        '<label>Monto ($)</label>' +
                        '<div class="cc-sub-monto-box">' +
                            '<span aria-hidden="true">$</span>' +
                            '<input type="number" data-sub-field="monto" min="0.01" step="0.01" inputmode="decimal" value="' + Number(item.monto || 0).toFixed(2) + '">' +
                        '</div>' +
                    '</div>' +
                    '<div class="cc-mov-field">' +
                        '<span class="cc-mov-label">Tipo de entrega</span>' +
                        '<div class="cc-sub-entrega-toggle">' +
                            '<button type="button" class="cc-sub-entrega-btn' + (item.entrega === 'Gas' ? ' is-active' : '') + '" data-sub-entrega="Gas">' +
                                '<svg class="icon icon-xs" aria-hidden="true"><use href="#i-rayo"></use></svg> Gas' +
                            '</button>' +
                            '<button type="button" class="cc-sub-entrega-btn' + (item.entrega === 'Productos' ? ' is-active' : '') + '" data-sub-entrega="Productos">' +
                                '<svg class="icon icon-xs" aria-hidden="true"><use href="#i-carrito"></use></svg> Productos' +
                            '</button>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="cc-sub-row2">' +
                    '<div class="cc-mov-field">' +
                        '<label>Cliente</label>' +
                        '<input type="text" data-sub-field="cliente" value="' + esc(item.cliente) + '" maxlength="80" placeholder="Nombre del cliente o DUI">' +
                    '</div>' +
                    '<div class="cc-mov-field">' +
                        '<label>Observaciones (opcional)</label>' +
                        '<input type="text" data-sub-field="observaciones" value="' + esc(item.observaciones) + '" maxlength="140" placeholder="Ej. Cilindro de 25 lb, ticket POS, o nota adicional...">' +
                    '</div>' +
                '</div>' +
            '</div>';
        }).join('');

        actualizarResumenLote();
    }

    function codigosDuplicados() {
        var vistos = {};
        historial.forEach(function (h) {
            if (h.codigo) { vistos[String(h.codigo).trim().toUpperCase()] = 'historial'; }
        });
        for (var i = 0; i < lote.length; i++) {
            var c = (lote[i].codigo || '').trim().toUpperCase();
            if (!c) { continue; }
            if (vistos[c]) { return c; }
            vistos[c] = 'lote';
        }
        return '';
    }

    function actualizarResumenLote() {
        var gas = 0;
        var prod = 0;
        var total = 0;
        var validos = 0;

        lote.forEach(function (item) {
            if (item.entrega === 'Productos') { prod++; } else { gas++; }
            var m = Number(item.monto) || 0;
            if (m > 0) {
                total += m;
                validos++;
            }
        });

        if (loteGas) { loteGas.textContent = String(gas); }
        if (loteProd) { loteProd.textContent = String(prod); }
        if (loteCount) { loteCount.textContent = validos + (validos === 1 ? ' subsidio con monto' : ' subsidios con monto'); }
        if (loteTotal) { loteTotal.textContent = money(total); }

        var dup = codigosDuplicados();
        if (noticeBox && noticeTitle && noticeTxt) {
            if (dup) {
                noticeBox.className = 'cc-mov-notice is-strong';
                noticeTitle.textContent = 'Código duplicado: ' + dup;
                noticeTxt.textContent = 'Este código ya existe en el historial o dentro del mismo lote. Cámbialo para evitar duplicados.';
            } else {
                noticeBox.className = 'cc-mov-notice is-ok';
                noticeTitle.textContent = 'Códigos listos para guardar';
                noticeTxt.textContent = 'Si dejas el código vacío, se genera un folio único automático.';
            }
        }
    }

    if (itemsWrap) {
        itemsWrap.addEventListener('input', function (e) {
            var card = e.target.closest('[data-sub-idx]');
            if (!card) { return; }
            var idx = parseInt(card.getAttribute('data-sub-idx'), 10);
            var field = e.target.getAttribute('data-sub-field');
            if (isNaN(idx) || !lote[idx] || !field) { return; }

            lote[idx][field] = field === 'monto' ? (parseFloat(e.target.value) || 0) : e.target.value;
            ocultarError();
            actualizarResumenLote();
        });

        itemsWrap.addEventListener('change', function (e) {
            var card = e.target.closest('[data-sub-idx]');
            if (!card) { return; }
            var idx = parseInt(card.getAttribute('data-sub-idx'), 10);
            var field = e.target.getAttribute('data-sub-field');
            if (isNaN(idx) || !lote[idx] || field !== 'tipo') { return; }

            var nuevoTipo = e.target.value;
            lote[idx].tipo = nuevoTipo;
            var def = buscarTipo(nuevoTipo);
            if (def.monto != null) {
                lote[idx].monto = def.monto;
                var montoInp = card.querySelector('[data-sub-field="monto"]');
                if (montoInp) { montoInp.value = def.monto.toFixed(2); }
            }
            actualizarResumenLote();
        });

        itemsWrap.addEventListener('click', function (e) {
            var rem = e.target.closest('[data-sub-remove]');
            if (rem) {
                var idx = parseInt(rem.getAttribute('data-sub-remove'), 10);
                if (!isNaN(idx) && lote.length > 1) {
                    lote.splice(idx, 1);
                    renderLote();
                }
                return;
            }
            var entBtn = e.target.closest('[data-sub-entrega]');
            if (entBtn) {
                var card = entBtn.closest('[data-sub-idx]');
                var cIdx = card ? parseInt(card.getAttribute('data-sub-idx'), 10) : -1;
                if (!isNaN(cIdx) && lote[cIdx]) {
                    lote[cIdx].entrega = entBtn.getAttribute('data-sub-entrega') || 'Gas';
                    renderLote();
                }
            }
        });
    }

    function agregarAlLote(preset) {
        lote.push(nuevoItem(preset));
        renderLote();
        var ultima = itemsWrap ? itemsWrap.querySelector('[data-sub-idx="' + (lote.length - 1) + '"] [data-sub-field="codigo"]') : null;
        if (ultima) { ultima.focus(); }
    }

    if (btnAddTop) { btnAddTop.addEventListener('click', function () { agregarAlLote(); }); }
    if (btnAddBottom) { btnAddBottom.addEventListener('click', function () { agregarAlLote(); }); }

    $$('[data-sub-quick]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var preset = ACCESOS[btn.getAttribute('data-sub-quick')];
            if (!preset) { return; }
            var ultimo = lote[lote.length - 1];
            if (ultimo && !ultimo.codigo && !ultimo.cliente) {
                ultimo.tipo = preset.tipo;
                ultimo.monto = preset.monto;
                ultimo.entrega = preset.entrega;
                renderLote();
                var codInp = itemsWrap ? itemsWrap.querySelector('[data-sub-idx="' + (lote.length - 1) + '"] [data-sub-field="codigo"]') : null;
                if (codInp) { codInp.focus(); }
            } else {
                agregarAlLote(preset);
            }
        });
    });

    if (ccToggleBox && swCC) {
        ccToggleBox.addEventListener('click', function () {
            var on = !swCCActivo();
            swCC.classList.toggle('is-on', on);
            swCC.setAttribute('aria-checked', on ? 'true' : 'false');
        });
    }

    /* ---------------- Guardar subsidios ---------------- */
    function generarCodigo(tipo) {
        var pref = tipo || 'SUB';
        var rand = Math.floor(100000 + Math.random() * 899999);
        return pref + '-' + rand;
    }

    function guardarSubsidios(imprimir) {
        ocultarError();
        var dup = codigosDuplicados();
        if (dup) {
            mostrarError('El código "' + dup + '" está duplicado. Corrígelo antes de guardar.');
            return;
        }
        for (var i = 0; i < lote.length; i++) {
            if (!(Number(lote[i].monto) > 0)) {
                mostrarError('El Subsidio #' + (i + 1) + ' debe tener un monto mayor a $0.00.');
                return;
            }
        }

        var fecha = hoyISO();
        var d = new Date();
        var hora = dosDigitos(d.getHours()) + ':' + dosDigitos(d.getMinutes());
        var nuevos = [];
        var total = 0;

        lote.forEach(function (item) {
            var def = buscarTipo(item.tipo);
            var cod = (item.codigo || '').trim() || generarCodigo(item.tipo);
            var monto = Number(Number(item.monto).toFixed(2));
            total += monto;
            var reg = {
                id: Date.now() + Math.floor(Math.random() * 1000),
                fecha: fecha,
                hora: hora,
                codigo: cod,
                tipo: item.tipo,
                tipo_nombre: def.nombre,
                entrega: item.entrega || 'Gas',
                cliente: (item.cliente || '').trim() || 'Cliente mostrador',
                observaciones: (item.observaciones || '').trim(),
                monto: monto,
                estado: 'pendiente',
                usuario: USUARIO
            };
            nuevos.push(reg);
            historial.unshift(reg);
        });

        guardarHistorial();

        var movCC = null;
        if (swCCActivo()) {
            var listaCC = Array.isArray(datos.movimientos) ? datos.movimientos.slice() : [];
            try {
                var rawCC = window.localStorage.getItem(CLAVE_CC);
                if (rawCC) {
                    var parsedCC = JSON.parse(rawCC);
                    if (Array.isArray(parsedCC)) { listaCC = parsedCC; }
                }
            } catch (err) { /* nada */ }

            var nextId = listaCC.reduce(function (m, x) { return Math.max(m, parseInt(x.id, 10) || 0); }, 46085) + 1;
            movCC = {
                id: nextId,
                codigo: String(nextId),
                fecha: fecha,
                hora: hora,
                tipo: 'salida',
                categoria: 'Subsidios canjeo',
                descripcion: 'Canje de ' + nuevos.length + ' subsidio(s) (' + nuevos.map(function (r) { return r.codigo; }).slice(0, 3).join(', ') + ')',
                comprobante: nuevos[0].codigo,
                monto: -Math.abs(Number(total.toFixed(2))),
                usuario: USUARIO,
                pago_a: nuevos.length === 1 ? nuevos[0].cliente : 'Varios clientes',
                estado: 'pendiente',
                observaciones: 'Registro automático desde módulo de Subsidios (' + nuevos.length + ' registro(s)).',
                credito_fiscal: 'No aplica',
                forma_pago: 'Efectivo',
                adjunto: null,
                sucursal: SUCURSAL,
                empleado: '',
                proveedor: '',
                aprobado_por: '',
                creado_el: fecha + ' ' + hora,
                aprobado_el: ''
            };
            listaCC.unshift(movCC);
            try { window.localStorage.setItem(CLAVE_CC, JSON.stringify(listaCC)); } catch (err) { /* nada */ }
        }

        toast(nuevos.length + (nuevos.length === 1 ? ' subsidio guardado (' : ' subsidios guardados (') + money(total) + ').', 'ok');

        if (imprimir && window.CajaChicaTicket) {
            var ticketData = movCC || {
                id: nuevos[0].id,
                codigo: nuevos[0].codigo,
                fecha: fecha,
                hora: hora,
                tipo: 'salida',
                categoria: 'Subsidios canjeo',
                descripcion: 'Canje de ' + nuevos.length + ' subsidio(s) · ' + nuevos[0].tipo_nombre,
                comprobante: nuevos[0].codigo,
                monto: -Math.abs(Number(total.toFixed(2))),
                usuario: USUARIO,
                pago_a: nuevos[0].cliente,
                estado: 'pendiente',
                sucursal: SUCURSAL
            };
            window.CajaChicaTicket.abrir(ticketData);
        }

        lote = [nuevoItem()];
        renderLote();
        renderHistorial();
    }

    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            guardarSubsidios(false);
        });
    }
    if (btnImprimir) { btnImprimir.addEventListener('click', function () { guardarSubsidios(true); }); }
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function () {
            lote = [nuevoItem()];
            ocultarError();
            renderLote();
        });
    }
    if (btnCancelar) { btnCancelar.addEventListener('click', function () { window.location.href = VOLVER; }); }

    /* ---------------- KPIs e Historial ---------------- */
    function renderKPIs() {
        var total = 0;
        var pend = 0;
        var pendCount = 0;
        var liq = 0;
        var gas = 0;
        var prod = 0;

        historial.forEach(function (h) {
            var m = Number(h.monto) || 0;
            total += m;
            if (h.estado === 'liquidado') { liq += m; }
            else { pend += m; pendCount++; }
            if (h.entrega === 'Productos') { prod++; } else { gas++; }
        });

        if (kpiTotal) { kpiTotal.textContent = money(total); }
        if (kpiTotalSub) { kpiTotalSub.textContent = historial.length + (historial.length === 1 ? ' registro en historial' : ' registros en historial'); }
        if (kpiPend) { kpiPend.textContent = money(pend); }
        if (kpiPendSub) { kpiPendSub.textContent = pendCount + (pendCount === 1 ? ' pendiente' : ' pendientes'); }
        if (btnLiquidarTodos) { btnLiquidarTodos.hidden = pendCount === 0; }
        if (kpiLiq) { kpiLiq.textContent = money(liq); }
        if (kpiGas) { kpiGas.textContent = String(gas); }
        if (kpiProd) { kpiProd.textContent = String(prod); }
    }

    function historialFiltrado() {
        var q = (buscarInput ? buscarInput.value : '').trim().toLowerCase();
        return historial.filter(function (h) {
            if (filtroActual === 'pendiente' && h.estado !== 'pendiente') { return false; }
            if (filtroActual === 'liquidado' && h.estado !== 'liquidado') { return false; }
            if (filtroActual === 'Gas' && h.entrega !== 'Gas') { return false; }
            if (filtroActual === 'Productos' && h.entrega !== 'Productos') { return false; }
            if (q) {
                var txt = (h.codigo + ' ' + h.cliente + ' ' + h.tipo_nombre).toLowerCase();
                if (txt.indexOf(q) === -1) { return false; }
            }
            return true;
        });
    }

    function renderHistorial() {
        renderKPIs();
        if (!tbody || !emptyBox) { return; }
        var lista = historialFiltrado();
        emptyBox.hidden = lista.length > 0;

        if (!lista.length) {
            tbody.innerHTML = '';
            return;
        }

        tbody.innerHTML = lista.map(function (h) {
            var esProd = h.entrega === 'Productos';
            var esLiq = h.estado === 'liquidado';
            return '<tr data-sub-id="' + esc(h.id) + '">' +
                '<td>' + esc(fechaDMY(h.fecha)) + '</td>' +
                '<td><strong>' + esc(h.codigo) + '</strong></td>' +
                '<td>' + esc(h.tipo_nombre || h.tipo) + '</td>' +
                '<td><span class="cc-sub-pill ' + (esProd ? 'is-prod' : 'is-gas') + '">' + esc(h.entrega) + '</span></td>' +
                '<td>' + esc(h.cliente) + '</td>' +
                '<td class="is-right cc-fp-row-monto">' + money(h.monto) + '</td>' +
                '<td><span class="cc-sub-pill ' + (esLiq ? 'is-liq' : 'is-pend') + '">' + (esLiq ? 'Liquidado' : 'Pendiente') + '</span></td>' +
                '<td class="is-center">' +
                    '<button type="button" class="cc-fp-row-photo" data-sub-liq="' + esc(h.id) + '" title="' + (esLiq ? 'Marcar pendiente' : 'Liquidar') + '">' + (esLiq ? '↺' : '✓') + '</button> ' +
                    '<button type="button" class="cc-fp-row-del" data-sub-del="' + esc(h.id) + '" title="Eliminar">&times;</button>' +
                '</td>' +
            '</tr>';
        }).join('');
    }

    if (btnLiquidarTodos) {
        btnLiquidarTodos.addEventListener('click', function () {
            var n = 0;
            historial.forEach(function (h) {
                if (h.estado !== 'liquidado') { h.estado = 'liquidado'; n++; }
            });
            guardarHistorial();
            renderHistorial();
            toast(n + ' subsidio(s) marcados como liquidados.', 'ok');
        });
    }

    filterBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            filtroActual = btn.getAttribute('data-sub-filter') || 'todos';
            filterBtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
            renderHistorial();
        });
    });

    if (buscarInput) { buscarInput.addEventListener('input', renderHistorial); }

    if (tbody) {
        tbody.addEventListener('click', function (e) {
            var liqBtn = e.target.closest('[data-sub-liq]');
            if (liqBtn) {
                var idL = liqBtn.getAttribute('data-sub-liq');
                historial.forEach(function (h) {
                    if (String(h.id) === String(idL)) {
                        h.estado = h.estado === 'liquidado' ? 'pendiente' : 'liquidado';
                    }
                });
                guardarHistorial();
                renderHistorial();
                return;
            }
            var delBtn = e.target.closest('[data-sub-del]');
            if (delBtn) {
                var idD = delBtn.getAttribute('data-sub-del');
                historial = historial.filter(function (h) { return String(h.id) !== String(idD); });
                guardarHistorial();
                renderHistorial();
                actualizarResumenLote();
            }
        });
    }

    if (btnCsv) {
        btnCsv.addEventListener('click', function () {
            var lista = historialFiltrado();
            if (!lista.length) { toast('No hay registros para exportar.', 'warn'); return; }
            var lineas = ['Fecha,Codigo,Tipo,Entrega,Cliente,Monto,Estado'];
            lista.forEach(function (h) {
                lineas.push([
                    fechaDMY(h.fecha),
                    '"' + String(h.codigo).replace(/"/g, '""') + '"',
                    '"' + String(h.tipo_nombre || h.tipo).replace(/"/g, '""') + '"',
                    h.entrega,
                    '"' + String(h.cliente).replace(/"/g, '""') + '"',
                    Number(h.monto || 0).toFixed(2),
                    h.estado
                ].join(','));
            });
            var blob = new Blob([lineas.join('\n')], { type: 'text/csv;charset=utf-8;' });
            var url = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = url;
            a.download = 'subsidios-' + hoyISO() + '.csv';
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        });
    }

    document.addEventListener('keydown', function (e) {
        if (document.querySelector('.modal-backdrop:not([hidden])')) { return; }
        if (e.key === 'Escape') {
            e.preventDefault();
            window.location.href = VOLVER;
        } else if (e.key === 'F2') {
            e.preventDefault();
            var primero = itemsWrap ? itemsWrap.querySelector('[data-sub-field="codigo"]') : null;
            if (primero) { primero.focus(); }
        } else if (e.key === 'F4') {
            e.preventDefault();
            agregarAlLote();
        } else if (e.key === 'F10') {
            e.preventDefault();
            guardarSubsidios(false);
        }
    });

    /* ---------------- Inicio ---------------- */
    renderLote();
    renderHistorial();
})();
