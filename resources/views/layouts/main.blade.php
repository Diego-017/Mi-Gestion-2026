@php
    $u = $usuario ?? ['nombre' => 'Administrador', 'inicial' => 'A', 'rol' => 'Administrador'];
    $suc = $sucursal ?? 'Casa Matriz · Sucursal Central';
    $notifs = $notificaciones ?? [];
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
@include('partials.icons')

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

        <button type="button" class="icon-btn" title="Centro de ayuda" aria-label="Centro de ayuda" data-proximamente="Centro de ayuda">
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

        <button type="button" class="icon-btn icon-btn-sync" title="Sincronizar con el sistema de ventas" aria-label="Sincronizar" data-proximamente="Sincronización con el sistema de ventas">
            <svg class="icon" aria-hidden="true"><use href="#i-sync"></use></svg>
        </button>

        <button type="button" class="icon-btn" title="Impresoras" aria-label="Impresoras" data-proximamente="Impresoras">
            <svg class="icon" aria-hidden="true"><use href="#i-impresora"></use></svg>
        </button>

        <button type="button" class="user-chip" title="Mi perfil" data-proximamente="Mi perfil">
            <span class="avatar" aria-hidden="true">{{ $u['inicial'] }}</span>
            <span class="user-name">{{ $u['nombre'] }}</span>
        </button>
    </div>
</header>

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
    <nav class="drawer-nav">
        <p class="drawer-label">Operación</p>
        <a class="drawer-link is-active" href="{{ route('inicio') }}" aria-current="page">
            <svg class="icon" aria-hidden="true"><use href="#i-inicio"></use></svg> Inicio
        </a>
        <button type="button" class="drawer-link" data-proximamente="Punto de venta"><svg class="icon" aria-hidden="true"><use href="#i-ventas"></use></svg> Punto de venta <span class="soon">Pronto</span></button>
        <button type="button" class="drawer-link" data-proximamente="Caja y turnos"><svg class="icon" aria-hidden="true"><use href="#i-caja"></use></svg> Caja y turnos <span class="soon">Pronto</span></button>
        <button type="button" class="drawer-link" data-proximamente="Compras"><svg class="icon" aria-hidden="true"><use href="#i-compras"></use></svg> Compras <span class="soon">Pronto</span></button>

        <p class="drawer-label">Catálogo</p>
        <button type="button" class="drawer-link" data-proximamente="Productos"><svg class="icon" aria-hidden="true"><use href="#i-productos"></use></svg> Productos <span class="soon">Pronto</span></button>
        <button type="button" class="drawer-link" data-proximamente="Clientes"><svg class="icon" aria-hidden="true"><use href="#i-clientes"></use></svg> Clientes <span class="soon">Pronto</span></button>
        <button type="button" class="drawer-link" data-proximamente="Créditos"><svg class="icon" aria-hidden="true"><use href="#i-credito"></use></svg> Créditos <span class="soon">Pronto</span></button>

        <p class="drawer-label">Control</p>
        <button type="button" class="drawer-link" data-proximamente="Reportes"><svg class="icon" aria-hidden="true"><use href="#i-reportes"></use></svg> Reportes <span class="soon">Pronto</span></button>
        <button type="button" class="drawer-link" data-proximamente="Configuración"><svg class="icon" aria-hidden="true"><use href="#i-config"></use></svg> Configuración <span class="soon">Pronto</span></button>
    </nav>
    <div class="drawer-foot">
        <p>Sucursal activa</p>
        <strong>{{ $suc }}</strong>
    </div>
</aside>

<main class="page">
    @yield('content')
</main>

<div class="toast-container" id="toast-container" aria-live="polite"></div>

@yield('modals')

<script src="{{ asset('js/app.js') }}?v={{ filemtime(public_path('js/app.js')) }}"></script>
@yield('scripts')
</body>
</html>
