{{--
    Panel de inicio del POS (InicioController@index)
    Secciones: cabecera con fecha/reloj, caja del turno, acciones rápidas,
    tareas del turno (con pestaña de recargas), notas y atajos.
    La interactividad está en public/js/app.js.
--}}
@extends('layouts.main')

@section('title', 'Inicio')

@section('content')
    <div class="page-head">
        <div>
            <p class="page-meta">
                <span class="meta-item">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-calendario"></use></svg>
                    {{ $fecha }}
                </span>
                <span class="meta-sep">·</span>
                <span class="meta-item">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-reloj"></use></svg>
                    <span id="reloj-digital">{{ now()->format('H:i:s') }}</span>
                </span>
                <span class="meta-sep">·</span>
                <span class="meta-item meta-org">Centro Operativo</span>
            </p>
            <h1 class="page-title">{{ $saludo }}, {{ $usuario['nombre'] }}</h1>
        </div>
        <div class="page-actions">
            <button type="button" class="btn btn-ghost" data-proximamente="Resumen del turno">
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-portapapeles"></use></svg>
                Resumen del turno
            </button>
            <button type="button" class="btn btn-dark" data-abrir-nota>
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-mas"></use></svg>
                Nueva nota
            </button>
        </div>
    </div>

    <div class="dash-grid">
        {{-- Caja del turno --}}
        <article class="cash-card" aria-label="Estado de la caja del turno">
            <div class="cash-top">
                <span class="cash-name">{{ $caja['nombre'] }}</span>
                @if($caja['abierta'])
                    <span class="badge-open"><i></i>Abierta</span>
                @else
                    <span class="badge-closed"><i></i>Cerrada</span>
                @endif
            </div>

            <div class="cash-body">
                <p class="cash-label">Efectivo esperado en caja</p>
                <p class="cash-amount">${{ number_format($caja['efectivo_esperado'], 2) }}</p>
                <p class="cash-meta">Abierta hoy · {{ $caja['abierta_desde'] }}</p>
            </div>

            <div class="cash-stats">
                <div class="cash-stat">
                    <span class="stat-label">Ventas ({{ $caja['ventas_count'] }})</span>
                    <strong class="stat-value">${{ number_format($caja['ventas_total'], 2) }}</strong>
                </div>
                <div class="cash-stat">
                    <span class="stat-label">Entradas</span>
                    <strong class="stat-value stat-in">+${{ number_format($caja['entradas'], 2) }}</strong>
                </div>
                <div class="cash-stat">
                    <span class="stat-label">Salidas</span>
                    <strong class="stat-value stat-out">-${{ number_format($caja['salidas'], 2) }}</strong>
                </div>
            </div>

            <div class="cash-actions">
                <button type="button" class="btn btn-white" data-proximamente="Atender cliente (F2)">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-carrito"></use></svg>
                    Atender cliente · F2
                </button>
                <button type="button" class="btn btn-on-dark" data-proximamente="Ver corte (F4)">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-recibo"></use></svg>
                    Ver corte · F4
                </button>
            </div>
        </article>

        {{-- Acciones rápidas --}}
        <div class="quick-grid" role="group" aria-label="Acciones rápidas">
            @foreach($acciones as $accion)
                <button type="button" class="quick-tile" data-accion="{{ $accion['clave'] }}"
                        @if(in_array($accion['atajo'], ['F3', 'F6'], true)) data-atajo="{{ $accion['atajo'] }}" @endif>
                    <span class="tile-top">
                        <span class="tone-chip tone-{{ $accion['tono'] }}">
                            <svg class="icon" aria-hidden="true"><use href="#i-{{ $accion['icono'] }}"></use></svg>
                        </span>
                        @if(!empty($accion['atajo']))
                            <kbd class="tile-kbd">{{ $accion['atajo'] }}</kbd>
                        @endif
                    </span>
                    <span class="tile-title">{{ $accion['titulo'] }}</span>
                    <span class="tile-desc">{{ $accion['descripcion'] }}</span>
                </button>
            @endforeach
        </div>

        {{-- Tareas del turno --}}
        <section class="panel tasks-card" aria-labelledby="titulo-tareas">
            <div class="panel-head">
                <h2 class="panel-title" id="titulo-tareas">
                    ¿Qué debe hacer hoy?
                    <span class="panel-count">({{ $tareasResumen['listas'] }}/{{ $tareasResumen['total'] }})</span>
                </h2>
                <div class="inline-tabs" role="tablist" aria-label="Vista de tareas">
                    <button type="button" class="inline-tab is-active" role="tab" aria-selected="true" id="tab-cronologia"
                            aria-controls="panel-cronologia" data-tab-tareas="cronologia">Cronología del turno</button>
                    <button type="button" class="inline-tab" role="tab" aria-selected="false" id="tab-recargas"
                            aria-controls="panel-recargas" data-tab-tareas="recargas">Recargas</button>
                </div>
                <button type="button" class="btn btn-soft btn-sm panel-head-action" data-proximamente="Nueva tarea">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-mas"></use></svg>
                    Tarea
                </button>
            </div>

            <div class="progress-row">
                <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"
                     aria-valuenow="{{ $tareasResumen['porcentaje'] }}" aria-label="Avance de las tareas del turno">
                    <span style="width: {{ $tareasResumen['porcentaje'] }}%"></span>
                </div>
                <span class="progress-pct">{{ $tareasResumen['porcentaje'] }}%</span>
            </div>

            <div id="panel-cronologia" role="tabpanel" aria-labelledby="tab-cronologia">
                <div class="task-filters" role="group" aria-label="Filtrar tareas">
                    <button type="button" class="filter-btn is-active" data-filtro-tareas="todas" aria-pressed="true">Todas</button>
                    <button type="button" class="filter-btn" data-filtro-tareas="pendiente" aria-pressed="false">Pendientes ({{ $tareasResumen['pendientes'] }})</button>
                    <button type="button" class="filter-btn" data-filtro-tareas="lista" aria-pressed="false">Listas ({{ $tareasResumen['listas'] }})</button>
                </div>

                <div class="task-list" id="lista-tareas">
                    @foreach($tareas as $tarea)
                        <article class="task-item" data-estado="{{ $tarea['lista'] ? 'lista' : 'pendiente' }}">
                            <div class="task-main">
                                <div class="task-head">
                                    <h3 class="task-title">{{ $tarea['titulo'] }}</h3>
                                    <span class="task-estado task-estado--{{ $tarea['estado'] }}"><i></i>{{ $tarea['estado_label'] }}</span>
                                    <span class="task-dot" aria-hidden="true">·</span>
                                    <span class="task-modulo">{{ $tarea['modulo'] }}</span>
                                </div>
                                <p class="task-desc">{{ $tarea['descripcion'] }}</p>
                            </div>
                            <button type="button" class="btn btn-soft btn-sm task-btn" data-proximamente="{{ $tarea['accion'] }}">{{ $tarea['accion'] }}</button>
                        </article>
                    @endforeach
                    <p class="task-empty" id="tareas-vacio" hidden>No hay tareas en este filtro.</p>
                </div>
            </div>

            <div id="panel-recargas" role="tabpanel" aria-labelledby="tab-recargas" hidden>
                <div class="recargas-head">
                    <div>
                        <h3 class="recargas-title">Cuadratura de saldos de recargas</h3>
                        <p class="recargas-note">{{ $recargas['pendiente'] }}</p>
                    </div>
                    <span class="pill {{ $recargas['cuadrada'] ? 'pill-ok' : 'pill-warn' }}">
                        {{ $recargas['cuadrada'] ? 'Cuadrada' : 'Con descuadre' }}
                    </span>
                </div>

                <div class="rec-table" role="table" aria-label="Saldos de recargas por teléfono">
                    <div class="rec-row rec-row-head" role="row">
                        <span role="columnheader">Teléfono</span>
                        <span role="columnheader">Sistema</span>
                        <span role="columnheader">Real</span>
                        <span role="columnheader">Diferencia</span>
                    </div>
                    @foreach($recargas['lineas'] as $linea)
                        @php $dif = round($linea['real'] - $linea['sistema'], 2); @endphp
                        <div class="rec-row" role="row">
                            <span class="rec-phone" role="cell">
                                <strong>{{ $linea['operador'] }}</strong>
                                <small>{{ $linea['telefono'] }}</small>
                            </span>
                            <span role="cell" data-label="Sistema">${{ number_format($linea['sistema'], 2) }}</span>
                            <span role="cell" data-label="Real">${{ number_format($linea['real'], 2) }}</span>
                            <span role="cell" data-label="Diferencia" class="{{ abs($dif) < 0.005 ? 'rec-ok' : 'rec-warn' }}">
                                {{ $dif > 0 ? '+' : ($dif < 0 ? '-' : '') }}${{ number_format(abs($dif), 2) }}
                            </span>
                        </div>
                    @endforeach
                    <div class="rec-row rec-row-total" role="row">
                        <span role="cell">Total</span>
                        <span role="cell" data-label="Sistema">${{ number_format($recargas['total_sistema'], 2) }}</span>
                        <span role="cell" data-label="Real">${{ number_format($recargas['total_real'], 2) }}</span>
                        <span role="cell" data-label="Diferencia" class="{{ $recargas['cuadrada'] ? 'rec-ok' : 'rec-warn' }}">
                            {{ $recargas['diferencia'] > 0 ? '+' : ($recargas['diferencia'] < 0 ? '-' : '') }}${{ number_format(abs($recargas['diferencia']), 2) }}
                        </span>
                    </div>
                </div>

                <div class="recargas-foot">
                    <button type="button" class="btn btn-soft btn-sm" data-proximamente="Registrar saldo real">
                        Registrar saldo real
                    </button>
                </div>
            </div>
        </section>

        {{-- Notas --}}
        <section class="panel notes-card" aria-labelledby="titulo-notas">
            <div class="panel-head">
                <h2 class="panel-title" id="titulo-notas">
                    <span class="title-icon" aria-hidden="true">
                        <svg class="icon icon-sm"><use href="#i-nota"></use></svg>
                    </span>
                    Mis Últimas Notas
                    <span class="chip chip-soft" id="notas-count">0</span>
                </h2>
                <button type="button" class="btn btn-soft btn-sm panel-head-action" data-abrir-nota>
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-mas"></use></svg>
                    Nota
                </button>
            </div>

            <div class="notes-tools">
                <label class="search-field">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-search"></use></svg>
                    <input type="search" id="notas-buscar" placeholder="Buscar notas por título, sucursal..." aria-label="Buscar notas" autocomplete="off">
                </label>
                <div class="inline-tabs note-tabs" role="tablist" aria-label="Filtrar notas">
                    <button type="button" class="inline-tab is-active" role="tab" aria-selected="true" data-filtro-notas="todas">Todas</button>
                    <button type="button" class="inline-tab" role="tab" aria-selected="false" data-filtro-notas="urgente">Urgentes</button>
                    <button type="button" class="inline-tab" role="tab" aria-selected="false" data-filtro-notas="importante">Importantes</button>
                </div>
            </div>

            <div class="notes-body">
                <div class="notes-empty" id="notas-vacio">
                    <span class="empty-icon" aria-hidden="true">
                        <svg class="icon"><use href="#i-nota"></use></svg>
                    </span>
                    <h3>No tienes notas recientes</h3>
                    <p>Anota pendientes o avisos para el siguiente turno.</p>
                    <button type="button" class="btn btn-dark btn-sm" data-abrir-nota>
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-mas"></use></svg>
                        Crear nueva nota
                    </button>
                </div>
                <ul class="notes-list" id="notas-lista" hidden></ul>
                <p class="notes-filter-empty" id="notas-sin-resultados" hidden>No hay notas que coincidan con este filtro.</p>
            </div>

            <div class="notes-foot">
                <button type="button" class="link-more" id="ver-todas-notas">
                    Ver todas las notas (<span data-notas-total>0</span>)
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-flecha-derecha"></use></svg>
                </button>
            </div>
        </section>
    </div>
