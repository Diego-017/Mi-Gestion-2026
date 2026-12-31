{{--
    Layout principal del POS · Mi Gestión 2026

    Secciones que deben definir las vistas hijas:
      - title   : título de la pestaña
      - content : contenido de la página
      - modals  : modales propios de la vista (se inyectan antes de los scripts)
      - scripts : JS específico de la vista (se carga al final del body)

    Este layout arma la topbar (notificaciones, mensajes, activos, perfil),
    el drawer con acordeones y los paneles/modales compartidos:
      #panel-notificaciones, #modal-masivo, #msg-fullscreen, #chat-ventana.

    $usuario, $sucursal, $notificaciones, $mensajes, $usuariosActivos y
    $usuariosMasivo llegan desde los controladores (InicioController /
    CajaChicaController::datosBase) con valores por defecto si faltan.
--}}
@php
    $u = $usuario ?? ['nombre' => 'Administrador', 'inicial' => 'A', 'rol' => 'Administrador', 'estado' => 'En línea'];
    $suc = $sucursal ?? 'Casa Matriz · Sucursal Central';
    $notifs = $notificaciones ?? [];
    $mensajes = $mensajes ?? [];
    $msgRes = $mensajesResumen ?? [
        'total' => count($mensajes),
        'personas' => count(array_filter($mensajes, fn ($c) => ($c['tipo'] ?? '') === 'persona')),
        'grupos' => count(array_filter($mensajes, fn ($c) => ($c['tipo'] ?? '') === 'grupo')),
        'no_leidos' => array_sum(array_column($mensajes, 'no_leidos')),
    ];
    $activos = $usuariosActivos ?? [];
    $activosOtros = $activosOtros ?? count(array_filter($activos, fn ($a) => empty($a['yo'])));
    $usuariosMasivo = $usuariosMasivo ?? [];
    $sucursalesMasivo = $sucursalesMasivo ?? [];
    $rolesMasivo = $rolesMasivo ?? [];
@endphp
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="theme-color" content="#131c44">
    <title>@yield('title', 'Inicio') · Mi Gestión 2026</title>
    <link rel="stylesheet" href="{{ asset('css/app.css') }}?v={{ filemtime(public_path('css/app.css')) }}">
</head>
<body>
{{-- Iconos SVG (símbolos <symbol id="i-...">) reutilizados en toda la app --}}
@include('partials.icons')

