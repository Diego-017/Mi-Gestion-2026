/* ============================================================
   Mi Gestión 2026 · POS
   Interactividad general del layout y la pantalla de inicio
   (JS sin dependencias, se carga en todas las pantallas)

   Bloques principales:
     - Toasts (window.posToast, usado también por Caja Chica)
     - Reloj, menú lateral (drawer con acordeones), notificaciones
     - Atajos de teclado (F2/F3/F4/F6, Ctrl+K) y búsqueda global
     - Tareas del turno (pestañas, filtros) y notas (localStorage)
     - Mensajes: panel, pantalla completa, mensaje masivo, chat flotante
     - Activos Hoy y menú de perfil en la barra superior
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
    window.posToast = toast;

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

    /* Grupos desplegables del menú lateral */
    $$('[data-grupo] .drawer-group-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var grupo = btn.closest ? btn.closest('.drawer-group') : null;
            if (!grupo) { return; }
            var colapsado = grupo.classList.toggle('is-collapsed');
            grupo.classList.toggle('is-open', !colapsado);
            btn.setAttribute('aria-expanded', colapsado ? 'false' : 'true');
        });
    });

    /* ---------------- Notificaciones ----------------
       Campana de la topbar: al abrir su popover cierra los otros paneles
       (mensajes, activos, perfil) y al hacer clic fuera se cierra solo. */
    var btnNotif = $('#btn-notificaciones');
    var panelNotif = $('#panel-notificaciones');
    var notifWrap = btnNotif ? btnNotif.closest('.notif-wrap') : null;

    function abrirNotif(abrir) {
        if (!btnNotif || !panelNotif) { return; }
        panelNotif.hidden = !abrir;
        btnNotif.setAttribute('aria-expanded', abrir ? 'true' : 'false');
        if (abrir) {
            abrirMensajes(false);
            abrirActivos(false);
            abrirPerfil(false);
        }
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

    /* ---------------- Búsqueda global (Ctrl + K) ----------------
       Enfoca el campo de búsqueda de la topbar; Enter navega a la sección
       encontrada o muestra un aviso si no hay coincidencias. */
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
        // Si hay un modal abierto o estamos en el formulario de Caja Chica
        // (/caja-chica/ingreso o /caja-chica/egreso), sus propios atajos mandan.
        if (document.querySelector('.modal-backdrop:not([hidden])') || document.querySelector('#cc-form-mov')) { return; }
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

    /* ---------------- Notas (persistencia local) ----------------
       Las notas del turno viven en localStorage (mg2026_notas_v1): crear,
       editar, eliminar, filtrar por prioridad y buscar por texto. */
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

    /* ============================================================
       Mensajes, Activos Hoy y Perfil (barra superior)
       ============================================================ */
    var btnMensajes = $('#btn-mensajes');
    var panelMensajes = $('#panel-mensajes');
    var msgWrap = btnMensajes ? btnMensajes.closest('.msg-wrap') : null;
    var btnActivos = $('#btn-activos');
    var panelActivos = $('#panel-activos');
    var activosWrap = btnActivos ? btnActivos.closest('.active-wrap') : null;
    var btnPerfil = $('#btn-perfil');
    var panelPerfil = $('#panel-perfil');
    var perfilWrap = btnPerfil ? btnPerfil.closest('.profile-wrap') : null;

    function abrirMensajes(abrir) {
        if (!btnMensajes || !panelMensajes) { return; }
        panelMensajes.hidden = !abrir;
        btnMensajes.setAttribute('aria-expanded', abrir ? 'true' : 'false');
        if (abrir) {
            abrirNotif(false);
            abrirActivos(false);
            abrirPerfil(false);
        }
    }

    function abrirActivos(abrir) {
        if (!btnActivos || !panelActivos) { return; }
        panelActivos.hidden = !abrir;
        btnActivos.setAttribute('aria-expanded', abrir ? 'true' : 'false');
        if (abrir) {
            abrirNotif(false);
            abrirMensajes(false);
            abrirPerfil(false);
        }
    }

    function abrirPerfil(abrir) {
        if (!btnPerfil || !panelPerfil) { return; }
        panelPerfil.hidden = !abrir;
        btnPerfil.setAttribute('aria-expanded', abrir ? 'true' : 'false');
        if (abrir) {
            abrirNotif(false);
            abrirMensajes(false);
            abrirActivos(false);
        }
    }

    if (btnMensajes) {
        btnMensajes.addEventListener('click', function (e) {
            e.stopPropagation();
            abrirMensajes(panelMensajes.hidden);
        });
    }
    if (btnActivos) {
        btnActivos.addEventListener('click', function (e) {
            e.stopPropagation();
            abrirActivos(panelActivos.hidden);
        });
    }
    if (btnPerfil) {
        btnPerfil.addEventListener('click', function (e) {
            e.stopPropagation();
            abrirPerfil(panelPerfil.hidden);
        });
    }

    document.addEventListener('click', function (e) {
        if (panelMensajes && !panelMensajes.hidden && msgWrap && !msgWrap.contains(e.target)) {
            abrirMensajes(false);
        }
        if (panelActivos && !panelActivos.hidden && activosWrap && !activosWrap.contains(e.target)) {
            abrirActivos(false);
        }
        if (panelPerfil && !panelPerfil.hidden && perfilWrap && !perfilWrap.contains(e.target)) {
            abrirPerfil(false);
        }
    });

    /* ---------------- Datos de conversaciones ----------------
       Semilla desde el JSON #datos-mensajes (InicioController) y persistencia
       en localStorage:
         - mg2026_chats_v2  : conversaciones y respuestas del chat
         - mg2026_avisos_v1 : preferencia del switch "Recibir avisos"
       Al cambiar la forma de los datos hay que subir la versión de la clave. */
    var CLAVE_CHATS = 'mg2026_chats_v2';
    var CLAVE_AVISOS = 'mg2026_avisos_v1';
    var datosMensajesEl = $('#datos-mensajes');
    var semillaChats = [];
    try {
        semillaChats = JSON.parse(datosMensajesEl ? datosMensajesEl.textContent : '[]') || [];
    } catch (err) {
        semillaChats = [];
    }

    function clonarDatos(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    var conversaciones = (function () {
        try {
            var guardado = window.localStorage.getItem(CLAVE_CHATS);
            if (guardado) {
                var lista = JSON.parse(guardado);
                if (Array.isArray(lista) && lista.length) { return lista; }
            }
        } catch (err) { /* usar semilla */ }
        return clonarDatos(semillaChats);
    })();

    function guardarConversaciones() {
        try {
            window.localStorage.setItem(CLAVE_CHATS, JSON.stringify(conversaciones));
        } catch (err) { /* mantener en memoria */ }
    }

    function totalNoLeidos() {
        return conversaciones.reduce(function (acc, c) {
            return acc + (parseInt(c.no_leidos, 10) || 0);
        }, 0);
    }

    function actualizarContadoresMensajes() {
        var total = conversaciones.length;
        var personas = conversaciones.filter(function (c) { return c.tipo === 'persona'; }).length;
        var grupos = conversaciones.filter(function (c) { return c.tipo === 'grupo'; }).length;

        var elTotal = $('#msg-total');
        var elTodos = $('#msg-count-todos');
        var elPersonas = $('#msg-count-personas');
        var elGrupos = $('#msg-count-grupos');
        var badge = $('#badge-mensajes');

        if (elTotal) { elTotal.textContent = total + (total === 1 ? ' conversación' : ' conversaciones'); }
        if (elTodos) { elTodos.textContent = String(total); }
        if (elPersonas) { elPersonas.textContent = String(personas); }
        if (elGrupos) { elGrupos.textContent = String(grupos); }

        var mfsTodos = $('#mfs-count-todos');
        var mfsPersonas = $('#mfs-count-personas');
        var mfsGrupos = $('#mfs-count-grupos');
        if (mfsTodos) { mfsTodos.textContent = String(total); }
        if (mfsPersonas) { mfsPersonas.textContent = String(personas); }
        if (mfsGrupos) { mfsGrupos.textContent = String(grupos); }

        var pendientes = totalNoLeidos();
        if (badge) {
            badge.textContent = String(pendientes);
            badge.hidden = pendientes === 0;
        }
        var badgeDrawer = $('#drawer-badge-mensajes');
        if (badgeDrawer) {
            badgeDrawer.textContent = pendientes > 99 ? '99+' : String(pendientes);
            badgeDrawer.hidden = pendientes === 0;
        }
    }

    var msgLista = $('#msg-lista');
    var msgVacio = $('#msg-vacio');
    var msgFullLista = $('#mfs-list');
    var msgFullVacio = $('#mfs-vacio');
    var tabsMensajes = $$('[data-msg-filtro]');
    var filtroMensajes = 'todos';

    function avatarConversacion(c) {
        if (c.tipo === 'grupo') {
            return '<span class="msg-avatar is-grupo" aria-hidden="true"><svg class="icon icon-sm"><use href="#i-usuarios"></use></svg></span>';
        }
        var iniciales = c.iniciales || (c.nombre ? c.nombre.charAt(0) : '?');
        return '<span class="msg-avatar" aria-hidden="true">' + escapeHtml(iniciales) + '</span>';
    }

    function renderMensajes() {
        var visibles = conversaciones.filter(function (c) {
            return filtroMensajes === 'todos' || c.tipo === filtroMensajes;
        });

        /* Lista del popover */
        if (msgLista) {
            if (visibles.length === 0) {
                msgLista.innerHTML = '';
                if (msgVacio) { msgVacio.hidden = false; }
            } else {
                if (msgVacio) { msgVacio.hidden = true; }
                msgLista.innerHTML = visibles.map(function (c) {
                    var noLeidos = parseInt(c.no_leidos, 10) || 0;
                    var badge = noLeidos > 0
                        ? '<span class="msg-unread">' + noLeidos + '</span>'
                        : '';
                    return '' +
                        '<li class="msg-li">' +
                            '<button type="button" class="msg-item" data-conv-id="' + escapeHtml(c.id) + '">' +
                                avatarConversacion(c) +
                                '<span class="msg-info">' +
                                    '<span class="msg-row-top">' +
                                        '<strong class="msg-name">' + escapeHtml(c.nombre) + '</strong>' +
                                        badge +
                                        '<span class="msg-time">' + escapeHtml(c.tiempo || '') + '</span>' +
                                    '</span>' +
                                    '<span class="msg-snippet">' + escapeHtml(c.ultimo || '') + '</span>' +
                                '</span>' +
                            '</button>' +
                        '</li>';
                }).join('');
            }
        }

        /* Lista de la pantalla amplia */
        if (msgFullLista) {
            if (visibles.length === 0) {
                msgFullLista.innerHTML = '';
                if (msgFullVacio) { msgFullVacio.hidden = false; }
            } else {
                if (msgFullVacio) { msgFullVacio.hidden = true; }
                msgFullLista.innerHTML = visibles.map(function (c) {
                    var noLeidos = parseInt(c.no_leidos, 10) || 0;
                    var badge = noLeidos > 0
                        ? '<span class="mfs-unread">' + noLeidos + '</span>'
                        : '';
                    var activo = conversacionActiva && conversacionActiva.id === c.id;
                    var icono = c.tipo === 'grupo'
                        ? '<span class="mfs-icon is-grupo" aria-hidden="true"><svg class="icon"><use href="#i-usuarios"></use></svg></span>'
                        : '<span class="mfs-icon" aria-hidden="true"><i></i></span>';
                    return '' +
                        '<li class="mfs-li">' +
                            '<button type="button" class="mfs-item' + (activo ? ' is-active' : '') + '" data-conv-id="' + escapeHtml(c.id) + '">' +
                                icono +
                                '<span class="mfs-info">' +
                                    '<span class="mfs-top">' +
                                        '<strong class="mfs-name">' + escapeHtml(c.nombre) + '</strong>' +
                                        badge +
                                        '<span class="mfs-time">' + escapeHtml(c.tiempo || '') + '</span>' +
                                    '</span>' +
                                    '<span class="mfs-snippet">' + escapeHtml(c.ultimo || '') + '</span>' +
                                '</span>' +
                            '</button>' +
                        '</li>';
                }).join('');
            }
        }
    }

    tabsMensajes.forEach(function (tab) {
        tab.addEventListener('click', function () {
            filtroMensajes = tab.getAttribute('data-msg-filtro');
            tabsMensajes.forEach(function (t) {
                var activo = t === tab;
                t.classList.toggle('is-active', activo);
                t.setAttribute('aria-selected', activo ? 'true' : 'false');
            });
            renderMensajes();
        });
    });

    /* ---------------- Switch de avisos ---------------- */
    var switchAvisos = $('#switch-avisos');
    var avisosActivos = false;
    try { avisosActivos = window.localStorage.getItem(CLAVE_AVISOS) === '1'; } catch (err) { avisosActivos = false; }

    var msgBloqueo = $('#msg-bloqueo');

    function pintarSwitchAvisos() {
        if (!switchAvisos) { return; }
        switchAvisos.classList.toggle('is-on', avisosActivos);
        switchAvisos.setAttribute('aria-checked', avisosActivos ? 'true' : 'false');
    }

    function actualizarBloqueoAvisos() {
        var bloqueado = ('Notification' in window) && window.Notification.permission === 'denied';
        if (msgBloqueo) { msgBloqueo.hidden = !bloqueado; }
        if (bloqueado) {
            avisosActivos = false;
            try { window.localStorage.setItem(CLAVE_AVISOS, '0'); } catch (err) { /* nada */ }
            pintarSwitchAvisos();
        }
    }

    if (switchAvisos) {
        switchAvisos.addEventListener('click', function () {
            if ('Notification' in window && window.Notification.permission === 'denied') {
                actualizarBloqueoAvisos();
                toast('Los avisos están bloqueados en este navegador.', 'warn');
                return;
            }

            avisosActivos = !avisosActivos;
            try { window.localStorage.setItem(CLAVE_AVISOS, avisosActivos ? '1' : '0'); } catch (err) { /* nada */ }
            pintarSwitchAvisos();

            if (avisosActivos) {
                if ('Notification' in window && window.Notification.permission === 'default') {
                    try {
                        var solicitud = window.Notification.requestPermission(function () {
                            actualizarBloqueoAvisos();
                        });
                        if (solicitud && typeof solicitud.then === 'function') {
                            solicitud.then(actualizarBloqueoAvisos);
                        }
                    } catch (err) { /* sin permiso */ }
                }
                toast('Avisos activados en este aparato.', 'ok');
            } else {
                toast('Avisos desactivados en este aparato.', 'ok');
            }
        });
    }
    pintarSwitchAvisos();
    actualizarBloqueoAvisos();

    /* ---------------- Pantalla amplia de mensajes (full screen) ----------------
       Overlay #msg-fullscreen (lista + chat). En móvil alterna entre lista y
       conversación con la clase is-chat-open y el botón "volver". Se abre
       desde el botón ampliar del panel de Mensajes o desde el drawer. */
    var msgFullscreen = $('#msg-fullscreen');
    var mfsCerrar = $('#mfs-cerrar');
    var mfsMasivo = $('#mfs-masivo');
    var mfsChatVacio = $('#mfs-chat-empty');
    var mfsChat = $('#mfs-chat');
    var mfsAvatar = $('#mfs-avatar');
    var mfsNombre = $('#mfs-nombre');
    var mfsDetalle = $('#mfs-detalle');
    var mfsMensajes = $('#mfs-mensajes');
    var mfsForm = $('#mfs-form');
    var mfsInput = $('#mfs-input');
    var mfsChatVolver = $('#mfs-chat-volver');
    var pantallaMensajesAbierta = false;

    var btnExpandirMensajes = $('#btn-expandir-mensajes');
    if (btnExpandirMensajes) {
        btnExpandirMensajes.addEventListener('click', function (e) {
            e.stopPropagation();
            abrirPantallaMensajes();
        });
    }

    var drawerMensajes = $('#drawer-mensajes');
    if (drawerMensajes) {
        drawerMensajes.addEventListener('click', function () {
            abrirMenu(false);
            abrirPantallaMensajes();
        });
    }
    if (mfsCerrar) { mfsCerrar.addEventListener('click', cerrarPantallaMensajes); }
    if (mfsChatVolver) { mfsChatVolver.addEventListener('click', cerrarChat); }
    if (mfsMasivo) {
        mfsMasivo.addEventListener('click', function () {
            if (typeof abrirModalMasivo === 'function') { abrirModalMasivo(); }
        });
    }

    /* ---------------- Ventana de conversación ----------------
       Chat flotante reutilizado por el panel de Mensajes, la pantalla completa
       y "Activos Hoy": pinta mensajes, envía respuestas y guarda en CLAVE_CHATS. */
    var chatVentana = $('#chat-ventana');
    var chatAvatar = $('#chat-avatar');
    var chatNombre = $('#chat-nombre');
    var chatDetalle = $('#chat-detalle');
    var chatMensajes = $('#chat-mensajes');
    var chatForm = $('#chat-form');
    var chatInput = $('#chat-input');
    var chatCerrar = $('#chat-cerrar');
    var conversacionActiva = null;

    function buscarConversacion(id) {
        for (var i = 0; i < conversaciones.length; i++) {
            if (conversaciones[i].id === id) { return conversaciones[i]; }
        }
        return null;
    }

    function abrirPantallaMensajes() {
        if (!msgFullscreen) { return; }
        cerrarChat();
        pantallaMensajesAbierta = true;
        msgFullscreen.classList.remove('is-chat-open');
        msgFullscreen.hidden = false;
        document.body.classList.add('mfs-open');
        abrirMensajes(false);
        abrirNotif(false);
        abrirActivos(false);
        abrirPerfil(false);
        pintarChatPantalla();
        actualizarContadoresMensajes();
        renderMensajes();
    }

    function cerrarPantallaMensajes() {
        if (!msgFullscreen) { return; }
        pantallaMensajesAbierta = false;
        msgFullscreen.hidden = true;
        msgFullscreen.classList.remove('is-chat-open');
        document.body.classList.remove('mfs-open');
        conversacionActiva = null;
        renderMensajes();
    }

    function avatarHTMLConversacion(conv) {
        return conv.tipo === 'grupo'
            ? '<svg class="icon icon-sm" aria-hidden="true"><use href="#i-usuarios"></use></svg>'
            : escapeHtml(conv.iniciales || (conv.nombre ? conv.nombre.charAt(0) : '?'));
    }

    function renderChat() {
        if (!conversacionActiva) { return; }

        var html = (conversacionActiva.mensajes || []).map(function (m) {
            var propio = !!m.propio;
            var autor = (!propio && conversacionActiva.tipo === 'grupo' && m.autor)
                ? '<span class="chat-autor">' + escapeHtml(m.autor) + '</span>'
                : '';
            return '' +
                '<div class="chat-msg' + (propio ? ' is-own' : '') + '">' +
                    autor +
                    '<div class="chat-burbuja">' + escapeHtml(m.texto) + '</div>' +
                    '<span class="chat-hora">' + escapeHtml(m.hora || '') + '</span>' +
                '</div>';
        }).join('');

        if (chatMensajes) {
            chatMensajes.innerHTML = html;
            chatMensajes.scrollTop = chatMensajes.scrollHeight;
        }
        if (mfsMensajes) {
            mfsMensajes.innerHTML = html;
            mfsMensajes.scrollTop = mfsMensajes.scrollHeight;
        }
    }

    function pintarChatPantalla() {
        if (!mfsChat || !mfsChatVacio) { return; }

        if (!conversacionActiva) {
            mfsChat.hidden = true;
            mfsChatVacio.hidden = false;
            if (msgFullscreen) { msgFullscreen.classList.remove('is-chat-open'); }
            return;
        }

        var conv = conversacionActiva;
        mfsChatVacio.hidden = true;
        mfsChat.hidden = false;
        if (msgFullscreen && pantallaMensajesAbierta) { msgFullscreen.classList.add('is-chat-open'); }

        mfsAvatar.className = 'chat-avatar' + (conv.tipo === 'grupo' ? ' is-grupo' : '');
        mfsAvatar.innerHTML = avatarHTMLConversacion(conv);
        mfsNombre.textContent = conv.nombre;
        mfsDetalle.textContent = conv.rol || (conv.tipo === 'grupo' ? 'Grupo' : 'Contacto');
        renderChat();
    }

    function abrirConversacion(id) {
        var conv = buscarConversacion(id);
        if (!conv) { return; }

        conversacionActiva = conv;
        if ((parseInt(conv.no_leidos, 10) || 0) > 0) {
            conv.no_leidos = 0;
            guardarConversaciones();
        }

        abrirMensajes(false);
        abrirActivos(false);
        abrirPerfil(false);

        if (pantallaMensajesAbierta) {
            pintarChatPantalla();
            actualizarContadoresMensajes();
            renderMensajes();
            if (mfsInput) { mfsInput.focus(); }
            return;
        }

        if (!chatVentana) { return; }

        chatAvatar.className = 'chat-avatar' + (conv.tipo === 'grupo' ? ' is-grupo' : '');
        chatAvatar.innerHTML = avatarHTMLConversacion(conv);
        chatNombre.textContent = conv.nombre;
        chatDetalle.textContent = conv.rol || (conv.tipo === 'grupo' ? 'Grupo' : 'Contacto');

        chatVentana.hidden = false;
        renderChat();
        actualizarContadoresMensajes();
        renderMensajes();
        if (chatInput) { chatInput.focus(); }
    }

    function cerrarChat() {
        if (chatVentana) { chatVentana.hidden = true; }
        conversacionActiva = null;
        if (pantallaMensajesAbierta) {
            pintarChatPantalla();
            renderMensajes();
        }
    }

    function enviarMensajeActivo(texto) {
        if (!conversacionActiva) { return; }

        var ahora = new Date();
        var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
        var hora = pad(ahora.getHours()) + ':' + pad(ahora.getMinutes());

        if (!Array.isArray(conversacionActiva.mensajes)) { conversacionActiva.mensajes = []; }
        conversacionActiva.mensajes.push({
            propio: true,
            autor: 'Tú',
            texto: texto,
            hora: hora
        });

        var recorte = texto.length > 42 ? texto.slice(0, 42) + '...' : texto;
        conversacionActiva.ultimo = 'Tú: ' + recorte;
        conversacionActiva.tiempo = 'Ahora';

        // La conversación con actividad reciente sube al inicio de la lista.
        var idActivo = conversacionActiva.id;
        conversaciones = [conversacionActiva].concat(conversaciones.filter(function (c) {
            return c.id !== idActivo;
        }));

        guardarConversaciones();
        renderChat();
        actualizarContadoresMensajes();
        renderMensajes();
    }

    if (msgLista) {
        msgLista.addEventListener('click', function (e) {
            var item = e.target.closest ? e.target.closest('[data-conv-id]') : null;
            if (!item) { return; }
            abrirConversacion(item.getAttribute('data-conv-id'));
        });
    }

    if (msgFullLista) {
        msgFullLista.addEventListener('click', function (e) {
            var item = e.target.closest ? e.target.closest('[data-conv-id]') : null;
            if (!item) { return; }
            abrirConversacion(item.getAttribute('data-conv-id'));
        });
    }

    $$('[data-chat-conv]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            abrirConversacion(btn.getAttribute('data-chat-conv'));
        });
    });

    if (chatCerrar) { chatCerrar.addEventListener('click', cerrarChat); }

    if (chatForm && chatInput) {
        chatForm.addEventListener('submit', function (e) {
            e.preventDefault();
            if (!conversacionActiva) { return; }
            var texto = chatInput.value.trim();
            if (!texto) {
                chatInput.focus();
                return;
            }
            enviarMensajeActivo(texto);
            chatInput.value = '';
            chatInput.focus();
        });
    }

    if (mfsForm && mfsInput) {
        mfsForm.addEventListener('submit', function (e) {
            e.preventDefault();
            if (!conversacionActiva) { return; }
            var texto = mfsInput.value.trim();
            if (!texto) {
                mfsInput.focus();
                return;
            }
            enviarMensajeActivo(texto);
            mfsInput.value = '';
            mfsInput.focus();
        });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            if (modalMasivo && !modalMasivo.hidden) { cerrarModalMasivo(); return; }
            if (pantallaMensajesAbierta) { cerrarPantallaMensajes(); return; }
            abrirMensajes(false);
            abrirActivos(false);
            abrirPerfil(false);
            cerrarChat();
        }
    });

    actualizarContadoresMensajes();
    renderMensajes();

    /* ============================================================
       Mensaje Masivo
       ============================================================ */
    var btnMasivo = $('#btn-masivo');
    var modalMasivo = $('#modal-masivo');
    var formMasivo = $('#form-masivo');
    var masivoSucursal = $('#masivo-sucursal');
    var masivoRol = $('#masivo-rol');
    var masivoUsuariosEl = $('#masivo-usuarios');
    var masivoVacio = $('#masivo-vacio');
    var masivoMensaje = $('#masivo-mensaje');
    var masivoError = $('#masivo-error');
    var masivoCountTexto = $('#masivo-count-texto');
    var masivoEnviar = $('#masivo-enviar');
    var masivoCerrar = $('#masivo-cerrar');
    var masivoCancelar = $('#masivo-cancelar');

    var datosMasivoEl = $('#datos-masivo');
    var usuariosMasivo = [];
    try {
        usuariosMasivo = JSON.parse(datosMasivoEl ? datosMasivoEl.textContent : '[]') || [];
    } catch (err) {
        usuariosMasivo = [];
    }

    var excluidosMasivo = {};
    var filtroSucursalMasivo = '';
    var filtroRolMasivo = '';

    function usuariosVisiblesMasivo() {
        return usuariosMasivo.filter(function (u) {
            if (filtroSucursalMasivo && u.sucursal !== filtroSucursalMasivo) { return false; }
            if (filtroRolMasivo && u.rol !== filtroRolMasivo) { return false; }
            return true;
        });
    }

    function seleccionadosMasivo() {
        return usuariosVisiblesMasivo().filter(function (u) {
            return !excluidosMasivo[u.id];
        });
    }

    function renderMasivo() {
        if (!masivoUsuariosEl) { return; }

        var visibles = usuariosVisiblesMasivo();

        masivoUsuariosEl.innerHTML = visibles.map(function (u) {
            var excluido = !!excluidosMasivo[u.id];
            return '' +
                '<button type="button" class="masivo-chip' + (excluido ? ' is-excluded' : '') + '"' +
                    ' data-user-id="' + escapeHtml(u.id) + '"' +
                    ' aria-pressed="' + (excluido ? 'false' : 'true') + '"' +
                    ' title="' + (excluido ? 'Incluir en el envío' : 'Excluir del envío') + '">' +
                    '<span class="chip-check" aria-hidden="true"><svg class="icon icon-xs"><use href="#i-check"></use></svg></span>' +
                    '<span class="chip-name">' + escapeHtml(u.nombre) + '</span>' +
                    '<span class="chip-role">(' + escapeHtml(u.rol) + ')</span>' +
                '</button>';
        }).join('');

        if (masivoVacio) { masivoVacio.hidden = visibles.length > 0; }
        if (masivoUsuariosEl) { masivoUsuariosEl.hidden = visibles.length === 0; }

        var seleccionados = visibles.filter(function (u) { return !excluidosMasivo[u.id]; }).length;
        if (masivoCountTexto) {
            masivoCountTexto.textContent = seleccionados + ' de ' + visibles.length + ' destinatario' + (visibles.length === 1 ? '' : 's');
        }
        if (masivoEnviar) { masivoEnviar.disabled = seleccionados === 0; }
    }

    function abrirModalMasivo() {
        if (!modalMasivo) { return; }

        excluidosMasivo = {};
        filtroSucursalMasivo = '';
        filtroRolMasivo = '';
        if (masivoSucursal) { masivoSucursal.value = ''; }
        if (masivoRol) { masivoRol.value = ''; }
        if (masivoMensaje) { masivoMensaje.value = ''; }
        if (masivoError) { masivoError.hidden = true; }
        if (masivoUsuariosEl) { masivoUsuariosEl.scrollTop = 0; }

        renderMasivo();
        modalMasivo.hidden = false;
        abrirMensajes(false);
        abrirNotif(false);
        abrirActivos(false);
        abrirPerfil(false);

        if (masivoMensaje) { masivoMensaje.focus(); }
    }

    function cerrarModalMasivo() {
        if (modalMasivo && !modalMasivo.hidden) {
            modalMasivo.hidden = true;
        }
    }

    if (btnMasivo) {
        btnMasivo.addEventListener('click', function (e) {
            e.stopPropagation();
            abrirModalMasivo();
        });
    }
    if (masivoCerrar) { masivoCerrar.addEventListener('click', cerrarModalMasivo); }
    if (masivoCancelar) { masivoCancelar.addEventListener('click', cerrarModalMasivo); }
    if (modalMasivo) {
        modalMasivo.addEventListener('click', function (e) {
            if (e.target === modalMasivo) { cerrarModalMasivo(); }
        });
    }

    if (masivoSucursal) {
        masivoSucursal.addEventListener('change', function () {
            filtroSucursalMasivo = masivoSucursal.value;
            renderMasivo();
        });
    }
    if (masivoRol) {
        masivoRol.addEventListener('change', function () {
            filtroRolMasivo = masivoRol.value;
            renderMasivo();
        });
    }
    if (masivoUsuariosEl) {
        masivoUsuariosEl.addEventListener('click', function (e) {
            var chip = e.target.closest ? e.target.closest('[data-user-id]') : null;
            if (!chip) { return; }
            var id = chip.getAttribute('data-user-id');
            if (excluidosMasivo[id]) {
                delete excluidosMasivo[id];
            } else {
                excluidosMasivo[id] = true;
            }
            renderMasivo();
        });
    }
    if (masivoMensaje) {
        masivoMensaje.addEventListener('input', function () {
            if (masivoError && !masivoError.hidden && masivoMensaje.value.trim()) {
                masivoError.hidden = true;
            }
        });
    }

    if (formMasivo) {
        formMasivo.addEventListener('submit', function (e) {
            e.preventDefault();

            var destinatarios = seleccionadosMasivo();
            if (destinatarios.length === 0) {
                toast('Selecciona al menos un destinatario.', 'warn');
                return;
            }

            var texto = masivoMensaje ? masivoMensaje.value.trim() : '';
            if (!texto) {
                if (masivoError) { masivoError.hidden = false; }
                if (masivoMensaje) { masivoMensaje.focus(); }
                return;
            }
            if (masivoError) { masivoError.hidden = true; }

            var ahora = new Date();
            var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
            var hora = pad(ahora.getHours()) + ':' + pad(ahora.getMinutes());
            var recorte = texto.length > 42 ? texto.slice(0, 42) + '...' : texto;

            // Se agrega el mensaje a las conversaciones existentes de los destinatarios.
            var tocadas = [];
            destinatarios.forEach(function (u) {
                if (!u.conversacion_id) { return; }
                var conv = buscarConversacion(u.conversacion_id);
                if (!conv) { return; }
                if (!Array.isArray(conv.mensajes)) { conv.mensajes = []; }
                conv.mensajes.push({ propio: true, autor: 'Tú', texto: texto, hora: hora });
                conv.ultimo = 'Tú: ' + recorte;
                conv.tiempo = 'Ahora';
                tocadas.push(conv);
            });

            if (tocadas.length) {
                conversaciones = tocadas.concat(conversaciones.filter(function (c) {
                    return tocadas.indexOf(c) === -1;
                }));
                guardarConversaciones();
                actualizarContadoresMensajes();
                renderMensajes();
                if (conversacionActiva) { renderChat(); }
            }

            cerrarModalMasivo();
            toast('Mensaje masivo enviado a ' + destinatarios.length + ' destinatario' + (destinatarios.length === 1 ? '' : 's') + '.', 'ok');
        });
    }
})();
