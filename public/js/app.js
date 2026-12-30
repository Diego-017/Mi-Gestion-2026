/* ============================================================
   Mi Gestión 2026 · POS
   Interactividad de la pantalla de inicio (JS sin dependencias)
   ============================================================ */
(function () {
    'use strict';

    var $  = function (sel, ctx) { return (ctx || document).querySelector(sel); };
    var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

    /* ---------------- Toasts ---------------- */
    var toastContainer = $('#toast-container');

    function toast(mensaje, tipo) {
        if (!toastContainer) { return; }
        var el = document.createElement('div');
        el.className = 'toast' + (tipo ? ' toast--' + tipo : '');
        el.setAttribute('role', 'status');
        el.textContent = mensaje;
        toastContainer.appendChild(el);

        window.setTimeout(function () {
            el.classList.add('is-hiding');
            window.setTimeout(function () { el.remove(); }, 220);
        }, 2600);
    }

    /* ---------------- Reloj ---------------- */
    var reloj = $('#reloj-digital');
    if (reloj) {
        var pintarReloj = function () {
            var d = new Date();
            var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
            reloj.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
        };
        pintarReloj();
        window.setInterval(pintarReloj, 1000);
    }

    /* ---------------- Menú lateral ---------------- */
    var drawer = $('#drawer');
    var backdrop = $('#drawer-backdrop');
    var btnMenu = $('#btn-menu');
    var btnCerrar = $('#btn-cerrar-menu');

    function abrirMenu(abrir) {
        if (!drawer || !backdrop) { return; }
        drawer.classList.toggle('is-open', abrir);
        drawer.setAttribute('aria-hidden', abrir ? 'false' : 'true');
        backdrop.hidden = !abrir;
        if (btnMenu) { btnMenu.setAttribute('aria-expanded', abrir ? 'true' : 'false'); }
        document.body.style.overflow = abrir ? 'hidden' : '';
        if (abrir && btnCerrar) { btnCerrar.focus(); }
    }

    if (btnMenu) { btnMenu.addEventListener('click', function () { abrirMenu(true); }); }
    if (btnCerrar) { btnCerrar.addEventListener('click', function () { abrirMenu(false); }); }
    if (backdrop) { backdrop.addEventListener('click', function () { abrirMenu(false); }); }

    /* ---------------- Notificaciones ---------------- */
    var btnNotif = $('#btn-notificaciones');
    var panelNotif = $('#panel-notificaciones');
    var notifWrap = btnNotif ? btnNotif.closest('.notif-wrap') : null;

    function abrirNotif(abrir) {
        if (!btnNotif || !panelNotif) { return; }
        panelNotif.hidden = !abrir;
        btnNotif.setAttribute('aria-expanded', abrir ? 'true' : 'false');
    }

    if (btnNotif && panelNotif) {
        btnNotif.addEventListener('click', function (e) {
            e.stopPropagation();
            abrirNotif(panelNotif.hidden);
        });
        document.addEventListener('click', function (e) {
            if (!panelNotif.hidden && notifWrap && !notifWrap.contains(e.target)) {
                abrirNotif(false);
            }
        });
    }

    /* ---------------- Escapes: cerrar menú / notificaciones / modal ---------------- */
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            abrirMenu(false);
            abrirNotif(false);
            cerrarModalNota();
        }
    });

    /* ---------------- Botones "Próximamente" ---------------- */
    document.addEventListener('click', function (e) {
        var boton = e.target.closest ? e.target.closest('[data-proximamente]') : null;
        if (!boton) { return; }
        toast(boton.getAttribute('data-proximamente') + ': próximamente en esta versión.', 'warn');
    });

    /* ---------------- Búsqueda global (Ctrl + K) ---------------- */
    var formBusqueda = $('#form-busqueda');
    var inputBusqueda = $('#busqueda-global');

    if (formBusqueda && inputBusqueda) {
        formBusqueda.addEventListener('submit', function (e) {
            e.preventDefault();
            var q = inputBusqueda.value.trim();
            if (!q) {
                inputBusqueda.focus();
                return;
            }
            toast('Buscando ayuda para: "' + q + '" (próximamente).', 'warn');
        });
    }

    document.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (inputBusqueda) { inputBusqueda.focus(); inputBusqueda.select(); }
        }
    });

    /* ---------------- Atajos de teclado del POS ---------------- */
    var atajos = {
        F2: 'Atender cliente',
        F3: 'Otros cobros',
        F4: 'Ver corte de caja',
        F6: 'Retirar remesa'
    };

    document.addEventListener('keydown', function (e) {
        if (!atajos[e.key]) { return; }
        e.preventDefault();
        toast(atajos[e.key] + ' (' + e.key + '): próximamente en esta versión.', 'warn');
    });

    /* ---------------- Pestañas de tareas ---------------- */
    var tabsTareas = $$('[data-tab-tareas]');
    var panelCronologia = $('#panel-cronologia');
    var panelRecargas = $('#panel-recargas');

    tabsTareas.forEach(function (tab) {
        tab.addEventListener('click', function () {
            var cual = tab.getAttribute('data-tab-tareas');
            tabsTareas.forEach(function (t) {
                var activo = t === tab;
                t.classList.toggle('is-active', activo);
                t.setAttribute('aria-selected', activo ? 'true' : 'false');
            });
            if (panelCronologia) { panelCronologia.hidden = cual !== 'cronologia'; }
            if (panelRecargas) { panelRecargas.hidden = cual !== 'recargas'; }
        });
    });

    /* ---------------- Filtros de tareas ---------------- */
    var filtrosTareas = $$('[data-filtro-tareas]');
    var tareas = $$('#lista-tareas .task-item');
    var vacioTareas = $('#tareas-vacio');

    function aplicarFiltroTareas(filtro) {
        var visibles = 0;
        tareas.forEach(function (t) {
            var estado = t.getAttribute('data-estado');
            var mostrar = filtro === 'todas' || estado === filtro;
            t.hidden = !mostrar;
            if (mostrar) { visibles++; }
        });
        if (vacioTareas) { vacioTareas.hidden = visibles > 0; }
    }

    filtrosTareas.forEach(function (btn) {
        btn.addEventListener('click', function () {
            var filtro = btn.getAttribute('data-filtro-tareas');
            filtrosTareas.forEach(function (b) {
                var activo = b === btn;
                b.classList.toggle('is-active', activo);
                b.setAttribute('aria-pressed', activo ? 'true' : 'false');
            });
            aplicarFiltroTareas(filtro);
        });
    });

    /* ---------------- Notas (persistencia local) ---------------- */
    var CLAVE_NOTAS = 'mg2026_notas_v1';
    var modalNota = $('#modal-nota');
    var formNota = $('#form-nota');
    var notaTitulo = $('#nota-titulo');
    var notaDetalle = $('#nota-detalle');
    var notaPrioridad = $('#nota-prioridad');
    var notaSucursal = $('#nota-sucursal');
    var notaError = $('#nota-error');
    var notasLista = $('#notas-lista');
    var notasVacio = $('#notas-vacio');
    var notasSinResultados = $('#notas-sin-resultados');
    var notasCount = $('#notas-count');
    var notasTotal = $$('[data-notas-total]');
    var notasBuscar = $('#notas-buscar');
    var filtrosNotas = $$('[data-filtro-notas]');
    var urgenteCount = $('#urgente-count');
    var btnUrgente = $('#btn-urgente');
    var verTodasNotas = $('#ver-todas-notas');

    var notas = leerNotas();
    var filtroNotasActual = 'todas';
    var busquedaNotas = '';
    var soloUrgentes = false;

    function leerNotas() {
        try {
            var crudo = window.localStorage.getItem(CLAVE_NOTAS);
            var lista = crudo ? JSON.parse(crudo) : [];
            return Array.isArray(lista) ? lista : [];
        } catch (err) {
            return [];
        }
    }

    function guardarNotas() {
        try {
            window.localStorage.setItem(CLAVE_NOTAS, JSON.stringify(notas));
        } catch (err) {
            /* Sin almacenamiento disponible: se mantiene en memoria. */
        }
    }

    function escapeHtml(texto) {
        return String(texto == null ? '' : texto)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function abrirModalNota() {
        if (!modalNota) { return; }
        modalNota.hidden = false;
        if (notaError) { notaError.hidden = true; }
        if (notaTitulo) {
            notaTitulo.value = '';
            notaTitulo.focus();
        }
        if (notaDetalle) { notaDetalle.value = ''; }
        if (notaPrioridad) { notaPrioridad.value = 'normal'; }
    }

    function cerrarModalNota() {
        if (modalNota && !modalNota.hidden) {
            modalNota.hidden = true;
        }
    }

    $$('[data-abrir-nota]').forEach(function (b) {
        b.addEventListener('click', abrirModalNota);
    });

    var cerrarNotaBtn = $('#cerrar-modal-nota');
    var cancelarNotaBtn = $('#cancelar-modal-nota');
    if (cerrarNotaBtn) { cerrarNotaBtn.addEventListener('click', cerrarModalNota); }
    if (cancelarNotaBtn) { cancelarNotaBtn.addEventListener('click', cerrarModalNota); }
    if (modalNota) {
        modalNota.addEventListener('click', function (e) {
            if (e.target === modalNota) { cerrarModalNota(); }
        });
    }

    function etiquetaPrioridad(p) {
        if (p === 'urgente') { return 'Urgente'; }
        if (p === 'importante') { return 'Importante'; }
        return 'Normal';
    }

    function notaVisible(nota) {
        if (soloUrgentes) {
            return nota.prioridad === 'urgente';
        }
        if (filtroNotasActual !== 'todas' && nota.prioridad !== filtroNotasActual) {
            return false;
        }
        if (busquedaNotas) {
            var texto = (nota.titulo + ' ' + (nota.detalle || '') + ' ' + (nota.sucursal || '')).toLowerCase();
            return texto.indexOf(busquedaNotas) !== -1;
        }
        return true;
    }

    function renderNotas() {
        if (!notasLista) { return; }

        var urgentes = notas.filter(function (n) { return n.prioridad === 'urgente'; }).length;
        if (urgenteCount) { urgenteCount.textContent = String(urgentes); }
        if (btnUrgente) { btnUrgente.classList.toggle('is-empty', urgentes === 0); }
        if (notasCount) { notasCount.textContent = String(notas.length); }
        notasTotal.forEach(function (el) { el.textContent = String(notas.length); });

        var visibles = notas.filter(notaVisible);

        if (notas.length === 0) {
            if (notasVacio) { notasVacio.hidden = false; }
            notasLista.hidden = true;
            notasLista.innerHTML = '';
            if (notasSinResultados) { notasSinResultados.hidden = true; }
            return;
        }

        if (notasVacio) { notasVacio.hidden = true; }
        notasLista.hidden = visibles.length === 0;
        if (notasSinResultados) { notasSinResultados.hidden = visibles.length > 0; }

        notasLista.innerHTML = visibles.map(function (n) {
            var p = (n.prioridad === 'urgente' || n.prioridad === 'importante') ? n.prioridad : 'normal';
            var detalle = n.detalle ? '<p class="note-detail">' + escapeHtml(n.detalle) + '</p>' : '';
            return '' +
                '<li class="note-item note-item--' + p + '" data-id="' + escapeHtml(n.id) + '">' +
                    '<div class="note-content">' +
                        '<div class="note-title-row">' +
                            '<span class="note-title">' + escapeHtml(n.titulo) + '</span>' +
                            '<span class="note-prio note-prio--' + p + '">' + etiquetaPrioridad(p) + '</span>' +
                        '</div>' +
                        detalle +
                        '<p class="note-meta">' + escapeHtml(n.sucursal || 'Sucursal Central') + ' · ' + escapeHtml(n.fecha || '') + '</p>' +
                    '</div>' +
                    '<button type="button" class="note-delete" data-borrar-nota="' + escapeHtml(n.id) + '" title="Eliminar nota" aria-label="Eliminar nota">' +
                        '<svg class="icon icon-sm" aria-hidden="true"><use href="#i-basura"></use></svg>' +
                    '</button>' +
                '</li>';
        }).join('');
    }

    function sincronizarBotonesNotas() {
        filtrosNotas.forEach(function (b) {
            var activo = !soloUrgentes && b.getAttribute('data-filtro-notas') === filtroNotasActual;
            b.classList.toggle('is-active', activo);
            b.setAttribute('aria-selected', activo ? 'true' : 'false');
        });
        if (btnUrgente) {
            btnUrgente.setAttribute('aria-pressed', soloUrgentes ? 'true' : 'false');
        }
    }

    if (formNota) {
        formNota.addEventListener('submit', function (e) {
            e.preventDefault();
            var titulo = notaTitulo ? notaTitulo.value.trim() : '';
            if (!titulo) {
                if (notaError) { notaError.hidden = false; }
                if (notaTitulo) { notaTitulo.focus(); }
                return;
            }
            if (notaError) { notaError.hidden = true; }

            var ahora = new Date();
            var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
            var nota = {
                id: String(Date.now()) + Math.random().toString(36).slice(2, 6),
                titulo: titulo,
                detalle: notaDetalle ? notaDetalle.value.trim() : '',
                prioridad: notaPrioridad ? notaPrioridad.value : 'normal',
                sucursal: notaSucursal ? notaSucursal.value : 'Sucursal Central',
                fecha: pad(ahora.getDate()) + '/' + pad(ahora.getMonth() + 1) + '/' + ahora.getFullYear() + ' ' + pad(ahora.getHours()) + ':' + pad(ahora.getMinutes())
            };

            notas.unshift(nota);
            guardarNotas();
            cerrarModalNota();
            sincronizarBotonesNotas();
            renderNotas();
            toast('Nota guardada.', 'ok');
        });
    }

    if (notasLista) {
        notasLista.addEventListener('click', function (e) {
            var btn = e.target.closest ? e.target.closest('[data-borrar-nota]') : null;
            if (!btn) { return; }
            var id = btn.getAttribute('data-borrar-nota');
            notas = notas.filter(function (n) { return n.id !== id; });
            guardarNotas();
            renderNotas();
            toast('Nota eliminada.', 'ok');
        });
    }

    filtrosNotas.forEach(function (btn) {
        btn.addEventListener('click', function () {
            soloUrgentes = false;
            filtroNotasActual = btn.getAttribute('data-filtro-notas');
            sincronizarBotonesNotas();
            renderNotas();
        });
    });

    if (notasBuscar) {
        notasBuscar.addEventListener('input', function () {
            busquedaNotas = notasBuscar.value.trim().toLowerCase();
            renderNotas();
        });
    }

    if (btnUrgente) {
        btnUrgente.addEventListener('click', function () {
            if (notas.filter(function (n) { return n.prioridad === 'urgente'; }).length === 0) {
                toast('No hay notas urgentes.', 'ok');
                return;
            }
            soloUrgentes = true;
            filtroNotasActual = 'todas';
            busquedaNotas = '';
            if (notasBuscar) { notasBuscar.value = ''; }
            sincronizarBotonesNotas();
            renderNotas();

            var panelNotas = $('.notes-card');
            if (panelNotas) { panelNotas.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        });
    }

    if (verTodasNotas) {
        verTodasNotas.addEventListener('click', function () {
            soloUrgentes = false;
            filtroNotasActual = 'todas';
            busquedaNotas = '';
            if (notasBuscar) { notasBuscar.value = ''; }
            sincronizarBotonesNotas();
            renderNotas();
        });
    }

    sincronizarBotonesNotas();
    renderNotas();
})();
