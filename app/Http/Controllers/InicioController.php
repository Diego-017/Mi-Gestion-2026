<?php

namespace App\Http\Controllers;

class InicioController extends Controller
{
    /**
     * Panel de inicio del POS.
     *
     * Los datos de ejemplo viven por ahora en el controlador; cuando existan
     * los modelos de caja, tareas, recargas y notas se reemplazan por consultas
     * reales sin cambiar la vista.
     */
    public function index()
    {
        $ahora = now()->locale('es');
        $hora = (int) $ahora->format('G');

        $saludo = match (true) {
            $hora < 12 => 'Buenos días',
            $hora < 19 => 'Buenas tardes',
            default    => 'Buenas noches',
        };

        $tareas = $this->tareasDemo();
        $totalTareas = count($tareas);
        $listas = count(array_filter($tareas, fn (array $t) => $t['lista']));
        $pendientes = $totalTareas - $listas;

        $recargas = $this->recargasDemo();
        $totalSistema = array_sum(array_column($recargas, 'sistema'));
        $totalReal = array_sum(array_column($recargas, 'real'));
        $diferencia = round($totalReal - $totalSistema, 2);

        $acciones = $this->accionesDemo();

        // El tile "Saldos recargas" muestra como píldora la diferencia pendiente.
        foreach ($acciones as &$accion) {
            if ($accion['clave'] === 'saldos-recargas') {
                $accion['atajo'] = abs($diferencia) < 0.005
                    ? 'OK'
                    : '$' . number_format(abs($diferencia), 2);
            }
        }
        unset($accion);

        return view('inicio.index', [
            'fecha' => ucwords($ahora->translatedFormat('l, j \d\e F')),
            'saludo' => $saludo,
            'usuario' => ['nombre' => 'Administrador', 'inicial' => 'A', 'rol' => 'Administrador'],
            'sucursal' => 'Casa Matriz · Sucursal Central',
            'caja' => [
                'nombre' => 'Caja Principal #01',
                'abierta' => true,
                'abierta_desde' => '08:30',
                'efectivo_esperado' => 221.75,
                'ventas_count' => 13,
                'ventas_total' => 1351.25,
                'entradas' => 25.00,
                'salidas' => 6.50,
            ],
            'acciones' => $acciones,
            'tareas' => $tareas,
            'tareasResumen' => [
                'total' => $totalTareas,
                'listas' => $listas,
                'pendientes' => $pendientes,
                'porcentaje' => (int) round($listas / max(1, $totalTareas) * 100),
            ],
            'recargas' => [
                'lineas' => $recargas,
                'total_sistema' => $totalSistema,
                'total_real' => $totalReal,
                'diferencia' => $diferencia,
                'cuadrada' => abs($diferencia) < 0.005,
                'pendiente' => 'Pendiente anotar el saldo real en los teléfonos de recargas.',
            ],
            'notificaciones' => $this->notificacionesDemo(),
        ]);
    }

    private function accionesDemo(): array
    {
        return [
            [
                'clave' => 'otros-cobros',
                'titulo' => 'Otros cobros',
                'descripcion' => 'Servicios y recibos fuera del POS',
                'icono' => 'receipt',
                'tono' => 'azul',
                'atajo' => 'F3',
            ],
            [
                'clave' => 'sacar-dinero',
                'titulo' => 'Sacar dinero',
                'descripcion' => 'Gastos y pagos a proveedores',
                'icono' => 'salida',
                'tono' => 'rojo',
                'atajo' => null,
            ],
            [
                'clave' => 'meter-dinero',
                'titulo' => 'Meter dinero',
                'descripcion' => 'Sencillo o entradas no venta',
                'icono' => 'monedas',
                'tono' => 'verde',
                'atajo' => null,
            ],
            [
                'clave' => 'retirar-remesa',
                'titulo' => 'Retirar remesa',
                'descripcion' => 'Conteo de billetes para depósito',
                'icono' => 'billete',
                'tono' => 'cian',
                'atajo' => 'F6',
            ],
            [
                'clave' => 'saldos-recargas',
                'titulo' => 'Saldos recargas',
                'descripcion' => 'Cuadratura de teléfonos',
                'icono' => 'telefono',
                'tono' => 'naranja',
                'atajo' => null,
            ],
            [
                'clave' => 'nueva-compra',
                'titulo' => 'Nueva compra',
                'descripcion' => '2 productos con stock bajo',
                'icono' => 'carrito',
                'tono' => 'pizarra',
                'atajo' => null,
            ],
        ];
    }