{{-- Barra superior: menú, búsqueda, reloj, notificaciones, mensajes, activos y perfil --}}
<header class="topbar">
    <div class="topbar-left">
        <button type="button" class="icon-btn" id="btn-menu" aria-label="Abrir menú" aria-controls="drawer" aria-expanded="false">
            <svg class="icon" aria-hidden="true"><use href="#i-menu"></use></svg>
        </button>

        <form class="search-box" id="form-busqueda" role="search" autocomplete="off">
            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-search"></use></svg>
            <input type="search" id="busqueda-global" name="q"
                   placeholder="¿Cómo se hace...? Ej: pagué un pedido, remesa, recarga"
                   aria-label="Buscar ayuda del sistema">
            <kbd class="search-kbd" title="Enfocar buscador">Ctrl K</kbd>
        </form>
    </div>

    <div class="topbar-right">
        <button type="button" class="location-btn" title="Sucursal activa" data-proximamente="Cambio de sucursal">
            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-pin"></use></svg>
            <span class="location-text">{{ $suc }}</span>
            <svg class="icon icon-xs" aria-hidden="true"><use href="#i-flecha-abajo"></use></svg>
        </button>

        <button type="button" class="icon-btn icon-btn-help" title="Centro de ayuda" aria-label="Centro de ayuda" data-proximamente="Centro de ayuda">
            <svg class="icon" aria-hidden="true"><use href="#i-ayuda"></use></svg>
        </button>

        <div class="notif-wrap">
            <button type="button" class="icon-btn" id="btn-notificaciones" aria-label="Notificaciones" aria-haspopup="true" aria-expanded="false" aria-controls="panel-notificaciones">
                <svg class="icon" aria-hidden="true"><use href="#i-campana"></use></svg>
                @if(count($notifs) > 0)
                    <span class="icon-badge">{{ count($notifs) }}</span>
                @endif
            </button>
            <div class="notif-panel" id="panel-notificaciones" role="dialog" aria-label="Notificaciones" hidden>
                <div class="notif-head">
                    <strong>Notificaciones</strong>
                    <span class="chip chip-soft">{{ count($notifs) }} nuevas</span>
                </div>
                <ul class="notif-list">
                    @foreach($notifs as $n)
                        <li class="notif-item">
                            <span class="tone-chip tone-{{ $n['tono'] }}">
                                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-{{ $n['icono'] }}"></use></svg>
                            </span>
                            <div class="notif-body">
                                <p class="notif-title">{{ $n['titulo'] }}</p>
                                <p class="notif-detail">{{ $n['detalle'] }}</p>
                                <span class="notif-time">{{ $n['tiempo'] }}</span>
                            </div>
                        </li>
                    @endforeach
                </ul>
            </div>
        </div>

        {{-- Mensajes --}}
        <div class="msg-wrap">
            <button type="button" class="icon-btn" id="btn-mensajes" aria-label="Mensajes" aria-haspopup="true" aria-expanded="false" aria-controls="panel-mensajes" title="Mensajes">
                <svg class="icon" aria-hidden="true"><use href="#i-mensaje"></use></svg>
                <span class="icon-badge" id="badge-mensajes" @if($msgRes['no_leidos'] === 0) hidden @endif>{{ $msgRes['no_leidos'] }}</span>
            </button>
            <div class="msg-panel" id="panel-mensajes" role="dialog" aria-label="Mensajes" hidden>
                <div class="msg-head">
                    <div class="msg-head-title">
                        <span class="msg-head-icon" aria-hidden="true"><svg class="icon icon-sm"><use href="#i-chats"></use></svg></span>
                        <strong>Mensajes</strong>
                        <span class="msg-total" id="msg-total">{{ $msgRes['total'] }} conversaciones</span>
                    </div>
                    <div class="msg-head-actions">
                        <button type="button" class="msg-mass" id="btn-masivo" title="Enviar mensaje masivo">
                            <svg class="icon icon-xs" aria-hidden="true"><use href="#i-megafono"></use></svg>
                            <span>Masivo</span>
                        </button>
                        <button type="button" class="msg-expand" id="btn-expandir-mensajes" aria-label="Ampliar mensajes" aria-pressed="false" title="Ampliar">
                            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-expandir"></use></svg>
                        </button>
                    </div>
                </div>
                <div class="msg-tabs" role="tablist" aria-label="Filtrar conversaciones">
                    <button type="button" class="msg-tab is-active" role="tab" aria-selected="true" data-msg-filtro="todos">
                        Todos <span class="msg-tab-count" id="msg-count-todos">{{ $msgRes['total'] }}</span>
                    </button>
                    <button type="button" class="msg-tab" role="tab" aria-selected="false" data-msg-filtro="persona">
                        Personas <span class="msg-tab-count" id="msg-count-personas">{{ $msgRes['personas'] }}</span>
                    </button>
                    <button type="button" class="msg-tab" role="tab" aria-selected="false" data-msg-filtro="grupo">
                        Grupos <span class="msg-tab-count" id="msg-count-grupos">{{ $msgRes['grupos'] }}</span>
                    </button>
                </div>
                <div class="msg-switch-row">
                    <button type="button" class="switch" id="switch-avisos" role="switch" aria-checked="false" aria-label="Recibir avisos en este aparato">
                        <span class="switch-knob"></span>
                    </button>
                    <div class="msg-switch-text">
                        <strong>Recibir avisos en este aparato</strong>
                        <p>Avisa los mensajes nuevos aunque la aplicación esté cerrada.</p>
                        <p class="msg-bloqueo" id="msg-bloqueo" hidden>Los avisos están bloqueados en este navegador. Permitirlos desde el candado de la barra de direcciones.</p>
                    </div>
                </div>
                <ul class="msg-list" id="msg-lista"></ul>
                <p class="msg-empty" id="msg-vacio" hidden>No hay conversaciones en este filtro.</p>
            </div>
        </div>

        {{-- Activos hoy --}}
        <div class="active-wrap">
            <button type="button" class="icon-btn" id="btn-activos" aria-label="Usuarios activos hoy" aria-haspopup="true" aria-expanded="false" aria-controls="panel-activos" title="Activos hoy">
                <svg class="icon" aria-hidden="true"><use href="#i-usuarios"></use></svg>
                @if($activosOtros > 0)
                    <span class="active-badge">{{ $activosOtros }}</span>
                @endif
            </button>
            <div class="active-panel" id="panel-activos" role="dialog" aria-label="Activos hoy" hidden>
                <div class="active-head">
                    <strong>Activos Hoy <span>({{ count($activos) }})</span></strong>
                </div>
                <ul class="active-list">
                    @foreach($activos as $a)
                        <li class="active-item">
                            <span class="status-dot {{ $a['en_linea'] ? 'is-online' : '' }}" aria-hidden="true"></span>
                            <div class="active-body">
                                <strong>{{ $a['nombre'] }}</strong>
                                <span>{{ $a['rol'] }}</span>
                            </div>
                            <div class="active-right">
                                <span class="active-time {{ $a['en_linea'] ? 'is-online' : '' }}">{{ $a['detalle'] }}</span>
                                @if(empty($a['yo']) && !empty($a['conversacion_id']))
                                    <button type="button" class="chat-shortcut" data-chat-conv="{{ $a['conversacion_id'] }}"
                                            title="Enviar mensaje a {{ $a['nombre'] }}" aria-label="Enviar mensaje a {{ $a['nombre'] }}">
                                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-mensaje"></use></svg>
                                        <span class="chat-shortcut-dot" aria-hidden="true"></span>
                                    </button>
                                @endif
                            </div>
                        </li>
                    @endforeach
                </ul>
            </div>
        </div>

        <button type="button" class="icon-btn icon-btn-sync" title="Sincronizar con el sistema de ventas" aria-label="Sincronizar" data-proximamente="Sincronización con el sistema de ventas">
            <svg class="icon" aria-hidden="true"><use href="#i-sync"></use></svg>
        </button>

        <button type="button" class="icon-btn icon-btn-print" title="Impresoras" aria-label="Impresoras" data-proximamente="Impresoras">
            <svg class="icon" aria-hidden="true"><use href="#i-impresora"></use></svg>
        </button>

        {{-- Perfil de usuario --}}
        <div class="profile-wrap">
            <button type="button" class="user-chip" id="btn-perfil" aria-haspopup="true" aria-expanded="false" aria-controls="panel-perfil" title="Mi perfil">
                <span class="avatar" aria-hidden="true">{{ $u['inicial'] }}</span>
                <span class="user-name">{{ $u['nombre'] }}</span>
                <span class="user-dot" aria-hidden="true"></span>
            </button>
            <div class="profile-panel" id="panel-perfil" role="dialog" aria-label="Mi perfil" hidden>
                <div class="profile-hero">
                    <span class="profile-avatar" aria-hidden="true">{{ $u['inicial'] }}<i class="profile-online"></i></span>
                    <strong class="profile-name">{{ $u['nombre'] }}</strong>
                    <span class="profile-status">Estado: {{ $u['estado'] ?? 'En línea' }}</span>
                    <span class="profile-role">{{ $u['rol'] }} | {{ $suc }}</span>
                </div>
                <div class="profile-foot">
                    <button type="button" class="btn btn-ghost btn-sm" data-proximamente="Mi perfil">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-perfil"></use></svg> Perfil
                    </button>
                    <button type="button" class="btn btn-ghost btn-sm" data-proximamente="Cerrar sesión">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-salir"></use></svg> Cerrar sesión
                    </button>
                </div>
            </div>
        </div>
    </div>
