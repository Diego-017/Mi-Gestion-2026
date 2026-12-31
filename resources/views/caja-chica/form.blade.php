{{--
    Caja Chica · Nuevo Ingreso / Nuevo Egreso a Caja a pantalla completa
    Rutas: /caja-chica/ingreso y /caja-chica/egreso
    Controlador: CajaChicaController@form($tipo = entrada | salida)
    JS: public/js/caja-chica-form.js + public/js/caja-chica-ticket.js
--}}
@extends('layouts.main')

@php
    $esEntrada = $tipo !== 'salida';
    $montosRapidos = [5, 10, 20, 50, 100, 200];
@endphp

@section('title', $esEntrada ? 'Nuevo Ingreso a Caja' : 'Nuevo Egreso de Caja')

@section('content')
    <div class="cc-mov-dialog cc-mov-page {{ $esEntrada ? 'is-ingreso' : 'is-egreso' }}" id="cc-mov-dialog">
        <div class="cc-mov-hero">
            <div class="cc-mov-hero-top">
                <a class="cc-mov-back" href="{{ route('caja-chica') }}" id="cc-mov-volver">
                    <svg class="icon icon-xs" aria-hidden="true"><use href="#i-flecha-izq"></use></svg>
                    Volver a Caja Chica
                </a>
            </div>
            <div class="cc-mov-hero-main">
                <span class="cc-mov-hero-ic" aria-hidden="true">
                    <svg class="icon"><use href="{{ $esEntrada ? '#i-entrada-circulo' : '#i-salida-circulo' }}" id="cc-mov-hero-use"></use></svg>
                </span>
                <div class="cc-mov-hero-text">
                    <div class="cc-mov-hero-title">
                        <h1 id="cc-modal-titulo">{{ $esEntrada ? 'Nuevo Ingreso a Caja' : 'Nuevo Egreso de Caja' }}</h1>
                        <span class="cc-mov-hero-pill" id="cc-mov-pill">{{ $esEntrada ? 'Entrada de dinero' : 'Salida de dinero' }}</span>
                    </div>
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

        <form id="cc-form-mov" novalidate>
            <input type="hidden" id="cc-mov-tipo" value="{{ $tipo }}">
            <input type="hidden" id="cc-mov-pago" value="N/A">

            <div class="cc-mov-card">
                <div class="cc-mov-row2">
                    <div class="cc-mov-field">
                        <div class="cc-mov-field-head">
                            <label for="cc-mov-monto">
                                {{ $esEntrada ? '1. Monto' : '1. Monto a sacar' }} <em>*</em>
                            </label>
                            <span class="cc-monto-count-tag">
                                <svg class="icon icon-xs" aria-hidden="true"><use href="#i-calculadora"></use></svg>
                                Contar billetes
                            </span>
                        </div>
                        <div class="cc-monto-wrap">
                            <span aria-hidden="true">$</span>
                            <input type="number" id="cc-mov-monto" min="0.01" step="0.01" inputmode="decimal" placeholder="0.00" required>
                        </div>
                        <div class="cc-monto-tools">
                            @foreach($montosRapidos as $valor)
                                <button type="button" class="cc-chip" data-cc-suma="{{ $valor }}">
                                    {{ $esEntrada ? '+' : '-' }}${{ $valor }}
                                </button>
                            @endforeach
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
                        <span class="cc-mov-label">{{ $esEntrada ? 'Forma de ingreso' : 'Forma de pago' }}</span>
                        <div class="cc-mov-toggle" role="group" aria-label="{{ $esEntrada ? 'Forma de ingreso' : 'Forma de pago' }}">
                            <button type="button" class="is-active" data-cc-forma="Efectivo">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-billete"></use></svg>
                                {{ $esEntrada ? 'Efectivo físico' : 'Efectivo de caja' }}
                            </button>
                            <button type="button" data-cc-forma="Transferencia">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-finanzas"></use></svg>
                                Transferencia
                            </button>
                        </div>
                    </div>

                    <div class="cc-mov-field">
                        <label for="cc-mov-caja">{{ $esEntrada ? 'Caja destino' : 'Caja origen' }}</label>
                        <select id="cc-mov-caja">
                            <option>{{ $caja['nombre'] }} · ${{ number_format($caja['efectivo_esperado'], 2) }} ({{ $caja['abierta'] ? 'abierta' : 'cerrada' }})</option>
                        </select>
                    </div>
                </div>

                <div class="cc-mov-row2">
                    <div class="cc-mov-field">
                        <div class="cc-mov-field-head">
                            <label for="cc-mov-comprobante">{{ $esEntrada ? '3. N.° Comprobante' : '3. N.° Comprobante / DTE' }}</label>
                            <div class="cc-mov-checks">
                                <button type="button" class="cc-link-toggle is-active" id="cc-mov-autogen-btn" aria-pressed="true">Autogenerar</button>
                                <input type="checkbox" id="cc-mov-autogen" checked hidden>
                                <label><input type="checkbox" id="cc-mov-sincomp"> Sin comprobante</label>
                            </div>
                        </div>
                        <input type="text" id="cc-mov-comprobante" maxlength="40" placeholder="{{ $esEntrada ? 'Ej. REC-0042 o folio DTE' : 'Ej. DTE-03-... o REC-0891' }}">
                    </div>

                    <div class="cc-mov-field">
                        <label for="cc-mov-fecha">Fecha</label>
                        <input type="date" id="cc-mov-fecha" value="{{ now()->format('Y-m-d') }}">
                    </div>
                </div>

                <div class="cc-mov-field">
                    <label for="cc-mov-descripcion">4. Descripción del {{ $esEntrada ? 'ingreso' : 'egreso' }} <em>*</em></label>
                    <input type="text" id="cc-mov-descripcion" maxlength="140" placeholder="{{ $esEntrada ? 'Ej. Fondo inicial de caja, turno mañana...' : 'Ej. Pago de factura #1248 o pedido semanal...' }}" required>
                </div>

                <div class="cc-mov-switches-bar" id="cc-mov-extras">
                    <div class="cc-mov-box" id="cc-box-proveedor">
                        <div class="cc-mov-box-head">
                            <button type="button" class="switch cc-mov-switch" id="cc-mov-sw-proveedor" role="switch" aria-checked="false" aria-label="Proveedor">
                                <span class="switch-knob"></span>
                            </button>
                            <span class="cc-mov-box-label">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-proveedores"></use></svg>
                                <span id="cc-sw-prov-txt">{{ $esEntrada ? 'Devolución de Proveedor (F4)' : 'Es de un Proveedor (F4)' }}</span>
                            </span>
                        </div>
                        <div class="cc-mov-box-body" id="cc-wrap-proveedor" hidden>
                            <select id="cc-mov-proveedor" aria-label="Proveedor" hidden></select>
                            <div class="cc-sselect" id="cc-ss-proveedor"></div>
                        </div>
                    </div>

                    <div class="cc-mov-box" id="cc-box-empleado">
                        <div class="cc-mov-box-head">
                            <button type="button" class="switch cc-mov-switch" id="cc-mov-sw-empleado" role="switch" aria-checked="false" aria-label="Empleado">
                                <span class="switch-knob"></span>
                            </button>
                            <span class="cc-mov-box-label">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-usuario"></use></svg>
                                <span id="cc-sw-emp-txt">{{ $esEntrada ? 'Reintegro / Vale de Empleado (F8)' : 'Vale de Empleado (F8)' }}</span>
                            </span>
                        </div>
                        <div class="cc-mov-box-body" id="cc-wrap-empleado" hidden>
                            <select id="cc-mov-empleado" aria-label="Empleado" hidden></select>
                            <div class="cc-sselect" id="cc-ss-empleado"></div>
                        </div>
                    </div>
                </div>

                <div class="cc-mov-field">
                    <span class="cc-mov-label">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-adjunto"></use></svg>
                        Foto / Comprobante (opcional — soporta Ctrl+V)
                    </span>
                    <label class="cc-drop" for="cc-mov-adjunto" id="cc-mov-drop">
                        <span class="cc-drop-txt" id="cc-mov-adjunto-txt">
                            {{ $esEntrada ? 'Haz clic para subir imagen/PDF o pega una captura con Ctrl+V' : 'Haz clic para subir factura/recibo o pega una captura con Ctrl+V' }}
                        </span>
                        <span class="cc-drop-btn">Examinar</span>
                    </label>
                    <input type="file" id="cc-mov-adjunto" accept="image/*,application/pdf" hidden>
                </div>

                <div class="cc-mov-field">
                    <label for="cc-mov-obs">Observaciones (opcional)</label>
                    <textarea id="cc-mov-obs" rows="2" maxlength="240" placeholder="Notas adicionales para auditoría o relevo de turno..."></textarea>
                </div>

                <p class="form-error" id="cc-mov-error" hidden>Completa la categoría, el monto y la descripción.</p>
            </div>

            <div class="cc-mov-footer-grid">
                <div class="cc-mov-impact">
                    <div class="cc-mov-impact-head">
                        <span>Impacto en vivo en caja</span>
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-caja"></use></svg>
                    </div>
                    <div class="cc-mov-impact-row">
                        <div class="cc-mov-impact-saldo">
                            <span>Saldo actual ({{ $caja['nombre'] }})</span>
                            <strong id="cc-impact-saldo">${{ number_format($caja['efectivo_esperado'], 2) }}</strong>
                        </div>
                        <div class="cc-mov-impact-delta" id="cc-impact-delta-box">
                            <span id="cc-impact-delta-label">{{ $esEntrada ? 'Ingreso efectivo' : 'Salida efectivo' }}</span>
                            <strong id="cc-impact-delta">{{ $esEntrada ? '+$0.00' : '-$0.00' }}</strong>
                        </div>
                    </div>
                    <div class="cc-mov-impact-nuevo">
                        <span>{{ $esEntrada ? 'Nuevo efectivo esperado' : 'Efectivo restante esperado' }}</span>
                        <strong id="cc-impact-nuevo">${{ number_format($caja['efectivo_esperado'], 2) }}</strong>
                    </div>
                </div>

                <div class="cc-mov-footer-right">
                    <div class="cc-mov-notice is-ok" id="cc-mov-notice">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check"></use></svg>
                        <div>
                            <strong id="cc-mov-notice-title">{{ $esEntrada ? 'Registro directo autorizado' : 'Salida dentro del límite permitido' }}</strong>
                            <span id="cc-mov-notice-txt">{{ $esEntrada ? 'Operación dentro del límite normal (< $200.00).' : 'Operación autorizada sin visto bueno extra (< $100.00).' }}</span>
                        </div>
                    </div>

                    <div class="cc-mov-bottom-card">
                        <div class="cc-mov-summary-row {{ $esEntrada ? 'is-3col' : 'is-4col' }}">
                            <div><span>Categoría</span><b id="cc-sum-categoria">—</b></div>
                            @if(!$esEntrada)
                                <div><span>Beneficiario</span><b id="cc-sum-beneficiario">General</b></div>
                            @endif
                            <div><span>Comprobante</span><b id="cc-sum-comprobante">Auto al guardar</b></div>
                            <div><span>Operador</span><b id="cc-sum-operador">{{ $usuario['nombre'] }}</b></div>
                        </div>

                        <div class="cc-mov-actions-row">
                            <button type="submit" class="btn cc-mov-btn-main" id="cc-mov-guardar">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check"></use></svg>
                                <span id="cc-mov-guardar-txt">{{ $esEntrada ? 'Guardar ingreso (F10)' : 'Guardar egreso (F10)' }}</span>
                            </button>
                            <button type="button" class="btn cc-mov-btn-soft" id="cc-mov-otro">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-mas"></use></svg>
                                Guardar y registrar otro
                            </button>
                            <button type="button" class="btn cc-mov-btn-soft" id="cc-mov-imprimir">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-impresora"></use></svg>
                                {{ $esEntrada ? 'Guardar e imprimir recibo' : 'Guardar e imprimir vale' }}
                            </button>
                            <button type="button" class="cc-mov-cancel" id="cc-mov-cancelar">Cancelar (Esc)</button>
                        </div>
                    </div>
                </div>
            </div>
        </form>
    </div>
@endsection

@section('modals')
    {{-- Modal de ticket compartido con Caja Chica y el detalle --}}
    @include('caja-chica._ticket')
@endsection

@section('scripts')
    <script type="application/json" id="datos-caja">{!! json_encode([
        'caja' => $caja,
        'usuario' => $usuario['nombre'],
        'tipo' => $tipo,
        'movimientos' => $movimientos,
        'volver' => route('caja-chica'),
        'rutas' => [
            'ingreso' => route('caja-chica.ingreso'),
            'egreso' => route('caja-chica.egreso'),
        ],
    ], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) !!}</script>
    <script src="{{ asset('js/caja-chica-ticket.js') }}?v={{ filemtime(public_path('js/caja-chica-ticket.js')) }}"></script>
    <script src="{{ asset('js/caja-chica-form.js') }}?v={{ filemtime(public_path('js/caja-chica-form.js')) }}"></script>
@endsection
