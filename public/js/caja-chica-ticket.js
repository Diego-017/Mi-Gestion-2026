/* ============================================================
   Mi Gestión 2026 · POS
   Caja Chica: ticket imprimible y utilidades compartidas

   Se carga en Caja Chica y en el detalle de una transacción. Expone:
     window.CajaChicaTicket = {
         abrir(movimiento), cerrar(), normalizar(movimiento),
         utils: { esc, money, fechaCorta, fechaHora, ahoraTexto }
     }

   Flujo del ticket:
     1. abrir(mov) normaliza el movimiento y pinta el HTML en #cc-ticket-preview.
     2. Se copia el mismo HTML a #cc-print-root (fuera del modal).
     3. Al imprimir se agrega body.cc-printing-ticket; el CSS @media print
        oculta todo excepto #cc-print-root y usa formato de ticket de 80 mm.
     4. afterprint (o Escape/backdrop/botón cerrar) limpia la clase.
   ============================================================ */
(function () {
    'use strict';

    /* Escapa texto antes de inyectarlo como HTML (evita romper el ticket). */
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
        return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(iso);
    }

    function dosDigitos(n) { return n < 10 ? '0' + n : '' + n; }

    function fechaHora(txt) {
        if (!txt) { return ''; }
        var partes = String(txt).replace('T', ' ').split(' ');
        var fecha = fechaCorta(partes[0]);
        var hora = partes[1] ? partes[1].slice(0, 5) : '';
        return (fecha + ' ' + hora).trim();
    }

    function ahoraTexto() {
        var d = new Date();
        return d.getFullYear() + '-' + dosDigitos(d.getMonth() + 1) + '-' + dosDigitos(d.getDate()) + ' ' + dosDigitos(d.getHours()) + ':' + dosDigitos(d.getMinutes());
    }

    /**
     * Completa los campos que pueden faltar en movimientos guardados en localStorage
     * (o creados antes de que existiera el detalle).
     */
    function normalizar(m) {
        m = m || {};
        var tipo = m.tipo === 'salida' ? 'salida' : 'entrada';
        var estado = m.estado === 'aprobado' ? 'aprobado' : 'pendiente';
        var fecha = m.fecha || '';
        var hora = m.hora || '';
        var base = (fecha + ' ' + hora).trim();

        return {
            id: m.id != null ? m.id : '',
            codigo: (m.codigo != null && m.codigo !== '') ? String(m.codigo) : String(m.id != null ? m.id : ''),
            fecha: fecha,
            hora: hora,
            tipo: tipo,
            estado: estado,
            categoria: m.categoria || 'Sin categoría',
            descripcion: m.descripcion || 'Sin descripción',
            observaciones: String(m.observaciones || '').trim() || (estado === 'aprobado'
                ? 'Movimiento verificado y aprobado desde Caja Chica.'
                : 'Movimiento pendiente de revisión por administración.'),
            comprobante: m.comprobante || '',
            adjunto: m.adjunto || null,
            credito_fiscal: m.credito_fiscal || 'No aplica',
            forma_pago: m.forma_pago || 'Efectivo',
            monto: Number(m.monto) || 0,
            usuario: m.usuario || 'Administrador',
            pago_a: m.pago_a || 'N/A',
            sucursal: m.sucursal || 'Casa Matriz · Sucursal Central',
            empleado: m.empleado || '',
            proveedor: m.proveedor || '',
            aprobado_por: estado === 'aprobado' ? (m.aprobado_por || m.usuario || 'Administrador') : '',
            creado_el: m.creado_el || base,
            aprobado_el: estado === 'aprobado' ? (m.aprobado_el || base) : ''
        };
    }

    /**
     * Arma el HTML del ticket (misma estructura para la vista previa en pantalla
     * y para la impresión). El monto siempre se muestra con signo + / -.
     */
    function ticketHtml(n) {
        var esEntrada = n.tipo === 'entrada';
        var signo = esEntrada ? '+' : '-';
        var estadoTxt = n.estado === 'aprobado' ? 'APROBADO' : 'PENDIENTE';

        return '' +
            '<div class="cc-ticket">' +
                '<div class="cc-ticket-head">' +
                    '<strong>MI GESTIÓN 2026</strong>' +
                    '<span>' + esc(n.sucursal) + '</span>' +
                    '<small>TICKET DE MOVIMIENTO</small>' +
                '</div>' +
                '<div class="cc-ticket-sep"></div>' +
                '<div class="cc-ticket-row"><span>Folio</span><b>#' + esc(n.codigo) + '</b></div>' +
                '<div class="cc-ticket-row"><span>Fecha</span><b>' + esc(fechaCorta(n.fecha)) + ' ' + esc(n.hora) + '</b></div>' +
                '<div class="cc-ticket-row"><span>Tipo</span><b>' + (esEntrada ? 'Entrada' : 'Salida') + '</b></div>' +
                '<div class="cc-ticket-row"><span>Forma</span><b>' + esc(n.forma_pago) + '</b></div>' +
                '<div class="cc-ticket-row"><span>Categoría</span><b>' + esc(n.categoria) + '</b></div>' +
                '<div class="cc-ticket-row"><span>Usuario</span><b>' + esc(n.usuario) + '</b></div>' +
                '<div class="cc-ticket-row"><span>Comprobante</span><b>' + esc(n.comprobante || 'No registrado') + '</b></div>' +
                '<div class="cc-ticket-row"><span>Estado</span><b>' + estadoTxt + '</b></div>' +
                '<div class="cc-ticket-sep"></div>' +
                '<div class="cc-ticket-desc"><span>Descripción</span><p>' + esc(n.descripcion) + '</p></div>' +
                '<div class="cc-ticket-total">' +
                    '<span>MONTO TOTAL</span>' +
                    '<strong class="' + (esEntrada ? 'is-in' : 'is-out') + '">' + signo + ' ' + money(n.monto) + '</strong>' +
                '</div>' +
                '<div class="cc-ticket-sep"></div>' +
                '<div class="cc-ticket-barcode" aria-hidden="true"></div>' +
                '<div class="cc-ticket-code">#' + esc(n.codigo) + '</div>' +
                '<div class="cc-ticket-foot">' +
                    '<span>Generado por Mi Gestión 2026 · POS</span>' +
                    '<span>' + esc(fechaHora(ahoraTexto())) + '</span>' +
                    '<span>Conserve este ticket como comprobante.</span>' +
                '</div>' +
            '</div>';
    }

    /* Referencias al modal de ticket y al contenedor de impresión. */
    var modal = document.getElementById('cc-modal-ticket');
    var preview = document.getElementById('cc-ticket-preview');
    var printRoot = document.getElementById('cc-print-root');
    var actual = null; // último movimiento normalizado mostrado en el ticket

    /** Abre la vista previa del ticket para el movimiento indicado. */
    function abrir(mov) {
        if (!modal) { return; }
        actual = normalizar(mov);
        var html = ticketHtml(actual);
        if (preview) { preview.innerHTML = html; }
        if (printRoot) { printRoot.innerHTML = html; }
        modal.hidden = false;
        document.body.classList.remove('cc-printing-ticket');
    }

    /** Cierra el modal y quita el modo de impresión si había quedado activo. */
    function cerrar() {
        if (!modal) { return; }
        modal.hidden = true;
        document.body.classList.remove('cc-printing-ticket');
    }

    /** Activa el modo impresión y lanza el diálogo del navegador. */
    function imprimir() {
        if (!actual) { return; }
        document.body.classList.add('cc-printing-ticket');
        window.setTimeout(function () { window.print(); }, 40);
    }

    if (modal) {
        modal.addEventListener('click', function (e) {
            if (e.target === modal) { cerrar(); return; }
            var cerrarBtn = e.target.closest ? e.target.closest('[data-cc-ticket-cerrar]') : null;
            if (cerrarBtn) { cerrar(); return; }
            var imprimirBtn = e.target.closest ? e.target.closest('[data-cc-ticket-imprimir]') : null;
            if (imprimirBtn) { imprimir(); }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !modal.hidden) {
                // El ticket consume el Escape: evita que la página que lo abrió
                // (p. ej. el formulario de Ingreso/Egreso) también reaccione.
                e.preventDefault();
                e.stopImmediatePropagation();
                cerrar();
            }
        });

        window.addEventListener('afterprint', function () {
            document.body.classList.remove('cc-printing-ticket');
        });
    }

    window.CajaChicaTicket = {
        abrir: abrir,
        cerrar: cerrar,
        normalizar: normalizar,
        utils: {
            esc: esc,
            money: money,
            fechaCorta: fechaCorta,
            fechaHora: fechaHora,
            ahoraTexto: ahoraTexto
        }
    };
})();