@endsection

@section('modals')
    <div class="modal-backdrop" id="modal-nota" hidden>
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-nota-titulo">
            <div class="modal-head">
                <div>
                    <h2 id="modal-nota-titulo">Nueva nota</h2>
                    <p class="modal-sub">Se guarda en este dispositivo para el siguiente turno.</p>
                </div>
                <button type="button" class="icon-btn" id="cerrar-modal-nota" aria-label="Cerrar">
                    <svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg>
                </button>
            </div>
            <form id="form-nota" novalidate>
                <label class="field">
                    <span>Título <em>*</em></span>
                    <input type="text" name="titulo" id="nota-titulo" maxlength="80" required placeholder="Ej: Revisar remesa del turno">
                </label>
                <label class="field">
                    <span>Detalle</span>
                    <textarea name="detalle" id="nota-detalle" rows="3" maxlength="400" placeholder="Escribe los detalles o indicaciones..."></textarea>
                </label>
                <div class="field-row">
                    <label class="field">
                        <span>Prioridad</span>
                        <select name="prioridad" id="nota-prioridad">
                            <option value="normal">Normal</option>
                            <option value="importante">Importante</option>
                            <option value="urgente">Urgente</option>
                        </select>
                    </label>
                    <label class="field">
                        <span>Sucursal</span>
                        <select name="sucursal" id="nota-sucursal">
                            <option>Sucursal Central</option>
                            <option>Norte</option>
                            <option>Sur</option>
                            <option>Bodega Principal</option>
                        </select>
                    </label>
                </div>
                <p class="form-error" id="nota-error" hidden>Escribe un título para la nota.</p>
                <div class="modal-actions">
                    <button type="button" class="btn btn-ghost" id="cancelar-modal-nota">Cancelar</button>
                    <button type="submit" class="btn btn-dark">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check"></use></svg>
                        Guardar nota
                    </button>
                </div>
            </form>
        </div>
    </div>

    <button type="button" class="urgent-fab" id="btn-urgente" aria-label="Ver notas urgentes">
        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-alerta"></use></svg>
        <span>URGENTE</span>
        <span class="urgent-count" id="urgente-count">0</span>
    </button>
@endsection