</header>

{{-- Menú lateral (drawer): "Operación diaria" + "Módulos del sistema" con
     grupos desplegables (data-grupo, acordeón en app.js) y "Sistema". --}}
<div class="drawer-backdrop" id="drawer-backdrop" hidden></div>
<aside class="drawer" id="drawer" aria-label="Menú principal" aria-hidden="true">
    <div class="drawer-head">
        <span class="brand-mark" aria-hidden="true">MG</span>
        <div>
            <p class="brand-name">Mi Gestión 2026</p>
            <p class="brand-sub">Punto de venta</p>
        </div>
        <button type="button" class="icon-btn drawer-close" id="btn-cerrar-menu" aria-label="Cerrar menú">
            <svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg>
        </button>
    </div>
    @php
        $gruposMenu = [
            [
                'id' => 'ventas',
                'nombre' => 'Ventas y Caja',
                'icono' => 'i-ventas-caja',
                'items' => [
                    ['nombre' => 'Atender cliente', 'hint' => 'F2'],
                    ['nombre' => 'Ventas'],
                    ['nombre' => 'Arqueos de caja'],
                    ['nombre' => 'Vouchers'],
                    ['nombre' => 'Subsidios y vales'],
                    ['nombre' => 'Recargas'],
                    ['nombre' => 'Ambiente y avisos', 'icono' => 'i-musica'],
                ],
            ],
            [
                'id' => 'inventario',
                'nombre' => 'Inventario',
                'icono' => 'i-productos',
                'badge' => '2',
                'badge_tipo' => 'amber',
                'items' => [
                    ['nombre' => 'Admin inventarios', 'icono' => 'i-productos'],
                    ['nombre' => 'Tabla de márgenes', 'icono' => 'i-margenes'],
                    ['nombre' => 'Vencimientos', 'icono' => 'i-vencimientos', 'badge' => '6'],
                    ['nombre' => 'Conteo del día', 'icono' => 'i-portapapeles'],
                ],
            ],
            [
                'id' => 'compras',
                'nombre' => 'Compras',
                'icono' => 'i-compras',
                'items' => [
                    ['nombre' => 'Listas de compras'],
                    ['nombre' => 'Proveedores', 'icono' => 'i-proveedores'],
                    ['nombre' => 'Registro de compras', 'icono' => 'i-nota'],
                    ['nombre' => 'Correo / DTE', 'icono' => 'i-correo', 'badge' => '6', 'badge_tipo' => 'amber'],
                    ['nombre' => 'Traslados', 'icono' => 'i-proveedores'],
                    ['nombre' => 'Monitor y reglas', 'icono' => 'i-escudo'],
                    ['nombre' => 'Trabajos del worker', 'icono' => 'i-worker'],
                ],
            ],
            [
                'id' => 'operaciones',
                'nombre' => 'Operaciones',
                'icono' => 'i-operaciones',
                'items' => [
                    ['nombre' => 'Tareas', 'icono' => 'i-tareas'],
                    ['nombre' => 'Gestión de tareas', 'icono' => 'i-portapapeles'],
                    ['nombre' => 'Notas operativas', 'badge' => '0'],
                    ['nombre' => 'Clientes', 'icono' => 'i-clientes', 'badge' => '4'],
                    ['nombre' => 'Créditos / CxC', 'icono' => 'i-credito'],
                    ['nombre' => 'Cotizaciones', 'icono' => 'i-cotizaciones'],
                    ['nombre' => 'Reportes', 'icono' => 'i-reportes'],
                ],
            ],
        ];
    @endphp
    <nav class="drawer-nav" aria-label="Módulos">
        <p class="drawer-label">Operación diaria</p>
        <a class="drawer-link {{ request()->routeIs('inicio') ? 'is-active' : '' }}" href="{{ route('inicio') }}" @if(request()->routeIs('inicio')) aria-current="page" @endif>
            <svg class="icon" aria-hidden="true"><use href="#i-inicio"></use></svg> Inicio
        </a>
        <button type="button" class="drawer-link" id="drawer-mensajes">
            <svg class="icon" aria-hidden="true"><use href="#i-mensaje"></use></svg> Mensajes
            <span class="drawer-badge is-red" id="drawer-badge-mensajes" @if($msgRes['no_leidos'] === 0) hidden @endif>{{ $msgRes['no_leidos'] > 99 ? '99+' : $msgRes['no_leidos'] }}</span>
        </button>
        <button type="button" class="drawer-link" data-proximamente="Finanzas">
            <svg class="icon" aria-hidden="true"><use href="#i-finanzas"></use></svg> Finanzas
        </button>
        <a class="drawer-link {{ request()->routeIs('caja-chica') ? 'is-active' : '' }}" href="{{ route('caja-chica') }}" @if(request()->routeIs('caja-chica')) aria-current="page" @endif>
            <svg class="icon" aria-hidden="true"><use href="#i-caja"></use></svg> Caja chica
            <span class="drawer-badge is-green">$221.75</span>
        </a>
        <button type="button" class="drawer-link" data-proximamente="Cuadraturas">
            <svg class="icon" aria-hidden="true"><use href="#i-cuadraturas"></use></svg> Cuadraturas
            <span class="drawer-badge is-warn" aria-label="Con pendientes">!</span>
        </button>

        <p class="drawer-label">Módulos del sistema</p>
        @foreach($gruposMenu as $g)
            <div class="drawer-group is-open" data-grupo>
                <button type="button" class="drawer-group-btn" aria-expanded="true" aria-controls="grupo-{{ $g['id'] }}">
                    <svg class="icon" aria-hidden="true"><use href="#{{ $g['icono'] }}"></use></svg>
                    <span class="drawer-group-name">{{ $g['nombre'] }}</span>
                    @if(isset($g['badge']))
                        <span class="drawer-badge is-{{ $g['badge_tipo'] ?? 'muted' }}">{{ $g['badge'] }}</span>
                    @endif
                    <svg class="icon icon-xs drawer-chevron" aria-hidden="true"><use href="#i-flecha-abajo"></use></svg>
                </button>
                <div class="drawer-sub" id="grupo-{{ $g['id'] }}">
                    <ul class="drawer-sublist">
                        @foreach($g['items'] as $it)
                            <li>
                                <button type="button" class="drawer-sublink" data-proximamente="{{ $it['nombre'] }}">
                                    @if(!empty($it['icono']))
                                        <svg class="icon icon-xs" aria-hidden="true"><use href="#{{ $it['icono'] }}"></use></svg>
                                    @endif
                                    <span>{{ $it['nombre'] }}</span>
                                    @if(!empty($it['hint']))
                                        <kbd class="drawer-kbd">{{ $it['hint'] }}</kbd>
                                    @elseif(isset($it['badge']))
                                        <span class="drawer-sub-badge is-{{ $it['badge_tipo'] ?? 'muted' }}">{{ $it['badge'] }}</span>
                                    @endif
                                </button>
                            </li>
                        @endforeach
                    </ul>
                </div>
            </div>
        @endforeach

        <p class="drawer-label">Sistema</p>
        <button type="button" class="drawer-link" data-proximamente="Configuración">
            <svg class="icon" aria-hidden="true"><use href="#i-config"></use></svg> Configuración
        </button>
    </nav>
    <div class="drawer-foot">
        <p>Sucursal activa</p>
        <strong>{{ $suc }}</strong>
    </div>
