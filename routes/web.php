<?php

use App\Http\Controllers\CajaChicaController;
use App\Http\Controllers\InicioController;
use Illuminate\Support\Facades\Route;

Route::get('/', [InicioController::class, 'index'])->name('inicio');
Route::get('/caja-chica', [CajaChicaController::class, 'index'])->name('caja-chica');
Route::get('/caja-chica/movimiento/{id}', [CajaChicaController::class, 'show'])->name('caja-chica.movimiento');
