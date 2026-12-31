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

        $conversaciones = $this->mensajesDemo();
        $usuariosActivos = $this->usuariosActivosDemo();
        $usuariosMasivo = $this->usuariosMasivoDemo();

        $mensajesResumen = [
            'total' => count($conversaciones),
            'personas' => count(array_filter($conversaciones, fn (array $c) => $c['tipo'] === 'persona')),
            'grupos' => count(array_filter($conversaciones, fn (array $c) => $c['tipo'] === 'grupo')),
            'no_leidos' => array_sum(array_column($conversaciones, 'no_leidos')),
        ];

        return view('inicio.index', [
            'fecha' => ucwords($ahora->translatedFormat('l, j \d\e F')),
            'saludo' => $saludo,
            'usuario' => [
                'nombre' => 'Administrador',
                'inicial' => 'A',
                'rol' => 'Administrador',
                'estado' => 'En línea',
            ],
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
            'mensajes' => $conversaciones,
            'mensajesResumen' => $mensajesResumen,
            'usuariosActivos' => $usuariosActivos,
            'activosOtros' => count(array_filter($usuariosActivos, fn (array $u) => empty($u['yo']))),
            'usuariosMasivo' => $usuariosMasivo,
            'sucursalesMasivo' => array_values(array_unique(array_column($usuariosMasivo, 'sucursal'))),
            'rolesMasivo' => array_values(array_unique(array_column($usuariosMasivo, 'rol'))),
        ]);
    }

    /**
     * Acciones rápidas del inicio (6 tarjetas).
     * "atajo" muestra la tecla (F3, F6) y "clave" identifica la acción en app.js.
     */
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

    /**
     * Tareas del turno: "lista" marca las completadas y alimenta el contador
     * de pendientes y la barra de progreso del inicio.
     */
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

    /**
     * Saldos de recargas por operador: "sistema" es lo que reporta el POS
     * y "real" lo anotado en cada teléfono (la diferencia se muestra como aviso).
     */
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

    /**
     * Notificaciones del popover de la campana (se marcan leídas en el cliente).
     */
    public function notificacionesDemo(): array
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

    /**
     * Conversaciones del módulo de mensajes (datos de ejemplo).
     * Cuando exista backend real se reemplazan por consultas a la BD.
     */
    public function mensajesDemo(): array
    {
        return [
            [
                'id' => 'grupo-selu',
                'tipo' => 'grupo',
                'nombre' => 'SE LU',
                'iniciales' => 'SL',
                'rol' => 'Grupo · 8 integrantes',
                'no_leidos' => 36,
                'tiempo' => 'Hace 58 min',
                'ultimo' => 'Bitalino: Nombre si tiene cartón ha ...',
                'mensajes' => [
                    ['propio' => true, 'autor' => 'Tú', 'texto' => 'Buenas tardes, equipo. ¿Cómo va el movimiento de la tarde?', 'hora' => '13:52'],
                    ['propio' => false, 'autor' => 'Tatiana', 'texto' => 'Todo bien por acá, ya se despacharon 4 pedidos.', 'hora' => '14:05'],
                    ['propio' => false, 'autor' => 'Bitalino', 'texto' => 'Nombre si tiene cartón ha ...', 'hora' => '14:32'],
                ],
            ],
            [
                'id' => 'persona-tatiana',
                'tipo' => 'persona',
                'nombre' => 'Tatiana',
                'iniciales' => 'T',
                'rol' => 'Vendedora · Sucursal Central',
                'no_leidos' => 1,
                'tiempo' => 'Hace 6 h',
                'ultimo' => 'Hola Administrador, te informo sobre un produ...',
                'mensajes' => [
                    ['propio' => false, 'autor' => 'Tatiana', 'texto' => 'Hola Administrador, te informo sobre un producto que llegó sin código de barras.', 'hora' => '09:15'],
                    ['propio' => true, 'autor' => 'Tú', 'texto' => 'Gracias Tatiana, ¿lo dejaste apartado en bodega?', 'hora' => '09:20'],
                    ['propio' => false, 'autor' => 'Tatiana', 'texto' => 'Sí, ahí lo dejé con una etiqueta provisional.', 'hora' => '09:22'],
                ],
            ],
            [
                'id' => 'persona-bitalino',
                'tipo' => 'persona',
                'nombre' => 'Bitalino O.',
                'iniciales' => 'BO',
                'rol' => 'Encargado de compras',
                'no_leidos' => 3,
                'tiempo' => 'Hace 7 h',
                'ultimo' => 'Se me olvidó disculpe',
                'mensajes' => [
                    ['propio' => true, 'autor' => 'Tú', 'texto' => '¿Ya subiste la compra de la semana pasada?', 'hora' => '08:40'],
                    ['propio' => false, 'autor' => 'Bitalino O.', 'texto' => 'Se me olvidó disculpe, la registro hoy mismo.', 'hora' => '08:52'],
                ],
            ],
            [
                'id' => 'persona-gabriela',
                'tipo' => 'persona',
                'nombre' => 'Gabriela Argueta',
                'iniciales' => 'GA',
                'rol' => 'Atención al cliente',
                'no_leidos' => 1,
                'tiempo' => 'Hace 8 h',
                'ultimo' => 'Solicita tu atención aquí.',
                'mensajes' => [
                    ['propio' => false, 'autor' => 'Gabriela Argueta', 'texto' => 'Hola, hay un cliente esperando por una cotización. Solicita tu atención aquí.', 'hora' => '08:05'],
                ],
            ],
            [
                'id' => 'persona-adriana',
                'tipo' => 'persona',
                'nombre' => 'Adriana',
                'iniciales' => 'A',
                'rol' => 'Encargada · Casa Matriz',
                'no_leidos' => 0,
                'tiempo' => 'Hace 12 h',
                'ultimo' => 'OK',
                'mensajes' => [
                    ['propio' => true, 'autor' => 'Tú', 'texto' => '¿Me confirmas si ya cerró el inventario del día?', 'hora' => '06:10'],
                    ['propio' => false, 'autor' => 'Adriana', 'texto' => 'OK', 'hora' => '06:12'],
                ],
            ],
            [
                'id' => 'persona-miguel',
                'tipo' => 'persona',
                'nombre' => 'Miguel',
                'iniciales' => 'M',
                'rol' => 'Auxiliar de ventas',
                'no_leidos' => 0,
                'tiempo' => 'Hace 21 h',
                'ultimo' => 'Recordatorio de vencimientos sin reso...',
                'mensajes' => [
                    ['propio' => false, 'autor' => 'Miguel', 'texto' => '¿Reviso la caja auxiliar antes del corte?', 'hora' => '12:40'],
                    ['propio' => true, 'autor' => 'Tú', 'texto' => 'Sí, por favor. Avísame si hay alguna diferencia.', 'hora' => '12:42'],
                    ['propio' => false, 'autor' => 'Miguel', 'texto' => 'Recordatorio de vencimientos sin resolver en el inventario.', 'hora' => '14:05'],
                ],
            ],
            [
                'id' => 'persona-asistente',
                'tipo' => 'persona',
                'nombre' => 'Asistente',
                'iniciales' => 'AS',
                'rol' => 'Asistente virtual',
                'no_leidos' => 0,
                'tiempo' => '27/12/2026',
                'ultimo' => 'Tienes 2 notas para hoy: #956 Reporta...',
                'mensajes' => [
                    ['propio' => false, 'autor' => 'Asistente', 'texto' => 'Tienes 2 notas para hoy: #956 Reporta el cierre de caja y #957 Revisa las recargas.', 'hora' => '08:00'],
                ],
            ],
            [
                'id' => 'persona-karen',
                'tipo' => 'persona',
                'nombre' => 'Karen',
                'iniciales' => 'K',
                'rol' => 'Encargada · Sucursal Sur',
                'no_leidos' => 0,
                'tiempo' => '18/12/2026',
                'ultimo' => 'Hola Administrador, te informo sobre un produ...',
                'mensajes' => [
                    ['propio' => false, 'autor' => 'Karen', 'texto' => 'Hola Administrador, te informo sobre un producto agotado en Sucursal Sur.', 'hora' => '10:25'],
                ],
            ],
            [
                'id' => 'persona-ana',
                'tipo' => 'persona',
                'nombre' => 'Ana',
                'iniciales' => 'AN',
                'rol' => 'Vendedora · Sucursal Norte',
                'no_leidos' => 0,
                'tiempo' => '15/12/2026',
                'ultimo' => 'Hola, te informo sobre un producto nuevo.',
                'mensajes' => [
                    ['propio' => false, 'autor' => 'Ana', 'texto' => 'Hola, te informo sobre un producto nuevo que llegó a la sucursal.', 'hora' => '11:15'],
                ],
            ],
            [
                'id' => 'grupo-caja',
                'tipo' => 'grupo',
                'nombre' => 'Caja y Turnos',
                'iniciales' => 'CT',
                'rol' => 'Grupo · 4 integrantes',
                'no_leidos' => 0,
                'tiempo' => 'Ayer',
                'ultimo' => 'Tú: Corte del turno cerrado sin diferencias.',
                'mensajes' => [
                    ['propio' => true, 'autor' => 'Tú', 'texto' => 'Corte del turno cerrado sin diferencias.', 'hora' => '18:05'],
                ],
            ],
            [
                'id' => 'grupo-norte',
                'tipo' => 'grupo',
                'nombre' => 'Sucursal Norte',
                'iniciales' => 'SN',
                'rol' => 'Grupo · 6 integrantes',
                'no_leidos' => 2,
                'tiempo' => 'Ayer',
                'ultimo' => 'Carlos: Enviamos el reporte de ventas del día.',
                'mensajes' => [
                    ['propio' => false, 'autor' => 'Carlos', 'texto' => 'Enviamos el reporte de ventas del día.', 'hora' => '17:48'],
                    ['propio' => false, 'autor' => 'Carlos', 'texto' => 'Cualquier duda me avisas.', 'hora' => '17:50'],
                ],
            ],
        ];
    }

    /**
     * Usuarios activos hoy para el popover "Activos Hoy".
     */
    public function usuariosActivosDemo(): array
    {
        return [
            [
                'id' => 'miguel',
                'nombre' => 'Miguel',
                'inicial' => 'M',
                'rol' => 'Auxiliar de ventas',
                'en_linea' => false,
                'detalle' => 'Hace 1 h',
                'conversacion_id' => 'persona-miguel',
                'yo' => false,
            ],
            [
                'id' => 'yo',
                'nombre' => 'Tú (Administrador)',
                'inicial' => 'A',
                'rol' => 'Administrador',
                'en_linea' => true,
                'detalle' => 'En línea',
                'conversacion_id' => null,
                'yo' => true,
            ],
        ];
    }

    /**
     * Destinatarios disponibles para el "Mensaje Masivo" (datos de ejemplo).
     */
    public function usuariosMasivoDemo(): array
    {
        return [
            ['id' => 'u-adriana', 'nombre' => 'Adriana', 'rol' => 'Encargados', 'sucursal' => 'Casa Matriz', 'conversacion_id' => null],
            ['id' => 'u-antonio', 'nombre' => 'Antonio', 'rol' => 'Auxiliar de ventas', 'sucursal' => 'Casa Matriz', 'conversacion_id' => null],
            ['id' => 'u-bitalino', 'nombre' => 'Bitalino O', 'rol' => 'Administrador', 'sucursal' => 'Casa Matriz', 'conversacion_id' => 'persona-bitalino'],
            ['id' => 'u-dolores', 'nombre' => 'Dolores', 'rol' => 'Auxiliar de ventas', 'sucursal' => 'Sucursal Norte', 'conversacion_id' => null],
            ['id' => 'u-gabriela', 'nombre' => 'Gabriela Argueta', 'rol' => 'Auxiliar de ventas', 'sucursal' => 'Casa Matriz', 'conversacion_id' => 'persona-gabriela'],
            ['id' => 'u-jose', 'nombre' => 'Jose b', 'rol' => 'Auxiliar de ventas', 'sucursal' => 'Sucursal Norte', 'conversacion_id' => null],
            ['id' => 'u-karen', 'nombre' => 'Karen', 'rol' => 'Encargados', 'sucursal' => 'Sucursal Sur', 'conversacion_id' => null],
            ['id' => 'u-karla', 'nombre' => 'Karla', 'rol' => 'Auxiliar de ventas', 'sucursal' => 'Casa Matriz', 'conversacion_id' => null],
            ['id' => 'u-tatiana', 'nombre' => 'Tatiana', 'rol' => 'Vendedor', 'sucursal' => 'Casa Matriz', 'conversacion_id' => 'persona-tatiana'],
            ['id' => 'u-miguel', 'nombre' => 'Miguel', 'rol' => 'Auxiliar de ventas', 'sucursal' => 'Casa Matriz', 'conversacion_id' => 'persona-miguel'],
            ['id' => 'u-luis', 'nombre' => 'Luis', 'rol' => 'Cajero', 'sucursal' => 'Sucursal Sur', 'conversacion_id' => null],
            ['id' => 'u-carlos', 'nombre' => 'Carlos', 'rol' => 'Encargados', 'sucursal' => 'Sucursal Norte', 'conversacion_id' => null],
        ];
    }
}