</aside>

<main class="page">
    @yield('content')
</main>

{{-- Mensajes en pantalla amplia (full screen) --}}
<section class="msg-fullscreen" id="msg-fullscreen" aria-label="Mensajes" hidden>
    <aside class="mfs-side">
        <div class="mfs-head">
            <button type="button" class="mfs-back" id="mfs-cerrar" aria-label="Volver" title="Volver">
                <svg class="icon" aria-hidden="true"><use href="#i-flecha-izq"></use></svg>
            </button>
            <h2 class="mfs-title">Mensajes</h2>
            <button type="button" class="mfs-mass" id="mfs-masivo">
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-megafono"></use></svg>
                <span>Masivo</span>
            </button>
        </div>

        <div class="mfs-tabs" role="tablist" aria-label="Filtrar conversaciones">
            <button type="button" class="mfs-tab is-active" role="tab" aria-selected="true" data-msg-filtro="todos">
                Todos <span class="mfs-count" id="mfs-count-todos">{{ $msgRes['total'] }}</span>
            </button>
            <button type="button" class="mfs-tab" role="tab" aria-selected="false" data-msg-filtro="persona">
                Personas <span class="mfs-count" id="mfs-count-personas">{{ $msgRes['personas'] }}</span>
            </button>
            <button type="button" class="mfs-tab" role="tab" aria-selected="false" data-msg-filtro="grupo">
                Grupos <span class="mfs-count" id="mfs-count-grupos">{{ $msgRes['grupos'] }}</span>
            </button>
        </div>

        <ul class="mfs-list" id="mfs-list"></ul>
        <p class="msg-empty" id="mfs-vacio" hidden>No hay conversaciones en este filtro.</p>
    </aside>

    <section class="mfs-main" aria-label="Conversación">
        <div class="mfs-chat-empty" id="mfs-chat-empty">
            <span class="mfs-empty-icon" aria-hidden="true">
                <svg class="icon"><use href="#i-chats"></use></svg>
            </span>
            <h3>Selecciona una conversación</h3>
            <p>Elige un contacto o grupo de la lista para ver los mensajes.</p>
        </div>

        <div class="mfs-chat" id="mfs-chat" hidden>
            <header class="mfs-chat-head">
                <button type="button" class="mfs-chat-back" id="mfs-chat-volver" aria-label="Volver a la lista" title="Volver a la lista">
                    <svg class="icon" aria-hidden="true"><use href="#i-flecha-izq"></use></svg>
                </button>
                <span class="chat-avatar" id="mfs-avatar" aria-hidden="true"></span>
                <div class="mfs-chat-info">
                    <strong id="mfs-nombre"></strong>
                    <span id="mfs-detalle"></span>
                </div>
            </header>
            <div class="mfs-chat-msgs" id="mfs-mensajes" aria-live="polite"></div>
            <form class="mfs-chat-form" id="mfs-form" autocomplete="off">
                <input type="text" id="mfs-input" maxlength="500" placeholder="Escribe un mensaje..." aria-label="Escribe un mensaje">
                <button type="submit" class="chat-send" aria-label="Enviar mensaje" title="Enviar">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-enviar"></use></svg>
                </button>
            </form>
        </div>
    </section>
