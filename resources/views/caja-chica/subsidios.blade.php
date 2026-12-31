{{--
    Caja Chica · Registrar Subsidio (Gas & Productos)
    Ruta: /caja-chica/subsidios
    Controlador: CajaChicaController@subsidios
    JS: public/js/caja-chica-subsidios.js + public/js/caja-chica-ticket.js
--}}
@extends('layouts.main')

@section('title', 'Registrar Subsidio')

@section('content')
    <div class="cc-mov-dialog cc-mov-page cc-sub-page" id="cc-sub-page">
        {{-- Hero azul marino --}}
        <div class="cc-mov-hero cc-sub-hero">
            <div class="cc-mov-hero-top">
                <a class="cc-mov-back" href="{{ route('caja-chica') }}" id="cc-sub-volver">
                    <svg class="icon icon-xs" aria-hidden="true"><use href="#i-flecha-izq"></use></svg>
                    Volver a Caja Chica
                </a>
            </div>
            <div class="cc-mov-hero-main">
                <span class="cc-mov-hero-ic" aria-hidden="true">
                    <svg class="icon"><use href="#i-monedas"></use></svg>
                </span>
                <div class="cc-mov-hero-text">
                    <div class="cc-mov-hero-title">
                        <h1>Registrar Subsidio</h1>
                        <span class="cc-mov-hero-pill">Gas &amp; Productos</span>
                    </div>
                    <p>{{ $caja['nombre'] }} · {{ $caja['sucursal'] }} · Registra uno o varios subsidios en lote, valida códigos únicos y liquídalos al cierre.</p>
                </div>
                <div class="cc-mov-keys" aria-hidden="true">
                    <span><kbd>F2</kbd> Código</span>
                    <span><kbd>F4</kbd> Otro subsidio</span>
                    <span><kbd>F10</kbd> Guardar lote</span>
                    <span><kbd>Esc</kbd> Volver</span>
                </div>
            </div>
        </div>

        {{-- 4 KPIs --}}
        <div class="cc-sub-kpis">
            <div class="cc-sub-kpi">
                <span class="cc-sub-kpi-lbl">Total registrado</span>
                <strong id="cc-sub-kpi-total">$0.00</strong>
                <small id="cc-sub-kpi-total-sub">0 registros en historial</small>
            </div>
            <div class="cc-sub-kpi is-pending">
                <div class="cc-sub-kpi-top">
                    <div>
                        <span class="cc-sub-kpi-lbl">Por liquidar</span>
                        <strong id="cc-sub-kpi-pend">$0.00</strong>
                        <small id="cc-sub-kpi-pend-sub">0 pendientes</small>
                    </div>
                    <button type="button" class="cc-sub-btn-liq" id="cc-sub-liquidar-todos" hidden>Liquidar todos</button>
                </div>
            </div>
            <div class="cc-sub-kpi is-done">
                <span class="cc-sub-kpi-lbl">Ya liquidado</span>
                <strong id="cc-sub-kpi-liq">$0.00</strong>
                <small>Recuperado y conciliado</small>
            </div>
            <div class="cc-sub-kpi">
                <span class="cc-sub-kpi-lbl">Entregas Gas / Prod.</span>
                <div class="cc-sub-kpi-dist">
                    <span class="is-gas">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-rayo"></use></svg>
                        <b id="cc-sub-kpi-gas">0</b>
                    </span>
                    <span class="cc-sub-kpi-sep">/</span>
                    <span class="is-prod">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-carrito"></use></svg>
                        <b id="cc-sub-kpi-prod">0</b>
                    </span>
                </div>
                <small>Distribución acumulada</small>
            </div>
        </div>

        {{-- Accesos rápidos --}}
        <div class="cc-mov-templates cc-sub-quick">
            <span class="cc-mov-tpl-label">
                <svg class="icon icon-xs" aria-hidden="true"><use href="#i-rayo"></use></svg>
                Accesos rápidos:
            </span>
            <button type="button" class="cc-tpl" data-sub-quick="e804-gas">E804 · Gas ($7.75)</button>
            <button type="button" class="cc-tpl" data-sub-quick="e804-prod">E804 · Productos ($7.75)</button>
            <button type="button" class="cc-tpl" data-sub-quick="e805-gas">E805 · Gas ($8.04)</button>
            <button type="button" class="cc-tpl" data-sub-quick="canasta">Canasta Básica ($10)</button>
            <button type="button" class="cc-tpl" data-sub-quick="vale">Vale Empresa ($5)</button>
        </div>

        <form id="cc-sub-form" novalidate>
            {{-- Card Canje de Subsidios --}}
            <div class="cc-mov-card cc-sub-batch-card">
                <div class="cc-sub-batch-head">
                    <div>
                        <h2 id="cc-sub-batch-title">Canje de Subsidios (1 registro en lote)</h2>
                        <p>Ingresa el código único, selecciona tipo de subsidio y entrega (Gas o Productos). Usa <strong>+ Agregar otro subsidio</strong> para guardar varios a la vez.</p>
                    </div>
                    <button type="button" class="cc-sub-btn-add-top" id="cc-sub-add-top">
                        <svg class="icon icon-xs" aria-hidden="true"><use href="#i-mas"></use></svg>
                        Agregar otro subsidio (F4)
                    </button>
                </div>

                <div class="cc-sub-items" id="cc-sub-items"></div>

                <button type="button" class="cc-sub-btn-add-dashed" id="cc-sub-add-bottom">
                    <svg class="icon icon-xs" aria-hidden="true"><use href="#i-mas"></use></svg>
                    Agregar otro subsidio (F4)
                </button>

                <p class="form-error" id="cc-sub-error" hidden></p>
            </div>

            {{-- Pie en 2 columnas --}}
            <div class="cc-mov-footer-grid">
                <div class="cc-mov-impact cc-sub-summary-dark">
                    <div class="cc-mov-impact-head">
                        <span>Resumen del lote actual</span>
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-caja"></use></svg>
                    </div>
                    <div class="cc-sub-dark-pills">
                        <div class="cc-sub-dark-pill is-gas">
                            <span>
                                <svg class="icon icon-xs" aria-hidden="true"><use href="#i-rayo"></use></svg>
                                Gas
                            </span>
                            <strong id="cc-sub-lote-gas">1</strong>
                        </div>
                        <div class="cc-sub-dark-pill is-prod">
                            <span>
                                <svg class="icon icon-xs" aria-hidden="true"><use href="#i-carrito"></use></svg>
                                Prod.
                            </span>
                            <strong id="cc-sub-lote-prod">0</strong>
                        </div>
                    </div>
                    <div class="cc-mov-impact-nuevo cc-sub-dark-total">
                        <div>
                            <span>Total a registrar</span>
                            <small id="cc-sub-lote-count">1 subsidio con monto</small>
                        </div>
                        <strong id="cc-sub-lote-total">$7.75</strong>
                    </div>
                </div>

                <div class="cc-mov-footer-right">
                    <div class="cc-mov-notice is-ok" id="cc-sub-notice">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check"></use></svg>
                        <div>
                            <strong id="cc-sub-notice-title">Códigos listos para guardar</strong>
                            <span id="cc-sub-notice-txt">Si dejas el código vacío, se genera un folio único automático.</span>
                        </div>
                    </div>

                    <div class="cc-mov-bottom-card">
                        <div class="cc-sub-cc-toggle" id="cc-sub-cc-toggle">
                            <span>Registrar también como Salida (Subsidios canjeo) en Caja Chica</span>
                            <button type="button" class="switch is-on" id="cc-sub-sw-cc" role="switch" aria-checked="true" aria-label="Registrar en Caja Chica">
                                <span class="switch-knob"></span>
                            </button>
                        </div>

                        <div class="cc-mov-actions-row">
                            <button type="submit" class="btn cc-mov-btn-main cc-sub-btn-main" id="cc-sub-guardar">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check"></use></svg>
                                Guardar subsidios (F10)
                            </button>
                            <button type="button" class="btn cc-mov-btn-soft" id="cc-sub-imprimir">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-impresora"></use></svg>
                                Guardar e imprimir
                            </button>
                            <button type="button" class="btn cc-mov-btn-soft" id="cc-sub-limpiar">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-sync"></use></svg>
                                Limpiar
                            </button>
                            <button type="button" class="cc-mov-cancel" id="cc-sub-cancelar">Cancelar (Esc)</button>
                        </div>
                    </div>
                </div>
            </div>
        </form>

        {{-- Historial de subsidios --}}
        <div class="cc-mov-card cc-sub-history-card">
            <div class="cc-sub-history-head">
                <div class="cc-sub-filters" role="tablist" aria-label="Filtrar subsidios">
                    <button type="button" class="cc-sub-filter is-active" data-sub-filter="todos">Todos</button>
                    <button type="button" class="cc-sub-filter" data-sub-filter="pendiente">Pendientes</button>
                    <button type="button" class="cc-sub-filter" data-sub-filter="liquidado">Liquidados</button>
                    <button type="button" class="cc-sub-filter" data-sub-filter="Gas">Gas</button>
                    <button type="button" class="cc-sub-filter" data-sub-filter="Productos">Productos</button>
                </div>

                <div class="cc-sub-history-tools">
                    <div class="cc-sub-search-wrap">
                        <svg class="icon icon-xs" aria-hidden="true"><use href="#i-search"></use></svg>
                        <input type="search" id="cc-sub-buscar" placeholder="Buscar código o cliente">
                    </div>
                    <button type="button" class="btn cc-mov-btn-soft cc-sub-btn-csv" id="cc-sub-csv">
                        <svg class="icon icon-xs" aria-hidden="true"><use href="#i-descargar"></use></svg>
                        CSV
                    </button>
                </div>
            </div>

            <div class="cc-fp-table-wrap">
                <table class="cc-fp-table cc-sub-table">
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Código</th>
                            <th>Tipo</th>
                            <th>Entrega</th>
                            <th>Cliente</th>
                            <th class="is-right">Monto</th>
                            <th>Estado</th>
                            <th class="is-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody id="cc-sub-tbody"></tbody>
                </table>

                <div class="cc-fp-empty" id="cc-sub-empty" hidden>
                    <strong>Sin subsidios registrados</strong>
                    <p>Los subsidios que registres aparecerán aquí para seguimiento y liquidación al cierre.</p>
                </div>
            </div>
        </div>
    </div>
@endsection

@section('modals')
    @include('caja-chica._ticket')
@endsection

@section('scripts')
    <script type="application/json" id="datos-subsidios">{!! json_encode([
        'caja' => $caja,
        'usuario' => $usuario['nombre'],
        'movimientos' => $movimientos,
        'volver' => route('caja-chica'),
    ], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) !!}</script>
    <script src="{{ asset('js/caja-chica-ticket.js') }}?v={{ filemtime(public_path('js/caja-chica-ticket.js')) }}"></script>
    <script src="{{ asset('js/caja-chica-subsidios.js') }}?v={{ filemtime(public_path('js/caja-chica-subsidios.js')) }}"></script>
@endsection
