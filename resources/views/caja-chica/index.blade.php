{{--
    Caja Chica · listado de movimientos (/caja-chica)
    Controlador: CajaChicaController@index (datos demo)
    JS: public/js/caja-chica.js + public/js/caja-chica-ticket.js

    Bloques: cabecera azul (PIN, estado, efectivo esperado), KPIs, 9 acciones
    rápidas, filtros y pestañas, tabla "Mis Movimientos" con menú Acciones
    (Ver detalles, Vista Rápida, Imprimir Ticket, Aprobar, Copiar código),
    modal de Ingreso/Egreso y modal de Vista Rápida.
--}}
@extends('layouts.main')

@section('title', 'Caja Chica')

@section('content')
    <div class="cc-page">
        {{-- Cabecera de la caja: título, PIN copiable, estado y efectivo esperado --}}
        <section class="cc-hero" aria-label="Resumen de Caja Chica">
            <div class="cc-hero-main">
                <div class="cc-hero-top">
                    <h1 class="cc-hero-title">Caja Chica</h1>
                    <span class="cc-pin" title="PIN de la caja">
                        <svg class="icon icon-xs" aria-hidden="true"><use href="#i-candado"></use></svg>
                        <span>PIN:</span>
                        <code id="cc-pin">{{ $caja['pin'] }}</code>
                        <button type="button" class="cc-pin-btn" id="cc-copiar-pin" aria-label="Copiar PIN" title="Copiar PIN">
                            <svg class="icon icon-xs" aria-hidden="true"><use href="#i-copiar"></use></svg>
                        </button>
                    </span>
                    <span class="cc-open {{ $caja['abierta'] ? '' : 'is-closed' }}">
                        <i aria-hidden="true"></i>{{ $caja['abierta'] ? 'Caja abierta' : 'Caja cerrada' }}
                    </span>
                </div>
                <p class="cc-hero-sub">
                    {{ $caja['nombre'] }} · {{ $caja['sucursal'] }} · Gestión de ingresos, egresos, facturas, subsidios, vouchers y arqueos.
                </p>
            </div>

            <div class="cc-hero-side">
                <div class="cc-esperado">
                    <span>Efectivo esperado</span>
                    <strong>${{ number_format($caja['efectivo_esperado'], 2) }}</strong>
                </div>
                <div class="cc-hero-actions">
                    <button type="button" class="cc-btn-ventas" data-proximamente="Ventas del turno">
                        <svg class="icon icon-xs" aria-hidden="true"><use href="#i-check"></use></svg>
                        Ventas ({{ $caja['ventas_count'] }} · ${{ number_format($caja['ventas_total'], 2) }})
                    </button>
                    <button type="button" class="cc-btn-dark" id="cc-exportar">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-descargar"></use></svg>
                        Exportar CSV
                    </button>
                    <button type="button" class="cc-btn-dark" data-proximamente="Finanzas">
                        Finanzas
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-flecha-derecha"></use></svg>
                    </button>
                </div>
            </div>
        </section>

        {{-- Tarjetas de totales --}}
        <section class="cc-kpis" aria-label="Totales de Caja Chica">
            <article class="cc-kpi cc-kpi--in">
                <span class="cc-kpi-icon" aria-hidden="true"><svg class="icon"><use href="#i-entrada-circulo"></use></svg></span>
                <p class="cc-kpi-label">Entradas</p>
                <p class="cc-kpi-value" id="cc-total-entradas">$0.00</p>
                <p class="cc-kpi-foot" id="cc-count-entradas">0 movimiento(s)</p>
            </article>

            <article class="cc-kpi cc-kpi--out">
                <span class="cc-kpi-icon" aria-hidden="true"><svg class="icon"><use href="#i-salida-circulo"></use></svg></span>
                <p class="cc-kpi-label">Salidas</p>
                <p class="cc-kpi-value" id="cc-total-salidas">$0.00</p>
                <p class="cc-kpi-foot" id="cc-count-salidas">0 movimiento(s)</p>
            </article>

            <article class="cc-kpi cc-kpi--net">
                <span class="cc-kpi-icon" aria-hidden="true"><svg class="icon"><use href="#i-finanzas"></use></svg></span>
                <p class="cc-kpi-label">Balance Neto</p>
                <p class="cc-kpi-value" id="cc-total-balance">$0.00</p>
                <p class="cc-kpi-foot">Diferencia entradas - salidas</p>
            </article>

            <article class="cc-kpi cc-kpi--wait">
                <span class="cc-kpi-icon" aria-hidden="true"><svg class="icon"><use href="#i-reloj"></use></svg></span>
                <p class="cc-kpi-label">Por aprobar</p>
                <p class="cc-kpi-value" id="cc-total-poraprobar">0</p>
                <div class="cc-kpi-wait-foot">
                    <p class="cc-kpi-foot" id="cc-monto-poraprobar">$0.00 en revisión</p>
                    <button type="button" class="cc-approve-all" id="cc-aprobar-todos">Aprobar todos</button>
                </div>
            </article>
        </section>

        {{-- Acciones rápidas --}}
        <section class="cc-panel cc-quick" aria-labelledby="cc-acciones-titulo">
            <div class="cc-quick-head">
                <h2 class="cc-quick-title" id="cc-acciones-titulo">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-rayo"></use></svg>
                    Acciones rápidas
                </h2>
                <span class="cc-quick-note">Acceso directo a caja, pagos y conciliación</span>
            </div>
            <div class="cc-quick-grid" role="group" aria-label="Acciones rápidas de Caja Chica">
                @foreach($acciones as $accion)
                    <button type="button"
                            class="cc-action cc-action--{{ $accion['tono'] }}"
                            data-cc-accion="{{ $accion['clave'] }}"
                            @if(!empty($accion['proximamente'])) data-proximamente="{{ $accion['proximamente'] }}" @endif>
                        @if(!empty($accion['badge']))
                            <span class="cc-action-badge">{{ $accion['badge'] }}</span>
                        @endif
                        <svg class="icon" aria-hidden="true"><use href="#i-{{ $accion['icono'] }}"></use></svg>
                        <strong>{{ $accion['titulo'] }}</strong>
                        <small>{{ $accion['subtitulo'] }}</small>
                    </button>
                @endforeach
            </div>
        </section>

        {{-- Filtros --}}
        <section class="cc-panel cc-filters" aria-label="Filtros de movimientos">
            <div class="cc-date-field">
                <label for="cc-fecha">Fecha:</label>
                <span class="cc-date-wrap">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-calendario"></use></svg>
                    <input type="date" id="cc-fecha" aria-label="Filtrar por fecha">
                </span>
                <button type="button" class="cc-hoy" id="cc-solo-hoy">Solo hoy</button>
            </div>

            <div class="cc-team">
                <button type="button" class="switch is-on" id="cc-switch-equipo" role="switch" aria-checked="true" aria-label="Ver todos los movimientos de la sucursal">
                    <span class="switch-knob"></span>
                </button>
                <div class="cc-team-text">
                    <strong>Ver todos los movimientos de la sucursal</strong>
                    <span id="cc-equipo-detalle">Mostrando todo el equipo</span>
                </div>
            </div>

            <div class="cc-filter-tabs" role="group" aria-label="Filtrar por tipo o estado">
                <button type="button" class="filter-btn is-active" data-cc-filtro="todas" aria-pressed="true">Todas</button>
                <button type="button" class="filter-btn" data-cc-filtro="entradas" aria-pressed="false">Entradas</button>
                <button type="button" class="filter-btn" data-cc-filtro="salidas" aria-pressed="false">Salidas</button>
                <button type="button" class="filter-btn" data-cc-filtro="pendientes" aria-pressed="false">Pendientes</button>
                <button type="button" class="filter-btn" data-cc-filtro="aprobados" aria-pressed="false">Aprobados</button>
            </div>
        </section>

        {{-- Movimientos --}}
        <section class="cc-panel cc-moves" aria-labelledby="cc-movs-titulo">
            <div class="cc-moves-head">
                <h2 class="cc-moves-title" id="cc-movs-titulo">
                    Mis Movimientos
                    <span>· Historial completo (<span id="cc-total">0</span>)</span>
                </h2>
                <div class="cc-moves-tools">
                    <label class="cc-show" for="cc-mostrar">
                        Mostrar
                        <select id="cc-mostrar">
                            <option value="10">10</option>
                            <option value="25" selected>25</option>
                            <option value="50">50</option>
                        </select>
                    </label>
                    <label class="cc-search">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-search"></use></svg>
                        <input type="search" id="cc-buscar" placeholder="Buscar código, concepto, usuario..." aria-label="Buscar movimientos" autocomplete="off">
                    </label>
                </div>
            </div>

            <div class="cc-table-wrap">
                <table class="cc-table" aria-label="Movimientos de Caja Chica">
                    <thead>
                        <tr>
                            <th scope="col">Código</th>
                            <th scope="col">Fecha y Hora</th>
                            <th scope="col">Tipo</th>
                            <th scope="col">Categoría</th>
                            <th scope="col">Descripción</th>
                            <th scope="col">Comprobante</th>
                            <th scope="col">Monto</th>
                            <th scope="col">Usuario</th>
                            <th scope="col">Pago a</th>
                            <th scope="col">Estado</th>
                            <th scope="col">Acciones</th>
                        </tr>
                    </thead>
                    <tbody id="cc-tabla-body"></tbody>
                </table>
            </div>
            <p class="cc-empty" id="cc-vacio" hidden>No hay movimientos para los filtros seleccionados.</p>
        </section>
    </div>