</section>

{{-- Modal de Mensaje Masivo --}}
<div class="modal-backdrop" id="modal-masivo" hidden>
    <div class="modal modal-masivo" role="dialog" aria-modal="true" aria-labelledby="masivo-titulo">
        <div class="masivo-head">
            <span class="masivo-head-icon" aria-hidden="true">
                <svg class="icon"><use href="#i-megafono"></use></svg>
            </span>
            <div class="masivo-head-text">
                <h2 id="masivo-titulo">Mensaje Masivo</h2>
                <p>Envía el mismo mensaje a varios usuarios a la vez</p>
            </div>
            <button type="button" class="icon-btn masivo-close" id="masivo-cerrar" aria-label="Cerrar" title="Cerrar">
                <svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg>
            </button>
        </div>

        <form id="form-masivo" novalidate>
            <div class="masivo-body">
                <div class="masivo-filters">
                    <label class="field masivo-field">
                        <span>
                            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-pin"></use></svg>
                            Sucursal
                        </span>
                        <select id="masivo-sucursal">
                            <option value="">Todas las sucursales</option>
                            @foreach($sucursalesMasivo as $s)
                                <option value="{{ $s }}">{{ $s }}</option>
                            @endforeach
                        </select>
                    </label>
                    <label class="field masivo-field">
                        <span>
                            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-usuarios"></use></svg>
                            Rol
                        </span>
                        <select id="masivo-rol">
                            <option value="">Todos los roles</option>
                            @foreach($rolesMasivo as $r)
                                <option value="{{ $r }}">{{ $r }}</option>
                            @endforeach
                        </select>
                    </label>
                </div>

                <p class="masivo-hint">Toca un nombre para excluirlo del envío</p>
                <div class="masivo-users" id="masivo-usuarios" role="group" aria-label="Destinatarios"></div>
                <p class="masivo-vacio" id="masivo-vacio" hidden>No hay usuarios con estos filtros.</p>

                <textarea id="masivo-mensaje" class="masivo-mensaje" rows="4" maxlength="500"
                          placeholder="Escribe el mensaje... usa @ para mencionar tareas o notas"
                          aria-label="Mensaje masivo"></textarea>
                <p class="form-error" id="masivo-error" hidden>Escribe el mensaje antes de enviar.</p>
            </div>

            <div class="masivo-foot">
                <button type="button" class="masivo-adjunto" data-proximamente="Adjuntar archivo" title="Adjuntar archivo" aria-label="Adjuntar archivo">
                    <svg class="icon" aria-hidden="true"><use href="#i-adjunto"></use></svg>
                </button>
                <span class="masivo-count">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-usuarios"></use></svg>
                    <span id="masivo-count-texto">0 de 0 destinatarios</span>
                </span>
                <div class="masivo-actions">
                    <button type="button" class="btn btn-ghost" id="masivo-cancelar">Cancelar</button>
                    <button type="submit" class="btn masivo-enviar" id="masivo-enviar">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-enviar"></use></svg>
                        Enviar
                    </button>
                </div>
            </div>
        </form>
    </div>
