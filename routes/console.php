<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

// Comandos de consola del POS. Por ahora solo el de ejemplo de Laravel;
// aquí se agregarán sincronizaciones/listeners con la API cuando exista backend.
Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote')->hourly();
