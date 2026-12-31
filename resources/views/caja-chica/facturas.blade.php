{{--
    Caja Chica · Facturas de Proveedor (Carga rápida & cuadre)
    Ruta: /caja-chica/facturas-proveedor
    Controlador: CajaChicaController@facturas
    JS: public/js/caja-chica-facturas.js + public/js/caja-chica-ticket.js
--}}
@extends('layouts.main')

@section('title', 'Facturas de Proveedor')

@section('content')
    <div class="cc-mov-dialog cc-mov-page cc-fp-page" id="cc-fp-page">
        <div class="cc-mov-hero cc-fp-hero">
            <div class="cc-mov-hero-top">
                <a class="cc-mov-back" href="{{ route('caja-chica') }}" id="cc-fp-volver">
                    <svg class="icon icon-xs" aria-hidden="true"><use href="#i-flecha-izq"></use></svg>
                    Volver a Caja Chica
                </a>
            </div>
            <div class="cc-mov-hero-main">
                <span class="cc-mov-hero-ic" aria-hidden="true">
                    <svg class="icon"><use href="#i-recibo"></use></svg>
                </span>
                <div class="cc-mov-hero-text">
                    <div class="cc-mov-hero-title">
                        <h1>Facturas de Proveedor</h1>
                        <span class="cc-mov-hero-pill">Carga rápida &amp; cuadre</span>
                        <span class="cc-mov-hero-pill cc-fp-autosave" id="cc-fp-autosave">
                            <svg class="icon icon-xs" aria-hidden="true"><use href="#i-reloj"></use></svg>
                            <span id="cc-fp-autosave-txt">Autoguardado listo</span>
                        </span>
                    </div>
                    <p>{{ $caja['nombre'] }} · {{ $caja['sucursal'] }} · Agrega varias facturas con Enter, adjunta fotos con Ctrl+V y compara al instante lo entregado al proveedor.</p>
                </div>
                <div class="cc-mov-keys" aria-hidden="true">
                    <span><kbd>F2</kbd> Proveedor</span>
                    <span><kbd>F4</kbd> Monto</span>
                    <span><kbd>F8</kbd> Foto</span>
                    <span><kbd>F10</kbd> Registrar pago</span>
                    <span><kbd>Esc</kbd> Volver</span>
                </div>
            </div>
        </div>

        <form id="cc-fp-form" novalidate>
            {{-- Bloque superior: Proveedor, Fecha, Forma de pago y Caja origen --}}
            <div class="cc-mov-card cc-fp-top-card">
                <div class="cc-fp-top-grid">
                    <div class="cc-mov-field cc-fp-prov-field">
                        <label for="cc-fp-prov-input">Proveedor (F2) <em>*</em></label>
                        <div class="cc-fp-search-wrap" id="cc-fp-prov-wrap">
                            <svg class="icon icon-sm cc-fp-search-ic" aria-hidden="true"><use href="#i-search"></use></svg>
                            <input type="search" id="cc-fp-prov-input" placeholder="Buscar por nombre, NIT, NRC o teléfono..." autocomplete="off">
                            <button type="button" class="cc-fp-prov-clear" id="cc-fp-prov-clear" aria-label="Limpiar proveedor" hidden>&times;</button>
                            <div class="cc-sselect-menu cc-fp-prov-menu" id="cc-fp-prov-menu" hidden>
                                <ul class="cc-sselect-list" id="cc-fp-prov-list" role="listbox"></ul>
                            </div>
                        </div>
                    </div>

                    <div class="cc-mov-field">
                        <label for="cc-fp-fecha">Fecha</label>
                        <input type="date" id="cc-fp-fecha" value="{{ now()->format('Y-m-d') }}">
                    </div>

                    <div class="cc-mov-field">
                        <span class="cc-mov-label">Forma de pago</span>
                        <div class="cc-mov-toggle cc-fp-toggle" role="group" aria-label="Forma de pago">
                            <button type="button" class="is-active" data-fp-forma="Efectivo">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-billete"></use></svg>
                                Efectivo
                            </button>
                            <button type="button" data-fp-forma="Transferencia">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-finanzas"></use></svg>
                                Transfer.
                            </button>
                        </div>
                    </div>

                    <div class="cc-mov-field">
                        <label for="cc-fp-caja">Caja origen</label>
                        <select id="cc-fp-caja">
                            <option>{{ $caja['nombre'] }} · ${{ number_format($caja['efectivo_esperado'], 2) }} ({{ $caja['abierta'] ? 'abierta' : 'cerrada' }})</option>
                        </select>
                    </div>
                </div>
            </div>

            {{-- Bloque central: Carga rápida de facturas y tabla del lote --}}
            <div class="cc-mov-card cc-fp-batch-card">
                <div class="cc-fp-batch-head">
                    <span class="cc-fp-batch-ic" aria-hidden="true">
                        <svg class="icon icon-sm"><use href="#i-recibo"></use></svg>
                    </span>
                    <div>
                        <h2>Facturas de este proveedor</h2>
                        <p>Escribe el monto y presiona <strong>Enter</strong> — se agrega al instante. Si dejas descripción vacía, se numera sola ("Factura 1", "Factura 2"...).</p>
                    </div>
                </div>

                <div class="cc-fp-add-grid">
                    <div class="cc-mov-field">
                        <label for="cc-fp-monto">Monto (F4) <em>*</em></label>
                        <div class="cc-monto-wrap cc-fp-monto-wrap">
                            <span aria-hidden="true">$</span>
                            <input type="number" id="cc-fp-monto" min="0.01" step="0.01" inputmode="decimal" placeholder="0.00">
                        </div>
                    </div>

                    <div class="cc-mov-field">
                        <label for="cc-fp-desc">Descripción (opcional)</label>
                        <input type="text" id="cc-fp-desc" maxlength="120" placeholder="Ej. Detergentes y jabones">
                    </div>

                    <div class="cc-mov-field">
                        <label for="cc-fp-num">N.° de factura (opcional)</label>
                        <input type="text" id="cc-fp-num" maxlength="40" placeholder="Ej. 2365 o DTE-03...">
                    </div>

                    <div class="cc-fp-add-actions">
                        <button type="button" class="cc-fp-photo-btn" id="cc-fp-photo-btn" title="Adjuntar foto o pegar con Ctrl+V (F8)">
                            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-adjunto"></use></svg>
                            <span class="cc-fp-photo-dot" id="cc-fp-photo-dot" hidden></span>
                        </button>
                        <input type="file" id="cc-fp-photo-input" accept="image/*,application/pdf" hidden>

                        <button type="button" class="btn cc-fp-btn-add" id="cc-fp-agregar">
                            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-mas"></use></svg>
                            Agregar
                        </button>
                    </div>
                </div>

                <div class="cc-fp-table-wrap">
                    <table class="cc-fp-table">
                        <thead>
                            <tr>
                                <th class="is-num">#</th>
                                <th>Descripción</th>
                                <th>N.° Factura</th>
                                <th class="is-right">Monto</th>
                                <th class="is-center">Foto</th>
                                <th class="is-center">Acción</th>
                            </tr>
                        </thead>
                        <tbody id="cc-fp-tbody"></tbody>
                    </table>

                    <div class="cc-fp-empty" id="cc-fp-empty">
                        <span class="cc-fp-empty-ic" aria-hidden="true">
                            <svg class="icon"><use href="#i-recibo"></use></svg>
                        </span>
                        <strong>Todavía no agregaste ninguna factura</strong>
                        <p>Escribe el monto arriba y presiona <strong>Enter</strong>. Si la factura no llegó al correo, sube la foto o pégala con <strong>Ctrl+V</strong>.</p>
                    </div>
                </div>

                <div class="cc-fp-batch-foot">
                    <span id="cc-fp-total-count">Total del lote (0 facturas)</span>
                    <strong id="cc-fp-total-lote">$0.00</strong>
                </div>

                <p class="form-error" id="cc-fp-error" hidden></p>
            </div>

            {{-- Bloque inferior en 2 columnas: Comparación en vivo + Resumen/Acciones --}}
            <div class="cc-mov-footer-grid">
                <div class="cc-mov-impact cc-fp-pay-card">
                    <div class="cc-mov-impact-head">
                        <span>¿Cuánto le diste al proveedor en total?</span>
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-caja"></use></svg>
                    </div>

                    <div class="cc-fp-given-wrap">
                        <span aria-hidden="true">$</span>
                        <input type="number" id="cc-fp-entregado" min="0" step="0.01" inputmode="decimal" placeholder="0.00">
                    </div>

                    <div class="cc-fp-chips">
                        <button type="button" class="cc-fp-chip" data-fp-chip="20">$20</button>
                        <button type="button" class="cc-fp-chip" data-fp-chip="50">$50</button>
                        <button type="button" class="cc-fp-chip" data-fp-chip="100">$100</button>
                        <button type="button" class="cc-fp-chip" data-fp-chip="200">$200</button>
                        <button type="button" class="cc-fp-chip is-exact" id="cc-fp-exacto" hidden>Exacto</button>
                    </div>

                    <div class="cc-mov-impact-nuevo cc-fp-compare">
                        <div>
                            <span>Comparación en vivo</span>
                            <small id="cc-fp-compare-sub">Total facturas: $0.00</small>
                        </div>
                        <strong id="cc-fp-compare-diff">—</strong>
                    </div>
                </div>

                <div class="cc-mov-footer-right">
                    <div class="cc-mov-notice cc-fp-notice" id="cc-fp-notice">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-informacion"></use></svg>
                        <div>
                            <strong id="cc-fp-notice-title">Listo para comparar pago</strong>
                            <span id="cc-fp-notice-txt">Carga al menos una factura y escribe cuánto entregaste al proveedor para validar exacto, vuelto o abono.</span>
                        </div>
                    </div>

                    <div class="cc-mov-bottom-card">
                        <div class="cc-mov-summary-row is-4col">
                            <div><span>Proveedor</span><b id="cc-fp-sum-prov">Sin seleccionar</b></div>
                            <div><span>Facturas</span><b id="cc-fp-sum-count">0</b></div>
                            <div><span>Total lote</span><b class="cc-fp-sum-accent" id="cc-fp-sum-total">$0.00</b></div>
                            <div><span>Saldo caja</span><b id="cc-fp-sum-saldo">${{ number_format($caja['efectivo_esperado'], 2) }}</b></div>
                        </div>

                        <div class="cc-mov-actions-row">
                            <button type="submit" class="btn cc-mov-btn-main cc-fp-btn-main" id="cc-fp-guardar">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check"></use></svg>
                                Registrar pago en caja (F10)
                            </button>
                            <button type="button" class="btn cc-mov-btn-soft" id="cc-fp-imprimir">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-impresora"></use></svg>
                                Registrar e imprimir constancia
                            </button>
                            <button type="button" class="cc-mov-cancel" id="cc-fp-cancelar">Cancelar (Esc)</button>
                        </div>
                    </div>
                </div>
            </div>
        </form>
    </div>
@endsection

@section('modals')
    @include('caja-chica._ticket')
@endsection

@section('scripts')
    <script type="application/json" id="datos-facturas">{!! json_encode([
        'caja' => $caja,
        'usuario' => $usuario['nombre'],
        'movimientos' => $movimientos,
        'volver' => route('caja-chica'),
    ], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) !!}</script>
    <script src="{{ asset('js/caja-chica-ticket.js') }}?v={{ filemtime(public_path('js/caja-chica-ticket.js')) }}"></script>
    <script src="{{ asset('js/caja-chica-facturas.js') }}?v={{ filemtime(public_path('js/caja-chica-facturas.js')) }}"></script>
@endsection