    private function tareasDemo(): array
    {
        return [
            [
                'id' => 'apertura-caja',
                'titulo' => 'Apertura de la caja del turno',
                'estado' => 'bien',
                'estado_label' => 'Bien',
                'modulo' => 'Cajas',
                'descripcion' => 'Caja Principal #01 abierta · Efectivo esperado: $221.75',
                'accion' => 'Ver corte',
                'lista' => true,
            ],
            [
                'id' => 'conciliar-descuadre',
                'titulo' => 'Conciliar descuadre en Caja Auxiliar #02',
                'estado' => 'critica',
                'estado_label' => 'Crítica',
                'modulo' => 'Auditoría',
                'descripcion' => 'Diferencia registrada de -$34.00.',
                'accion' => 'Conciliar',
                'lista' => false,
            ],
            [
                'id' => 'cuadratura-recargas',
                'titulo' => 'Cuadratura de saldos de recargas',
                'estado' => 'pendiente',
                'estado_label' => 'Pendiente',
                'modulo' => 'Recargas',
                'descripcion' => 'Pendiente anotar el saldo real en los teléfonos de recargas.',
                'accion' => 'Revisar',
                'lista' => false,
            ],
            [
                'id' => 'reponer-stock',
                'titulo' => 'Reponer 2 producto(s) con stock bajo',
                'estado' => 'critica',
                'estado_label' => 'Crítica',
                'modulo' => 'Inventario',
                'descripcion' => 'Incluye Teclado Mecánico Compacto TKL, Soporte Plegable Laptop Aluminio.',
                'accion' => 'Comprar',
                'lista' => false,
            ],
            [
                'id' => 'cobranza-creditos',
                'titulo' => 'Cobranza de 2 crédito(s) activos',
                'estado' => 'pendiente',
                'estado_label' => 'Pendiente',
                'modulo' => 'CxC',
                'descripcion' => 'Por cobrar: $145.00',
                'accion' => 'Ver CxC',
                'lista' => false,
            ],
            [
                'id' => 'deposito-remesa',
                'titulo' => 'Preparar depósito / remesa del día',
                'estado' => 'pendiente',
                'estado_label' => 'Pendiente',
                'modulo' => 'Tesorería',
                'descripcion' => 'Contar billetes y monedas antes del cierre.',
                'accion' => 'Confirmar',
                'lista' => false,
            ],
            [
                'id' => 'conciliar-vouchers',
                'titulo' => 'Conciliar vouchers POS del día',
                'estado' => 'pendiente',
                'estado_label' => 'Pendiente',
                'modulo' => 'Auditoría',
                'descripcion' => '3 vouchers de tarjeta pendientes de conciliar.',
                'accion' => 'Conciliar',
                'lista' => false,
            ],
        ];
    }

    private function recargasDemo(): array
    {
        return [
            [
                'operador' => 'Tigo',
                'telefono' => '7123-4567',
                'sistema' => 18.50,
                'real' => 18.50,
            ],
            [
                'operador' => 'Claro',
                'telefono' => '7788-1200',
                'sistema' => 22.75,
                'real' => 22.76,
            ],
            [
                'operador' => 'Movistar',
                'telefono' => '6011-9090',
                'sistema' => 12.00,
                'real' => 12.00,
            ],
        ];
    }

    private function notificacionesDemo(): array
    {
        return [
            [
                'icono' => 'alerta',
                'tono' => 'rojo',
                'titulo' => 'Descuadre en Caja Auxiliar #02',
                'detalle' => 'Diferencia de -$34.00 detectada en el turno.',
                'tiempo' => 'Hace 5 min',
            ],
            [
                'icono' => 'carrito',
                'tono' => 'naranja',
                'titulo' => '2 productos con stock bajo',
                'detalle' => 'Teclado Mecánico Compacto TKL y Soporte Plegable Laptop.',
                'tiempo' => 'Hace 20 min',
            ],
            [
                'icono' => 'receipt',
                'tono' => 'azul',
                'titulo' => '3 vouchers POS por conciliar',
                'detalle' => 'Vouchers de tarjeta del turno actual.',
                'tiempo' => 'Hace 1 h',
            ],
        ];
    }
}
