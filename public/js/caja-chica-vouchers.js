/* ============================================================
   Mi Gestión 2026 · POS
   Caja Chica · Vouchers (Registro, Consultas y Configuración)

   Ruta: /caja-chica/vouchers
   Persistencia local:
     - mg2026_vouchers_v1     (lista de vouchers)
     - mg2026_vouchers_cfg_v1 (correlativos por sucursal)
   ============================================================ */
(function () {
    'use strict';

    var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
    var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

    var toast = function (msg, tipo) {
        if (typeof window.posToast === 'function') { window.posToast(msg, tipo); }
    };

    var datosEl = $('#datos-vouchers');
    if (!datosEl) { return; }

    var datos = {};
    try { datos = JSON.parse(datosEl.textContent) || {}; } catch (err) { datos = {}; }

    var CLAVE_VOU = 'mg2026_vouchers_v1';
    var CLAVE_CFG = 'mg2026_vouchers_cfg_v1';
    var VOLVER = String(datos.volver || '/caja-chica');
    var USUARIO = datos.usuario || 'Administrador';
    var SUCURSAL_ACTIVA = datos.sucursalActiva || 'CASA MATRIZ · LAS PALMERAS';
    var VENTAS_POS = Number(datos.ventasTarjetaPos || 75);

    var tituloEl = $('#cc-vou-titulo');
    var pillCorr = $('#cc-vou-pill-corr');
    var nextBadge = $('#cc-vou-next-badge');
    var tabBtns = $$('[data-vou-tab]');
    var panels = $$('[data-vou-panel]');

    var form = $('#cc-vou-form');
    var numInput = $('#cc-vou-numero');
    var montoInput = $('#cc-vou-monto');
    var terminalSelect = $('#cc-vou-terminal');
    var errorEl = $('#cc-vou-error');

    var kpiTotal = $('#cc-vou-kpi-total');
    var kpiCount = $('#cc-vou-kpi-count');
    var kpiPos = $('#cc-vou-kpi-pos');
    var kpiDiffBox = $('#cc-vou-kpi-diff-box');
    var kpiDiff = $('#cc-vou-kpi-diff');

    var diaTitulo = $('#cc-vou-dia-titulo');
    var btnHoy = $('#cc-vou-hoy');
    var fechaDia = $('#cc-vou-fecha');
    var btnCsvDia = $('#cc-vou-csv-dia');
    var tbodyDia = $('#cc-vou-tbody-dia');
    var emptyDia = $('#cc-vou-empty-dia');

    /* Consultas */
    var desdeInput = $('#cc-vou-desde');
    var hastaInput = $('#cc-vou-hasta');
    var estadoSelect = $('#cc-vou-estado');
    var btnCsvCon = $('#cc-vou-csv-con');
    var btnPrintCon = $('#cc-vou-print-con');
    var perPageSelect = $('#cc-vou-perpage');
    var buscarInput = $('#cc-vou-buscar');
    var tbodyCon = $('#cc-vou-tbody-con');
    var emptyCon = $('#cc-vou-empty-con');
    var conTotalEl = $('#cc-vou-con-total');
    var pagerInfo = $('#cc-vou-pager-info');
    var btnPrev = $('#cc-vou-prev');
    var btnNext = $('#cc-vou-next');
    var pageCur = $('#cc-vou-page-cur');

    /* Configuración */
    var cfgSucursal = $('#cc-vou-cfg-sucursal');
    var cfgNueva = $('#cc-vou-cfg-nueva');
    var cfgInicial = $('#cc-vou-cfg-inicial');
    var cfgGuardar = $('#cc-vou-cfg-guardar');
    var cfgTbody = $('#cc-vou-cfg-tbody');

    var vouchers = cargarVouchers();
    var config = cargarConfig();
    var sortCol = 'correlativo';
    var sortDir = 'desc';
    var paginaActual = 1;

    function esc(txt) {
        return String(txt == null ? '' : txt)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function money(n) {
        var v = Number(n) || 0;
        var abs = Math.abs(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        return (v < 0 ? '-$' : '$') + abs;
    }

    function dosDigitos(n) { return n < 10 ? '0' + n : '' + n; }

    function hoyISO() {
        var d = new Date();
        return d.getFullYear() + '-' + dosDigitos(d.getMonth() + 1) + '-' + dosDigitos(d.getDate());
    }

    function restarDiasISO(dias) {
        var d = new Date();
        d.setDate(d.getDate() - dias);
        return d.getFullYear() + '-' + dosDigitos(d.getMonth() + 1) + '-' + dosDigitos(d.getDate());
    }

    function fechaDMY(iso) {
        var p = String(iso || '').split('-');
        return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso;
    }

    function cargarVouchers() {
        try {
            var raw = window.localStorage.getItem(CLAVE_VOU);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) { return parsed; }
            }
        } catch (err) { /* nada */ }
        return [];
    }

    function guardarVouchers() {
        try { window.localStorage.setItem(CLAVE_VOU, JSON.stringify(vouchers)); } catch (err) { /* nada */ }
    }

    function cargarConfig() {
        var base = {};
        base[SUCURSAL_ACTIVA] = { inicial: 1, proximo: 1 };
        try {
            var raw = window.localStorage.getItem(CLAVE_CFG);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    if (!parsed[SUCURSAL_ACTIVA]) { parsed[SUCURSAL_ACTIVA] = { inicial: 1, proximo: 1 }; }
                    return parsed;
                }
            }
        } catch (err) { /* nada */ }
        return base;
    }

    function guardarConfig() {
        try { window.localStorage.setItem(CLAVE_CFG, JSON.stringify(config)); } catch (err) { /* nada */ }
    }

    function proximoCorrelativo() {
        var c = config[SUCURSAL_ACTIVA] || { inicial: 1, proximo: 1 };
        return Number(c.proximo) || 1;
    }

    function actualizarCorrelativoUI() {
        var p = proximoCorrelativo();
        if (pillCorr) { pillCorr.textContent = 'Próx. correlativo: ' + p; }
        if (nextBadge) { nextBadge.textContent = 'Próximo correlativo: ' + p; }
    }

    /* ---------------- Tabs ---------------- */
    var TITULOS = {
        vouchers: 'Vouchers',
        consultas: 'Consultas de Vouchers',
        configuracion: 'Configuración de Vouchers'
    };

    function activarTab(nombre) {
        panels.forEach(function (p) {
            p.hidden = p.getAttribute('data-vou-panel') !== nombre;
        });
        tabBtns.forEach(function (b) {
            var activo = b.getAttribute('data-vou-tab') === nombre;
            if (b.getAttribute('role') === 'tab') {
                b.classList.toggle('is-active', activo);
                b.setAttribute('aria-selected', activo ? 'true' : 'false');
            }
        });
        if (tituloEl) { tituloEl.textContent = TITULOS[nombre] || 'Vouchers'; }
        if (nombre === 'consultas') { renderConsultas(); }
        if (nombre === 'configuracion') { renderConfiguracion(); }
        if (nombre === 'vouchers') {
            renderDia();
            if (numInput) { numInput.focus(); }
        }
    }

    tabBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            activarTab(btn.getAttribute('data-vou-tab') || 'vouchers');
        });
    });

    /* ---------------- Tab 1: Registro y Día ---------------- */
    function ocultarError() {
        if (errorEl && !errorEl.hidden) { errorEl.hidden = true; }
    }

    function mostrarError(msg) {
        if (!errorEl) { return; }
        errorEl.textContent = msg;
        errorEl.hidden = false;
    }

    function vouchersDelDia() {
        var f = (fechaDia && fechaDia.value) ? fechaDia.value : hoyISO();
        return vouchers.filter(function (v) { return v.fecha === f; });
    }

    function renderDia() {
        actualizarCorrelativoUI();
        var f = (fechaDia && fechaDia.value) ? fechaDia.value : hoyISO();
        var dmy = fechaDMY(f);
        if (diaTitulo) { diaTitulo.textContent = 'Vouchers del día: ' + dmy; }

        var lista = vouchersDelDia();
        var total = 0;
        var activos = 0;

        lista.forEach(function (v) {
            if (v.estado !== 'anulado') {
                total += Number(v.monto) || 0;
                activos++;
            }
        });

        var diff = Number((total - VENTAS_POS).toFixed(2));
        if (kpiTotal) { kpiTotal.textContent = money(total); }
        if (kpiCount) { kpiCount.textContent = String(activos); }
        if (kpiPos) { kpiPos.textContent = money(VENTAS_POS); }
        if (kpiDiff) { kpiDiff.textContent = (diff > 0 ? '+' : '') + money(diff); }
        if (kpiDiffBox) { kpiDiffBox.classList.toggle('is-ok', Math.abs(diff) < 0.005); }

        if (emptyDia) {
            emptyDia.textContent = 'No hay vouchers registrados para el ' + dmy + '.';
            emptyDia.hidden = lista.length > 0;
        }
        if (!tbodyDia) { return; }

        if (!lista.length) {
            tbodyDia.innerHTML = '';
            return;
        }

        tbodyDia.innerHTML = lista.map(function (v) {
            var anulado = v.estado === 'anulado';
            return '<tr>' +
                '<td><strong>' + esc(v.correlativo) + '</strong></td>' +
                '<td>' + esc(v.numero) + '</td>' +
                '<td>' + esc(v.terminal) + '</td>' +
                '<td class="is-right cc-fp-row-monto">' + money(v.monto) + '</td>' +
                '<td>' + esc(v.usuario) + '</td>' +
                '<td><span class="cc-sub-pill ' + (anulado ? 'cc-vou-pill-anu' : 'is-liq') + '">' + (anulado ? 'Anulado' : 'Activo') + '</span></td>' +
                '<td class="is-center">' +
                    '<button type="button" class="cc-fp-row-del" data-vou-toggle="' + esc(v.id) + '">' + (anulado ? 'Reactivar' : 'Anular') + '</button>' +
                '</td>' +
            '</tr>';
        }).join('');
    }

    function registrarVoucher() {
        ocultarError();
        var numero = numInput ? numInput.value.trim() : '';
        var monto = parseFloat(montoInput ? montoInput.value : '');
        var terminal = terminalSelect ? terminalSelect.value : 'BAC Credomatic';

        if (!numero) {
            mostrarError('Ingresa el número de voucher.');
            if (numInput) { numInput.focus(); }
            return;
        }
        if (!isFinite(monto) || monto <= 0) {
            mostrarError('Ingresa un monto mayor a $0.00.');
            if (montoInput) { montoInput.focus(); }
            return;
        }

        var fecha = (fechaDia && fechaDia.value) ? fechaDia.value : hoyISO();
        var d = new Date();
        var hora = dosDigitos(d.getHours()) + ':' + dosDigitos(d.getMinutes());
        var corr = proximoCorrelativo();

        vouchers.unshift({
            id: Date.now() + Math.floor(Math.random() * 1000),
            fecha: fecha,
            hora: hora,
            correlativo: corr,
            numero: numero,
            terminal: terminal,
            monto: Number(monto.toFixed(2)),
            usuario: USUARIO,
            sucursal: SUCURSAL_ACTIVA,
            estado: 'activo'
        });

        config[SUCURSAL_ACTIVA] = config[SUCURSAL_ACTIVA] || { inicial: 1, proximo: 1 };
        config[SUCURSAL_ACTIVA].proximo = corr + 1;

        guardarVouchers();
        guardarConfig();

        if (numInput) { numInput.value = ''; }
        if (montoInput) { montoInput.value = ''; }
        renderDia();
        toast('Voucher #' + corr + ' (' + money(monto) + ') registrado.', 'ok');
        if (numInput) { numInput.focus(); }
    }

    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            registrarVoucher();
        });
    }

    if (tbodyDia) {
        tbodyDia.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-vou-toggle]');
            if (!btn) { return; }
            var id = btn.getAttribute('data-vou-toggle');
            vouchers.forEach(function (v) {
                if (String(v.id) === String(id)) {
                    v.estado = v.estado === 'anulado' ? 'activo' : 'anulado';
                }
            });
            guardarVouchers();
            renderDia();
        });
    }

    if (btnHoy && fechaDia) {
        btnHoy.addEventListener('click', function () {
            fechaDia.value = hoyISO();
            renderDia();
        });
    }
    if (fechaDia) { fechaDia.addEventListener('change', renderDia); }

    function exportarCSV(lista, nombreArchivo) {
        if (!lista.length) { toast('No hay vouchers para exportar.', 'warn'); return; }
        var lineas = ['Fecha,Hora,Correlativo,Numero,Terminal,Monto,Usuario,Estado'];
        lista.forEach(function (v) {
            lineas.push([
                fechaDMY(v.fecha),
                v.hora || '',
                v.correlativo,
                '"' + String(v.numero).replace(/"/g, '""') + '"',
                '"' + String(v.terminal || '').replace(/"/g, '""') + '"',
                Number(v.monto || 0).toFixed(2),
                '"' + String(v.usuario || '').replace(/"/g, '""') + '"',
                v.estado
            ].join(','));
        });
        var blob = new Blob([lineas.join('\n')], { type: 'text/csv;charset=utf-8;' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = nombreArchivo;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    if (btnCsvDia) {
        btnCsvDia.addEventListener('click', function () {
            var f = (fechaDia && fechaDia.value) ? fechaDia.value : hoyISO();
            exportarCSV(vouchersDelDia(), 'vouchers-' + f + '.csv');
        });
    }

    /* ---------------- Tab 2: Consultas ---------------- */
    function filtradosConsultas() {
        var desde = desdeInput ? desdeInput.value : '';
        var hasta = hastaInput ? hastaInput.value : '';
        var estado = estadoSelect ? estadoSelect.value : 'todos';
        var q = (buscarInput ? buscarInput.value : '').trim().toLowerCase();

        var res = vouchers.filter(function (v) {
            if (desde && v.fecha < desde) { return false; }
            if (hasta && v.fecha > hasta) { return false; }
            if (estado !== 'todos' && v.estado !== estado) { return false; }
            if (q) {
                var txt = (v.correlativo + ' ' + v.numero + ' ' + v.usuario + ' ' + v.terminal).toLowerCase();
                if (txt.indexOf(q) === -1) { return false; }
            }
            return true;
        });

        res.sort(function (a, b) {
            var va = a[sortCol];
            var vb = b[sortCol];
            if (sortCol === 'correlativo' || sortCol === 'monto') {
                va = Number(va) || 0;
                vb = Number(vb) || 0;
            } else {
                va = String(va || '').toLowerCase();
                vb = String(vb || '').toLowerCase();
            }
            if (va < vb) { return sortDir === 'asc' ? -1 : 1; }
            if (va > vb) { return sortDir === 'asc' ? 1 : -1; }
            return 0;
        });
        return res;
    }

    function renderConsultas() {
        var lista = filtradosConsultas();
        var perPage = parseInt(perPageSelect ? perPageSelect.value : '10', 10) || 10;
        var totalPaginas = Math.max(1, Math.ceil(lista.length / perPage));
        if (paginaActual > totalPaginas) { paginaActual = totalPaginas; }

        var inicio = (paginaActual - 1) * perPage;
        var slice = lista.slice(inicio, inicio + perPage);

        var totalActivos = lista.reduce(function (acc, v) {
            return v.estado !== 'anulado' ? acc + (Number(v.monto) || 0) : acc;
        }, 0);

        if (conTotalEl) { conTotalEl.textContent = money(totalActivos); }
        if (emptyCon) { emptyCon.hidden = slice.length > 0; }
        if (tbodyCon) {
            tbodyCon.innerHTML = slice.map(function (v) {
                var anulado = v.estado === 'anulado';
                return '<tr>' +
                    '<td>' + esc(fechaDMY(v.fecha)) + ' ' + esc(v.hora || '') + '</td>' +
                    '<td><strong>' + esc(v.correlativo) + '</strong></td>' +
                    '<td>' + esc(v.numero) + '</td>' +
                    '<td class="is-right cc-fp-row-monto">' + money(v.monto) + '</td>' +
                    '<td>' + esc(v.usuario) + '</td>' +
                    '<td><span class="cc-sub-pill ' + (anulado ? 'cc-vou-pill-anu' : 'is-liq') + '">' + (anulado ? 'Anulado' : 'Activo') + '</span></td>' +
                '</tr>';
            }).join('');
        }

        if (pagerInfo) {
            pagerInfo.textContent = lista.length
                ? (inicio + 1) + ' a ' + Math.min(inicio + perPage, lista.length) + ' de ' + lista.length
                : 'Sin registros';
        }
        if (pageCur) { pageCur.textContent = paginaActual + ' / ' + totalPaginas; }
        if (btnPrev) { btnPrev.disabled = paginaActual <= 1; }
        if (btnNext) { btnNext.disabled = paginaActual >= totalPaginas; }
    }

    $$('[data-vou-range]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var r = btn.getAttribute('data-vou-range');
            var hoy = hoyISO();
            if (r === 'hoy') {
                if (desdeInput) { desdeInput.value = hoy; }
                if (hastaInput) { hastaInput.value = hoy; }
            } else if (r === '7d') {
                if (desdeInput) { desdeInput.value = restarDiasISO(7); }
                if (hastaInput) { hastaInput.value = hoy; }
            } else if (r === '30d') {
                if (desdeInput) { desdeInput.value = restarDiasISO(30); }
                if (hastaInput) { hastaInput.value = hoy; }
            } else {
                if (desdeInput) { desdeInput.value = ''; }
                if (hastaInput) { hastaInput.value = ''; }
            }
            paginaActual = 1;
            renderConsultas();
        });
    });

    [desdeInput, hastaInput, estadoSelect, perPageSelect].forEach(function (el) {
        if (el) {
            el.addEventListener('change', function () { paginaActual = 1; renderConsultas(); });
        }
    });
    if (buscarInput) {
        buscarInput.addEventListener('input', function () { paginaActual = 1; renderConsultas(); });
    }

    $$('[data-vou-sort]').forEach(function (th) {
        th.addEventListener('click', function () {
            var col = th.getAttribute('data-vou-sort');
            if (sortCol === col) { sortDir = sortDir === 'asc' ? 'desc' : 'asc'; }
            else { sortCol = col; sortDir = 'asc'; }
            renderConsultas();
        });
    });

    if (btnPrev) { btnPrev.addEventListener('click', function () { if (paginaActual > 1) { paginaActual--; renderConsultas(); } }); }
    if (btnNext) { btnNext.addEventListener('click', function () { paginaActual++; renderConsultas(); }); }
    if (btnCsvCon) { btnCsvCon.addEventListener('click', function () { exportarCSV(filtradosConsultas(), 'vouchers-consulta-' + hoyISO() + '.csv'); }); }
    if (btnPrintCon) { btnPrintCon.addEventListener('click', function () { window.print(); }); }

    /* ---------------- Tab 3: Configuración ---------------- */
    function renderConfiguracion() {
        var sucursales = Object.keys(config);
        if (cfgSucursal) {
            cfgSucursal.innerHTML = sucursales.map(function (s) {
                return '<option value="' + esc(s) + '"' + (s === SUCURSAL_ACTIVA ? ' selected' : '') + '>' + esc(s) + '</option>';
            }).join('');
            var selCfg = config[cfgSucursal.value] || { inicial: 1 };
            if (cfgInicial) { cfgInicial.value = selCfg.inicial || 1; }
        }
        if (cfgTbody) {
            cfgTbody.innerHTML = sucursales.map(function (s) {
                var c = config[s] || { inicial: 1, proximo: 1 };
                var esActiva = s === SUCURSAL_ACTIVA;
                return '<tr>' +
                    '<td><strong>' + esc(s) + '</strong>' + (esActiva ? '<span class="cc-vou-pill-act">Actual</span>' : '') + '</td>' +
                    '<td>' + esc(c.inicial) + '</td>' +
                    '<td><strong style="color:#c2410c;">' + esc(c.proximo) + '</strong></td>' +
                    '<td class="is-center"><button type="button" class="cc-fp-row-photo" data-vou-reset="' + esc(s) + '">↻ Reiniciar</button></td>' +
                '</tr>';
            }).join('');
        }
    }

    if (cfgSucursal) {
        cfgSucursal.addEventListener('change', function () {
            var c = config[cfgSucursal.value] || { inicial: 1 };
            if (cfgInicial) { cfgInicial.value = c.inicial || 1; }
        });
    }

    if (cfgGuardar) {
        cfgGuardar.addEventListener('click', function () {
            var nueva = cfgNueva ? cfgNueva.value.trim().toUpperCase() : '';
            var sucursal = nueva || (cfgSucursal ? cfgSucursal.value : SUCURSAL_ACTIVA);
            var inicial = Math.max(1, parseInt(cfgInicial ? cfgInicial.value : '1', 10) || 1);

            var actual = config[sucursal];
            config[sucursal] = {
                inicial: inicial,
                proximo: actual && actual.proximo > inicial ? actual.proximo : inicial
            };
            guardarConfig();
            if (cfgNueva) { cfgNueva.value = ''; }
            renderConfiguracion();
            actualizarCorrelativoUI();
            toast('Correlativo guardado para ' + sucursal + '.', 'ok');
        });
    }

    if (cfgTbody) {
        cfgTbody.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-vou-reset]');
            if (!btn) { return; }
            var suc = btn.getAttribute('data-vou-reset');
            if (config[suc]) {
                config[suc].proximo = config[suc].inicial || 1;
                guardarConfig();
                renderConfiguracion();
                actualizarCorrelativoUI();
                toast('Correlativo reiniciado para ' + suc + '.', 'ok');
            }
        });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            e.preventDefault();
            window.location.href = VOLVER;
        }
    });

    /* ---------------- Inicio ---------------- */
    renderDia();
    if (numInput) { numInput.focus(); }
})();
