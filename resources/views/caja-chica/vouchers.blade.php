{{--
    Caja Chica · Vouchers (Registro, Consultas y Configuración)
    Ruta: /caja-chica/vouchers
    Controlador: CajaChicaController@vouchers
    JS: public/js/caja-chica-vouchers.js
--}}
@extends('layouts.main')

@section('title', 'Vouchers')

@section('content')
    <div class="cc-mov-dialog cc-mov-page cc-vou-page" id="cc-vou-page">
        {{-- Hero naranja --}}
        <div class="cc-mov-hero cc-vou-hero">
            <div class="cc-mov-hero-top">
                <a class="cc-mov-back" href="{{ route('caja-chica') }}" id="cc-vou-volver">
                    <svg class="icon icon-xs" aria-hidden="true"><use href="#i-flecha-izq"></use></svg>
                    Volver a Caja Chica
                </a>
            </div>
            <div class="cc-mov-hero-main">
                <span class="cc-mov-hero-ic" aria-hidden="true">
                    <svg class="icon"><use href="#i-voucher"></use></svg>
                </span>
                <div class="cc-mov-hero-text">
                    <div class="cc-mov-hero-title">
                        <h1 id="cc-vou-titulo">Vouchers</h1>
                        <span class="cc-mov-hero-pill" id="cc-vou-pill-corr">Próx. correlativo: 1</span>
                    </div>
                    <p>CASA MATRIZ · LAS PALMERAS · Control diario de vouchers de tarjeta, correlación automática por sucursal y comparación contra ventas POS.</p>
                </div>

                <div class="cc-vou-tabs" role="tablist" aria-label="Vistas de Vouchers">
                    <button type="button" class="cc-vou-tab is-active" data-vou-tab="vouchers" role="tab" aria-selected="true">
                        <svg class="icon icon-xs" aria-hidden="true"><use href="#i-voucher"></use></svg>
                        Vouchers
                    </button>
                    <button type="button" class="cc-vou-tab" data-vou-tab="consultas" role="tab" aria-selected="false">
                        <svg class="icon icon-xs" aria-hidden="true"><use href="#i-reportes"></use></svg>
                        Consultas
                    </button>
                    <button type="button" class="cc-vou-tab" data-vou-tab="configuracion" role="tab" aria-selected="false">
                        <svg class="icon icon-xs" aria-hidden="true"><use href="#i-config"></use></svg>
                        Configuración
                    </button>
                </div>
            </div>
        </div>

        {{-- ==================== TAB 1: VOUCHERS ==================== --}}
        <section id="cc-vou-panel-vouchers" data-vou-panel="vouchers">
            <div class="cc-mov-card cc-vou-reg-card">
                <div class="cc-vou-reg-head">
                    <div class="cc-vou-reg-title">
                        <h2>Registrar Voucher</h2>
                        <span class="cc-vou-badge-corr" id="cc-vou-next-badge">Próximo correlativo: 1</span>
                    </div>
                    <span class="cc-vou-reg-hint">Escribe número y monto — presiona <strong>Enter</strong> para guardar al instante.</span>
                </div>

                <form id="cc-vou-form" class="cc-vou-reg-grid" novalidate>
                    <div class="cc-mov-field">
                        <label for="cc-vou-numero">Número Voucher <em>*</em></label>
                        <input type="text" id="cc-vou-numero" maxlength="24" placeholder="Ej. 000358" required>
                    </div>

                    <div class="cc-mov-field">
                        <label for="cc-vou-monto">Monto ($) <em>*</em></label>
                        <div class="cc-sub-monto-box cc-vou-monto-box">
                            <span aria-hidden="true">$</span>
                            <input type="number" id="cc-vou-monto" min="0.01" step="0.01" inputmode="decimal" placeholder="0.00" required>
                        </div>
                    </div>

                    <div class="cc-mov-field">
                        <label for="cc-vou-terminal">Terminal / Banco</label>
                        <select id="cc-vou-terminal">
                            <option value="BAC Credomatic">BAC Credomatic</option>
                            <option value="Banco Agrícola">Banco Agrícola</option>
                            <option value="Davivienda">Davivienda</option>
                            <option value="Banco Promerica">Banco Promerica</option>
                            <option value="Banco Cuscatlán">Banco Cuscatlán</option>
                            <option value="Otro POS">Otro POS</option>
                        </select>
                    </div>

                    <button type="submit" class="btn cc-vou-btn-reg" id="cc-vou-registrar">
                        <svg class="icon icon-xs" aria-hidden="true"><use href="#i-mas"></use></svg>
                        Registrar Voucher
                    </button>
                </form>

                <p class="form-error" id="cc-vou-error" hidden></p>
            </div>

            {{-- 4 KPIs --}}
            <div class="cc-vou-kpis">
                <div class="cc-vou-kpi is-amber">
                    <span class="cc-vou-kpi-ic" aria-hidden="true"><svg class="icon icon-sm"><use href="#i-voucher"></use></svg></span>
                    <div>
                        <span>Total del día</span>
                        <strong id="cc-vou-kpi-total">$0.00</strong>
                    </div>
                </div>
                <div class="cc-vou-kpi is-navy">
                    <span class="cc-vou-kpi-ic" aria-hidden="true"><svg class="icon icon-sm"><use href="#i-tareas"></use></svg></span>
                    <div>
                        <span>Cantidad activos</span>
                        <strong id="cc-vou-kpi-count">0</strong>
                    </div>
                </div>
                <div class="cc-vou-kpi is-blue">
                    <span class="cc-vou-kpi-ic" aria-hidden="true"><svg class="icon icon-sm"><use href="#i-credito"></use></svg></span>
                    <div>
                        <span>Ventas tarjeta POS</span>
                        <strong id="cc-vou-kpi-pos">${{ number_format($ventasTarjetaPos, 2) }}</strong>
                    </div>
                </div>
                <div class="cc-vou-kpi is-diff" id="cc-vou-kpi-diff-box">
                    <span class="cc-vou-kpi-ic" aria-hidden="true"><svg class="icon icon-sm"><use href="#i-alerta"></use></svg></span>
                    <div>
                        <span>Diferencia vs POS</span>
                        <strong id="cc-vou-kpi-diff">-${{ number_format($ventasTarjetaPos, 2) }}</strong>
                    </div>
                </div>
            </div>

            {{-- Tabla del día --}}
            <div class="cc-mov-card cc-vou-list-card">
                <div class="cc-vou-list-head">
                    <h2 id="cc-vou-dia-titulo">Vouchers del día: {{ now()->format('d/m/Y') }}</h2>
                    <div class="cc-vou-list-tools">
                        <button type="button" class="btn cc-mov-btn-soft cc-vou-btn-sm" id="cc-vou-hoy">Hoy</button>
                        <input type="date" id="cc-vou-fecha" value="{{ now()->format('Y-m-d') }}">
                        <button type="button" class="btn cc-mov-btn-soft cc-vou-btn-sm" id="cc-vou-csv-dia">
                            <svg class="icon icon-xs" aria-hidden="true"><use href="#i-descargar"></use></svg>
                            CSV
                        </button>
                    </div>
                </div>

                <div class="cc-fp-table-wrap">
                    <table class="cc-fp-table">
                        <thead>
                            <tr>
                                <th>Correlativo</th>
                                <th>Número</th>
                                <th>Terminal</th>
                                <th class="is-right">Monto</th>
                                <th>Usuario</th>
                                <th>Estado</th>
                                <th class="is-center">Acciones</th>
                            </tr>
                        </thead>
                        <tbody id="cc-vou-tbody-dia"></tbody>
                    </table>
                    <div class="cc-vou-empty" id="cc-vou-empty-dia">No hay vouchers registrados para el {{ now()->format('d/m/Y') }}.</div>
                </div>
            </div>

            {{-- Barra inferior de navegación rápida --}}
            <div class="cc-mov-card cc-vou-bottom-nav">
                <a class="btn cc-vou-nav-btn is-primary" href="{{ route('caja-chica') }}">
                    <svg class="icon icon-xs" aria-hidden="true"><use href="#i-caja"></use></svg>
                    Caja Chica
                </a>
                <button type="button" class="btn cc-mov-btn-soft cc-vou-nav-btn" data-vou-tab="configuracion">
                    <svg class="icon icon-xs" aria-hidden="true"><use href="#i-config"></use></svg>
                    Configuración
                </button>
                <button type="button" class="btn cc-mov-btn-soft cc-vou-nav-btn" data-vou-tab="consultas">
                    <svg class="icon icon-xs" aria-hidden="true"><use href="#i-reportes"></use></svg>
                    Consultas
                </button>
            </div>
        </section>

        {{-- ==================== TAB 2: CONSULTAS ==================== --}}
        <section id="cc-vou-panel-consultas" data-vou-panel="consultas" hidden>
            <div class="cc-mov-card cc-vou-filter-card">
                <div class="cc-vou-filter-top">
                    <h2>Filtros</h2>
                    <div class="cc-vou-range-chips">
                        <button type="button" class="cc-tpl" data-vou-range="hoy">Hoy</button>
                        <button type="button" class="cc-tpl" data-vou-range="7d">Últimos 7 días</button>
                        <button type="button" class="cc-tpl" data-vou-range="30d">Últimos 30 días</button>
                        <button type="button" class="cc-tpl" data-vou-range="todo">Todo</button>
                    </div>
                </div>

                <div class="cc-vou-filter-grid">
                    <div class="cc-mov-field">
                        <label for="cc-vou-desde">Desde</label>
                        <input type="date" id="cc-vou-desde" value="{{ now()->subDays(7)->format('Y-m-d') }}">
                    </div>
                    <div class="cc-mov-field">
                        <label for="cc-vou-hasta">Hasta</label>
                        <input type="date" id="cc-vou-hasta" value="{{ now()->format('Y-m-d') }}">
                    </div>
                    <div class="cc-mov-field">
                        <label for="cc-vou-estado">Estado</label>
                        <select id="cc-vou-estado">
                            <option value="todos">Todos</option>
                            <option value="activo">Activos</option>
                            <option value="anulado">Anulados</option>
                        </select>
                    </div>
                    <button type="button" class="btn cc-vou-btn-csv-orange" id="cc-vou-csv-con">
                        <svg class="icon icon-xs" aria-hidden="true"><use href="#i-descargar"></use></svg>
                        CSV
                    </button>
                    <button type="button" class="btn cc-mov-btn-soft cc-vou-btn-print" id="cc-vou-print-con" title="Imprimir">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-impresora"></use></svg>
                    </button>
                </div>
            </div>

            <div class="cc-mov-card cc-vou-list-card">
                <div class="cc-vou-con-tools">
                    <div class="cc-vou-show-wrap">
                        <span>Mostrar</span>
                        <select id="cc-vou-perpage">
                            <option value="10">10</option>
                            <option value="25">25</option>
                            <option value="50">50</option>
                        </select>
                        <span>registros</span>
                    </div>

                    <div class="cc-sub-search-wrap">
                        <svg class="icon icon-xs" aria-hidden="true"><use href="#i-search"></use></svg>
                        <input type="search" id="cc-vou-buscar" placeholder="Buscar correlativo, número o usuario...">
                    </div>
                </div>

                <div class="cc-fp-table-wrap">
                    <table class="cc-fp-table cc-vou-sort-table">
                        <thead>
                            <tr>
                                <th data-vou-sort="fecha">Fecha <span class="cc-vou-sort-ic">↕</span></th>
                                <th data-vou-sort="correlativo">Correlativo <span class="cc-vou-sort-ic">↕</span></th>
                                <th data-vou-sort="numero">Número <span class="cc-vou-sort-ic">↕</span></th>
                                <th class="is-right" data-vou-sort="monto">Monto <span class="cc-vou-sort-ic">↕</span></th>
                                <th data-vou-sort="usuario">Usuario <span class="cc-vou-sort-ic">↕</span></th>
                                <th data-vou-sort="estado">Estado <span class="cc-vou-sort-ic">↕</span></th>
                            </tr>
                        </thead>
                        <tbody id="cc-vou-tbody-con"></tbody>
                    </table>
                    <div class="cc-vou-empty" id="cc-vou-empty-con">No hay datos para el rango seleccionado.</div>
                </div>

                <div class="cc-vou-con-total">
                    <span>TOTAL ACTIVOS:</span>
                    <strong id="cc-vou-con-total">$0.00</strong>
                </div>

                <div class="cc-vou-pager">
                    <span id="cc-vou-pager-info">Sin registros</span>
                    <div class="cc-vou-pager-btns">
                        <button type="button" class="cc-vou-page-btn" id="cc-vou-prev">‹ Anterior</button>
                        <span class="cc-vou-page-cur" id="cc-vou-page-cur">1 / 1</span>
                        <button type="button" class="cc-vou-page-btn" id="cc-vou-next">Siguiente ›</button>
                    </div>
                </div>
            </div>
        </section>

        {{-- ==================== TAB 3: CONFIGURACIÓN ==================== --}}
        <section id="cc-vou-panel-configuracion" data-vou-panel="configuracion" hidden>
            <div class="cc-vou-cfg-grid">
                <div class="cc-mov-card cc-vou-cfg-card">
                    <h2>Configurar Correlativo</h2>

                    <div class="cc-mov-field">
                        <label for="cc-vou-cfg-sucursal">Sucursal</label>
                        <select id="cc-vou-cfg-sucursal"></select>
                    </div>

                    <div class="cc-mov-field">
                        <label for="cc-vou-cfg-nueva">O agregar nueva sucursal (opcional)</label>
                        <input type="text" id="cc-vou-cfg-nueva" maxlength="60" placeholder="Ej. VISTA HERMOSA o LAS PALMERAS">
                    </div>

                    <div class="cc-mov-field">
                        <label for="cc-vou-cfg-inicial">Correlativo inicial</label>
                        <input type="number" id="cc-vou-cfg-inicial" min="1" step="1" value="1">
                        <small class="cc-vou-cfg-help">Número con el que iniciará la secuencia de vouchers para esta sucursal.</small>
                    </div>

                    <div class="cc-vou-cfg-actions">
                        <button type="button" class="btn cc-mov-btn-soft" data-vou-tab="vouchers">Volver</button>
                        <button type="button" class="btn cc-vou-btn-reg" id="cc-vou-cfg-guardar">
                            <svg class="icon icon-xs" aria-hidden="true"><use href="#i-check"></use></svg>
                            Guardar Configuración
                        </button>
                    </div>
                </div>

                <div class="cc-mov-card cc-vou-cfg-card">
                    <h2>Configuraciones Actuales</h2>
                    <div class="cc-fp-table-wrap">
                        <table class="cc-fp-table">
                            <thead>
                                <tr>
                                    <th>Sucursal</th>
                                    <th>Inicial</th>
                                    <th>Próximo</th>
                                    <th class="is-center">Acciones</th>
                                </tr>
                            </thead>
                            <tbody id="cc-vou-cfg-tbody"></tbody>
                        </table>
                    </div>
                </div>
            </div>
        </section>
    </div>
@endsection

@section('scripts')
    <script type="application/json" id="datos-vouchers">{!! json_encode([
        'usuario' => $usuario['nombre'],
        'sucursalActiva' => 'CASA MATRIZ · LAS PALMERAS',
        'ventasTarjetaPos' => $ventasTarjetaPos,
        'volver' => route('caja-chica'),
    ], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) !!}</script>
    <script src="{{ asset('js/caja-chica-vouchers.js') }}?v={{ filemtime(public_path('js/caja-chica-vouchers.js')) }}"></script>
@endsection
