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
    {{-- Nuevo ingreso / egreso de caja (optimizado según referencias) --}}
    <div class="modal-backdrop cc-mov-backdrop" id="cc-modal-mov" hidden>
        <div class="cc-mov-dialog is-ingreso" id="cc-mov-dialog" role="dialog" aria-modal="true" aria-labelledby="cc-modal-titulo">
            <div class="cc-mov-hero">
                <div class="cc-mov-hero-top">
                    <button type="button" class="cc-mov-back" id="cc-mov-volver">
                        <svg class="icon icon-xs" aria-hidden="true"><use href="#i-flecha-izq"></use></svg>
                        Volver a Caja Chica
                    </button>
                    <span class="cc-mov-hero-pill" id="cc-mov-pill">Entrada de dinero</span>
                </div>
                <div class="cc-mov-hero-main">
                    <span class="cc-mov-hero-ic" aria-hidden="true">
                        <svg class="icon"><use href="#i-entrada-circulo" id="cc-mov-hero-use"></use></svg>
                    </span>
                    <div class="cc-mov-hero-text">
                        <h2 id="cc-modal-titulo">Nuevo Ingreso a Caja</h2>
                        <p id="cc-modal-sub">{{ $caja['nombre'] }} · {{ $caja['sucursal'] }} · Registra fondos de apertura, sencillo, reintegros o devoluciones.</p>
                    </div>
                    <div class="cc-mov-keys" aria-hidden="true">
                        <span><kbd>F2</kbd> Categoría</span>
                        <span><kbd>F4</kbd> Proveedor</span>
                        <span><kbd>F8</kbd> Empleado</span>
                        <span><kbd>F10</kbd> Guardar</span>
                        <span><kbd>Esc</kbd> Volver</span>
                    </div>
                </div>
            </div>

            <div class="cc-mov-templates" id="cc-mov-templates">
                <span class="cc-mov-tpl-label">
                    <svg class="icon icon-xs" aria-hidden="true"><use href="#i-rayo"></use></svg>
                    Plantillas rápidas:
                </span>
                <button type="button" class="cc-tpl" data-cc-tpl="apertura">Apertura $100</button>
                <button type="button" class="cc-tpl" data-cc-tpl="sencillo">Sencillo $20</button>
                <button type="button" class="cc-tpl" data-cc-tpl="fondo">Fondo extra $50</button>
                <button type="button" class="cc-tpl" data-cc-tpl="reintegro">Reintegro empleado</button>
                <button type="button" class="cc-tpl" data-cc-tpl="devolucion">Devolución proveedor</button>
            </div>

            <form id="cc-form-mov" novalidate>
                <input type="hidden" id="cc-mov-tipo" value="entrada">
                <input type="hidden" id="cc-mov-pago" value="N/A">
                <div class="cc-mov-grid">
                    <div class="cc-mov-main">
                        <div class="cc-mov-card">
                            <div class="cc-mov-row2">
                                <div class="cc-mov-field">
                                    <label for="cc-mov-monto">1. Monto <em>*</em></label>
                                    <div class="cc-monto-wrap">
                                        <span aria-hidden="true">$</span>
                                        <input type="number" id="cc-mov-monto" min="0.01" step="0.01" inputmode="decimal" placeholder="0.00" required>
                                    </div>
                                    <div class="cc-monto-tools">
                                        <span>Contar billetes</span>
                                        <button type="button" class="cc-chip" data-cc-suma="5">+$5</button>
                                        <button type="button" class="cc-chip" data-cc-suma="10">+$10</button>
                                        <button type="button" class="cc-chip" data-cc-suma="20">+$20</button>
                                        <button type="button" class="cc-chip" data-cc-suma="50">+$50</button>
                                        <button type="button" class="cc-chip" data-cc-suma="100">+$100</button>
                                        <button type="button" class="cc-chip" data-cc-suma="200">+$200</button>
                                    </div>
                                </div>
                                <div class="cc-mov-field">
                                    <label for="cc-mov-categoria">2. Categoría (F2) <em>*</em></label>
                                    <select id="cc-mov-categoria" required></select>
                                    <p class="cc-cat-hint" id="cc-cat-hint">Selecciona una categoría para ver su descripción.</p>
                                </div>
                            </div>

                            <div class="cc-mov-row2">
                                <div class="cc-mov-field" id="cc-mov-forma-wrap">
                                    <span class="cc-mov-label">Forma de ingreso</span>
                                    <div class="cc-mov-toggle" role="group" aria-label="Forma de ingreso">
                                        <button type="button" class="is-active" data-cc-forma="Efectivo">
                                            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-billete"></use></svg>
                                            Efectivo
                                        </button>
                                        <button type="button" data-cc-forma="Transferencia">
                                            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-finanzas"></use></svg>
                                            Transferencia
                                        </button>
                                    </div>
                                </div>
                                <div class="cc-mov-field">
                                    <label for="cc-mov-caja">Caja destino</label>
                                    <select id="cc-mov-caja">
                                        <option>{{ $caja['nombre'] }} · ${{ number_format($caja['efectivo_esperado'], 2) }} ({{ $caja['abierta'] ? 'abierta' : 'cerrada' }})</option>
                                    </select>
                                </div>
                            </div>

                            <div class="cc-mov-row2">
                                <div class="cc-mov-field">
                                    <label for="cc-mov-comprobante">3. N° Comprobante</label>
                                    <input type="text" id="cc-mov-comprobante" maxlength="40" placeholder="Ej. REC-0042 o folio DTE">
                                    <div class="cc-mov-checks">
                                        <label><input type="checkbox" id="cc-mov-autogen" checked> Autogenerar</label>
                                        <label><input type="checkbox" id="cc-mov-sincomp"> Sin comprobante</label>
                                    </div>
                                </div>
                                <div class="cc-mov-field">
                                    <label for="cc-mov-fecha">Fecha</label>
                                    <input type="date" id="cc-mov-fecha" value="{{ now()->format('Y-m-d') }}">
                                </div>
                            </div>

                            <div class="cc-mov-field">
                                <label for="cc-mov-descripcion">4. Descripción del ingreso <em>*</em></label>
                                <input type="text" id="cc-mov-descripcion" maxlength="140" placeholder="Ej. Fondo inicial de caja, turno mañana..." required>
                            </div>

                            <div class="cc-mov-row2" id="cc-mov-extras">
                                <div class="cc-mov-box">
                                    <div class="cc-mov-box-head">
                                        <span class="cc-mov-box-label">
                                            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-proveedores"></use></svg>
                                            <span id="cc-sw-prov-txt">Devolución de Proveedor (F4)</span>
                                        </span>
                                        <button type="button" class="switch cc-mov-switch" id="cc-mov-sw-proveedor" role="switch" aria-checked="false" aria-label="Devolución de proveedor">
                                            <span class="switch-knob"></span>
                                        </button>
                                    </div>
                                    <select id="cc-mov-proveedor" aria-label="Proveedor" hidden></select>
                                </div>
                                <div class="cc-mov-box">
                                    <div class="cc-mov-box-head">
                                        <span class="cc-mov-box-label">
                                            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-usuario"></use></svg>
                                            <span id="cc-sw-emp-txt">Reintegro / Vale de Empleado (F8)</span>
                                        </span>
                                        <button type="button" class="switch cc-mov-switch" id="cc-mov-sw-empleado" role="switch" aria-checked="false" aria-label="Reintegro o vale de empleado">
                                            <span class="switch-knob"></span>
                                        </button>
                                    </div>
                                    <select id="cc-mov-empleado" aria-label="Empleado" hidden></select>
                                </div>
                            </div>

                            <div class="cc-mov-row2">
                                <div class="cc-mov-field" id="cc-mov-pago-wrap" hidden>
                                    <label for="cc-mov-pago-texto">Pago a</label>
                                    <input type="text" id="cc-mov-pago-texto" maxlength="40" placeholder="Nombre o N/A">
                                </div>
                                <div class="cc-mov-field" id="cc-mov-obs-wrap">
                                    <label for="cc-mov-obs">Observaciones (opcional)</label>
                                    <textarea id="cc-mov-obs" rows="2" maxlength="240" placeholder="Notas adicionales para auditoría o relevo de turno..."></textarea>
                                </div>
                            </div>

                            <div class="cc-mov-field">
                                <span class="cc-mov-label">
                                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-adjunto"></use></svg>
                                    Foto / Comprobante (opcional) — soporta Ctrl+V
                                </span>
                                <label class="cc-drop" for="cc-mov-adjunto" id="cc-mov-drop">
                                    <span class="cc-drop-ic" aria-hidden="true"><svg class="icon icon-sm"><use href="#i-subir"></use></svg></span>
                                    <span class="cc-drop-txt" id="cc-mov-adjunto-txt">Haz clic para subir imagen/PDF o pega una captura con Ctrl+V</span>
                                    <span class="cc-drop-btn">Examinar</span>
                                </label>
                                <input type="file" id="cc-mov-adjunto" accept="image/*,application/pdf" hidden>
                            </div>

                            <p class="form-error" id="cc-mov-error" hidden>Completa la categoría, el monto y la descripción.</p>
                        </div>
                    </div>

                    <aside class="cc-mov-side">
                        <div class="cc-mov-impact">
                            <div class="cc-mov-impact-head">
                                <span>Impacto en vivo en caja</span>
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-caja"></use></svg>
                            </div>
                            <div class="cc-mov-impact-saldo">
                                <span>Saldo actual ({{ $caja['nombre'] }})</span>
                                <strong id="cc-impact-saldo">${{ number_format($caja['efectivo_esperado'], 2) }}</strong>
                            </div>
                            <div class="cc-mov-impact-delta" id="cc-impact-delta-box">
                                <span id="cc-impact-delta-label">Ingreso en efectivo</span>
                                <strong id="cc-impact-delta">+$0.00</strong>
                            </div>
                            <div class="cc-mov-impact-nuevo">
                                <span>Nuevo efectivo esperado</span>
                                <strong id="cc-impact-nuevo">${{ number_format($caja['efectivo_esperado'], 2) }}</strong>
                            </div>
                        </div>

                        <div class="cc-mov-notice" id="cc-mov-notice">
                            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-escudo"></use></svg>
                            <div>
                                <strong>Requiere aprobación de supervisor</strong>
                                <span id="cc-mov-notice-txt">Montos iguales o mayores a $200.00 quedan pendientes de visto bueno.</span>
                            </div>
                        </div>

                        <div class="cc-mov-summary">
                            <div><span>Categoría</span><b id="cc-sum-categoria">—</b></div>
                            <div><span>Comprobante</span><b id="cc-sum-comprobante">Auto al guardar</b></div>
                            <div><span>Operador</span><b id="cc-sum-operador">{{ $usuario['nombre'] }}</b></div>
                        </div>

                        <div class="cc-mov-side-actions">
                            <button type="submit" class="btn cc-mov-btn-main" id="cc-mov-guardar">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check"></use></svg>
                                <span id="cc-mov-guardar-txt">Guardar ingreso (F10)</span>
                            </button>
                            <button type="button" class="btn cc-mov-btn-soft" id="cc-mov-otro">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-mas"></use></svg>
                                Guardar y registrar otro
                            </button>
                            <button type="button" class="btn cc-mov-btn-soft" id="cc-mov-imprimir">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-impresora"></use></svg>
                                Guardar e imprimir recibo
                            </button>
                            <button type="button" class="cc-mov-cancel" id="cc-mov-cancelar">Cancelar (Esc)</button>
                        </div>
                    </aside>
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
