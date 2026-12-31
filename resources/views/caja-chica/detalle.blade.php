{{--
    Caja Chica · "Ver detalles" de una transacción (/caja-chica/movimiento/{id})

    La vista solo aporta la estructura; los valores se llenan en el cliente
    (public/js/caja-chica-detalle.js) a partir del JSON #datos-caja:
      - movimientoId : id recibido por URL (puede no existir → #cd-noencontrado)
      - movimientos  : movimientos demo como semilla
      - caja/usuario : datos compartidos del POS
      - baseDetalle  : URL base para construir enlaces de detalle
    El ticket se comparte con Caja Chica mediante el partial _ticket.
--}}
@extends('layouts.main')

@section('title', 'Transacción #' . $movimientoId)

@section('content')
    <div class="cd-page">
        <div class="cd-topbar">
            <nav class="cd-crumbs" aria-label="Ubicación">
                <a href="{{ route('caja-chica') }}">Caja Chica</a>
                <svg class="icon icon-xs" aria-hidden="true"><use href="#i-flecha-derecha"></use></svg>
                <span>Transacción <span id="cd-crumb-id">#{{ $movimientoId }}</span></span>
            </nav>
            <a class="cd-back" href="{{ route('caja-chica') }}">
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-flecha-izq"></use></svg>
                Volver
            </a>
        </div>

        <div class="cd-titlebar">
            <div class="cd-title-wrap">
                <h1 class="cd-title">Transacción <span class="cd-id" id="cd-id">#{{ $movimientoId }}</span></h1>
                <button type="button" class="cd-copy-id" id="cd-copiar-id" title="Copiar ID de la transacción">
                    <svg class="icon icon-xs" aria-hidden="true"><use href="#i-copiar"></use></svg>
                    Copiar ID
                </button>
                <span class="cd-tipo-pill" id="cd-tipo-pill" hidden></span>
            </div>
            <div class="cd-title-actions">
                <button type="button" class="btn btn-soft btn-sm" id="cd-ticket">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-impresora"></use></svg>
                    Imprimir ticket
                </button>
                <button type="button" class="btn btn-dark btn-sm" id="cd-estado-btn" hidden></button>
            </div>
        </div>

        {{-- Estado alternativo: el id de la URL no corresponde a ningún movimiento --}}
        <div class="cc-panel cd-empty" id="cd-noencontrado" hidden>
            <span class="cd-empty-ic" aria-hidden="true"><svg class="icon"><use href="#i-alerta"></use></svg></span>
            <h2>Movimiento no encontrado</h2>
            <p>No existe una transacción con el identificador <strong>#{{ $movimientoId }}</strong>. Puede haber sido eliminada o el enlace no es válido.</p>
            <a class="btn btn-dark" href="{{ route('caja-chica') }}">
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-flecha-izq"></use></svg>
                Volver a Caja Chica
            </a>
        </div>

        <div class="cd-contenido" id="cd-contenido">
            <section class="cd-summary" id="cd-summary" aria-label="Resumen de la transacción">
                <div class="cd-summary-monto">
                    <span>Monto Total</span>
                    <strong id="cd-monto">$0.00</strong>
                </div>
                <dl class="cd-summary-grid">
                    <div class="cd-summary-item">
                        <dt>Fecha</dt>
                        <dd>
                            <strong id="cd-fecha">—</strong>
                            <small id="cd-hora"></small>
                        </dd>
                    </div>
                    <div class="cd-summary-item">
                        <dt>Estado</dt>
                        <dd><span class="cc-estado" id="cd-estado"></span></dd>
                    </div>
                    <div class="cd-summary-item">
                        <dt>Categoría</dt>
                        <dd id="cd-categoria">—</dd>
                    </div>
                    <div class="cd-summary-item">
                        <dt>Crédito Fiscal</dt>
                        <dd id="cd-credito">—</dd>
                    </div>
                </dl>
            </section>

            <div class="cd-grid">
                <div class="cd-col">
                    <section class="cc-panel cd-card" aria-labelledby="cd-info-titulo">
                        <header class="cd-card-head">
                            <span class="cd-card-ic" aria-hidden="true"><svg class="icon icon-sm"><use href="#i-nota"></use></svg></span>
                            <h2 id="cd-info-titulo">Información General</h2>
                        </header>
                        <div class="cd-field">
                            <span class="cd-label">Descripción de la operación</span>
                            <p class="cd-value" id="cd-descripcion">—</p>
                        </div>
                        <div class="cd-field cd-field--last">
                            <span class="cd-label">Observaciones / notas adicionales</span>
                            <div class="cd-note" id="cd-observaciones">—</div>
                        </div>
                    </section>

                    <section class="cc-panel cd-card" aria-labelledby="cd-adjuntos-titulo">
                        <header class="cd-card-head">
                            <span class="cd-card-ic" aria-hidden="true"><svg class="icon icon-sm"><use href="#i-adjunto"></use></svg></span>
                            <h2 id="cd-adjuntos-titulo">Adjuntos y Comprobantes</h2>
                        </header>
                        <div class="cd-attach-grid">
                            <div class="cd-field">
                                <span class="cd-label">N° comprobante</span>
                                <p class="cd-comp" id="cd-comprobante">No registrado</p>
                            </div>
                            <div class="cd-field">
                                <span class="cd-label">Archivo adjunto</span>
                                <div class="cd-file" id="cd-adjunto">
                                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-adjunto"></use></svg>
                                    <span>Sin archivo adjunto</span>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>

                <div class="cd-col cd-col-side">
                    <section class="cc-panel cd-card" aria-labelledby="cd-participantes-titulo">
                        <header class="cd-card-head">
                            <span class="cd-card-ic" aria-hidden="true"><svg class="icon icon-sm"><use href="#i-usuarios"></use></svg></span>
                            <h2 id="cd-participantes-titulo">Participantes</h2>
                        </header>
                        <dl class="cd-rows">
                            <div><dt>Sucursal</dt><dd id="cd-sucursal">—</dd></div>
                            <div><dt>Usuario Responsable</dt><dd id="cd-usuario">—</dd></div>
                            <div><dt>Empleado (Vale)</dt><dd id="cd-empleado">—</dd></div>
                            <div><dt>Proveedor</dt><dd id="cd-proveedor">—</dd></div>
                            <div><dt>Aprobado Por</dt><dd id="cd-aprobado-por">—</dd></div>
                        </dl>
                    </section>

                    <section class="cc-panel cd-card" aria-labelledby="cd-sistema-titulo">
                        <header class="cd-card-head">
                            <span class="cd-card-ic" aria-hidden="true"><svg class="icon icon-sm"><use href="#i-config"></use></svg></span>
                            <h2 id="cd-sistema-titulo">Datos del Sistema</h2>
                        </header>
                        <dl class="cd-rows">
                            <div><dt>ID Transacción</dt><dd id="cd-id-sys">—</dd></div>
                            <div><dt>Creado el</dt><dd id="cd-creado">—</dd></div>
                            <div><dt>Aprobado el</dt><dd id="cd-aprobado-el">—</dd></div>
                            <div><dt>Forma de pago</dt><dd id="cd-forma-pago">—</dd></div>
                            <div><dt>Pago a</dt><dd id="cd-pago-a">N/A</dd></div>
                        </dl>
                    </section>
                </div>
            </div>
        </div>
    </div>
@endsection

@section('modals')
    {{-- Modal de ticket + contenedor #cc-print-root para @media print --}}
    @include('caja-chica._ticket')
@endsection

@section('scripts')
    {{-- JSON con datos iniciales (se usa json_encode con flags HEX para evitar romper el HTML) --}}
    <script type="application/json" id="datos-caja">{!! json_encode([
        'movimientoId' => (string) $movimientoId,
        'movimientos' => $movimientos,
        'caja' => $caja,
        'usuario' => $usuario['nombre'],
        'baseDetalle' => url('/caja-chica/movimiento'),
        'volver' => route('caja-chica'),
    ], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) !!}</script>
    <script src="{{ asset('js/caja-chica-ticket.js') }}?v={{ filemtime(public_path('js/caja-chica-ticket.js')) }}"></script>
    <script src="{{ asset('js/caja-chica-detalle.js') }}?v={{ filemtime(public_path('js/caja-chica-detalle.js')) }}"></script>
@endsection