</div>

<section class="chat-window" id="chat-ventana" aria-label="Conversación" hidden>
    <header class="chat-head">
        <span class="chat-avatar" id="chat-avatar" aria-hidden="true"></span>
        <div class="chat-head-info">
            <strong id="chat-nombre"></strong>
            <span id="chat-detalle"></span>
        </div>
        <button type="button" class="icon-btn" id="chat-cerrar" aria-label="Cerrar conversación" title="Cerrar">
            <svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg>
        </button>
    </header>
    <div class="chat-mensajes" id="chat-mensajes" aria-live="polite"></div>
    <form class="chat-form" id="chat-form" autocomplete="off">
        <input type="text" id="chat-input" maxlength="500" placeholder="Escribe un mensaje..." aria-label="Escribe un mensaje">
        <button type="submit" class="chat-send" aria-label="Enviar mensaje" title="Enviar">
            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-enviar"></use></svg>
        </button>
    </form>
</section>

<div class="toast-container" id="toast-container" aria-live="polite"></div>

@yield('modals')

<script type="application/json" id="datos-mensajes">@json($mensajes, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT)</script>
<script type="application/json" id="datos-masivo">@json($usuariosMasivo, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT)</script>
<script src="{{ asset('js/app.js') }}?v={{ filemtime(public_path('js/app.js')) }}"></script>
@yield('scripts')
</body>
</html>
