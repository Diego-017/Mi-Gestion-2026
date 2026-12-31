{{--
    Vista previa e impresión del ticket de un movimiento.
    Se incluye desde Caja Chica (index) y desde el detalle (detalle).

    - #cc-modal-ticket   : modal con la vista previa (#cc-ticket-preview)
    - #cc-print-root     : copia oculta que se muestra al imprimir
    - [data-cc-ticket-*] : ganchos que maneja public/js/caja-chica-ticket.js
--}}
<div class="modal-backdrop cc-ticket-backdrop" id="cc-modal-ticket" hidden>
    <div class="modal cc-ticket-modal" role="dialog" aria-modal="true" aria-labelledby="cc-ticket-titulo">
        <div class="modal-head">
            <div>
                <h2 id="cc-ticket-titulo">Ticket de movimiento</h2>
                <p class="modal-sub">Vista previa del ticket antes de imprimir</p>
            </div>
            <button type="button" class="icon-btn" data-cc-ticket-cerrar aria-label="Cerrar">
                <svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg>
            </button>
        </div>
        <div class="cc-ticket-preview" id="cc-ticket-preview"></div>
        <div class="modal-actions cc-ticket-actions">
            <button type="button" class="btn btn-ghost" data-cc-ticket-cerrar>Cancelar</button>
            <button type="button" class="btn btn-dark" data-cc-ticket-imprimir>
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-impresora"></use></svg>
                Imprimir ticket
            </button>
        </div>
    </div>
</div>
<div id="cc-print-root" aria-hidden="true"></div>