@endsection

@section('modals')
    <div class="modal-backdrop" id="cc-modal-mov" hidden>
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="cc-modal-titulo">
            <div class="modal-head">
                <div>
                    <h2 id="cc-modal-titulo">Registrar ingreso</h2>
                    <p class="modal-sub" id="cc-modal-sub">El movimiento queda pendiente de aprobación.</p>
                </div>
                <button type="button" class="icon-btn" id="cc-modal-cerrar" aria-label="Cerrar">
                    <svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg>
                </button>
            </div>
            <form id="cc-form-mov" novalidate>
                <input type="hidden" id="cc-mov-tipo" value="entrada">
                <div class="field-row">
                    <label class="field">
                        <span>Categoría <em>*</em></span>
                        <select id="cc-mov-categoria" required></select>
                    </label>
                    <label class="field">
                        <span>Monto <em>*</em></span>
                        <input type="number" id="cc-mov-monto" min="0.01" step="0.01" inputmode="decimal" placeholder="0.00" required>
                    </label>
                </div>
                <label class="field">
                    <span>Descripción <em>*</em></span>
                    <input type="text" id="cc-mov-descripcion" maxlength="120" placeholder="Ej: Ingreso de sencillo para caja" required>
                </label>
                <div class="field-row">
                    <label class="field">
                        <span>Usuario</span>
                        <input type="text" id="cc-mov-usuario" value="{{ $usuario['nombre'] }}" readonly>
                    </label>
                    <label class="field">
                        <span>Pago a</span>
                        <input type="text" id="cc-mov-pago" value="N/A" maxlength="40">
                    </label>
                </div>
                <p class="form-error" id="cc-mov-error" hidden>Completa la categoría, el monto y la descripción.</p>
                <div class="modal-actions">
                    <button type="button" class="btn btn-ghost" id="cc-mov-cancelar">Cancelar</button>
                    <button type="submit" class="btn btn-dark">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check"></use></svg>
                        Guardar movimiento
                    </button>
                </div>
            </form>
        </div>
    </div>

    {{-- Vista rápida de un movimiento --}}
    <div class="modal-backdrop" id="cc-modal-rapida" hidden>
        <div class="modal cc-rapida-modal" role="dialog" aria-modal="true" aria-labelledby="cc-rapida-titulo">
            <div class="modal-head">
                <div>
                    <h2 id="cc-rapida-titulo">Vista rápida</h2>
                    <p class="modal-sub" id="cc-rapida-sub">Movimiento de Caja Chica</p>
                </div>
                <button type="button" class="icon-btn" id="cc-rapida-cerrar" aria-label="Cerrar">
                    <svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg>
                </button>
            </div>
            <div class="cc-rapida-body" id="cc-rapida-body"></div>
            <div class="modal-actions cc-rapida-actions">
                <button type="button" class="btn btn-ghost" id="cc-rapida-ok">Cerrar</button>
                <button type="button" class="btn btn-soft" id="cc-rapida-ticket">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-impresora"></use></svg>
                    Imprimir ticket
                </button>
                <a class="btn btn-dark" id="cc-rapida-detalle" href="{{ route('caja-chica') }}">
                    Ver detalle completo
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-flecha-derecha"></use></svg>
                </a>
            </div>
        </div>
    </div>

    @include('caja-chica._ticket')

    {{-- Menú flotante de acciones por fila --}}
    <div class="cc-row-menu" id="cc-row-menu" role="menu" hidden></div>

    <button type="button" class="urgent-fab is-empty" id="cc-urgente" aria-label="Ver avisos urgentes">
        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-alerta"></use></svg>
        <span>URGENTE</span>
        <span class="urgent-count">0</span>
    </button>
@endsection

@section('scripts')
    <script type="application/json" id="datos-caja">{!! json_encode([
        'caja' => $caja,
        'usuario' => $usuario['nombre'],
        'movimientos' => $movimientos,
        'baseDetalle' => url('/caja-chica/movimiento'),
    ], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) !!}</script>
    <script src="{{ asset('js/caja-chica-ticket.js') }}?v={{ filemtime(public_path('js/caja-chica-ticket.js')) }}"></script>
    <script src="{{ asset('js/caja-chica.js') }}?v={{ filemtime(public_path('js/caja-chica.js')) }}"></script>
@endsection
