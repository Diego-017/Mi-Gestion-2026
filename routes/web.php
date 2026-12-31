<?php

use App\Http\Controllers\CajaChicaController;
use App\Http\Controllers\InicioController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Rutas web del POS · Mi Gestión 2026
|--------------------------------------------------------------------------
| El POS es un proyecto Laravel independiente del sistema de ventas:
| aquí solo se montan las pantallas propias (inicio y Caja Chica).
| La comunicación con Sistema-Ventas-2026 se hará por /api/v1 cuando
| exista el contrato de la API.
*/

// Panel de inicio: caja del turno, acciones rápidas, tareas, notas y mensajes.
Route::get('/', [InicioController::class, 'index'])->name('inicio');

// Caja Chica: listado de movimientos, KPIs y acciones rápidas.
Route::get('/caja-chica', [CajaChicaController::class, 'index'])->name('caja-chica');

// Caja Chica · "Ver detalles": el movimiento se resuelve en el cliente
// (localStorage + datos demo) a partir del id indicado en la URL.
Route::get('/caja-chica/movimiento/{id}', [CajaChicaController::class, 'show'])->name('caja-chica.movimiento');
