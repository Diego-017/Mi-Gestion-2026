<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

/**
 * Proveedor de servicios de la aplicación.
 * Por ahora está vacío: el POS funciona con datos demo en los controladores.
 * Aquí se registrarán los servicios de integración (cliente HTTP de la API
 * /api/v1 de Sistema-Ventas-2026, bindings de repositorios, etc.).
 */
class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        //
    }
}
