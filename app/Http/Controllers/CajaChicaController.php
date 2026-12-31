<?php

namespace App\Http\Controllers;

class CajaChicaController extends Controller
{
    /**
     * Pantalla de Caja Chica del POS.
     *
     * Los movimientos y las acciones son datos de ejemplo; cuando exista la
     * API / BD real se reemplazan por consultas sin cambiar la vista.
     */
    public function index()
    {
        return view('caja-chica.index', array_merge($this->datosBase(), [
            'acciones' => $this->accionesDemo(),
            'movimientos' => $this->movimientosDemo(),
        ]));
    }

    /**
     * Formulario a pantalla completa de Nuevo Ingreso / Nuevo Egreso a Caja.
     *
     * Sustituye al antiguo modal emergente: el botón Ingreso/Egreso del listado
     * navega a /caja-chica/ingreso o /caja-chica/egreso y la página se recarga
     * con el formulario completo (public/js/caja-chica-form.js). Al guardar se
     * vuelve a Caja Chica (o se recarga el formulario en "Guardar y registrar otro").
     */
    public function form(string $tipo = 'entrada')
    {
        $tipo = $tipo === 'salida' ? 'salida' : 'entrada';

        return view('caja-chica.form', array_merge($this->datosBase(), [
            'tipo' => $tipo,
            'movimientos' => $this->movimientosDemo(),
            'volver' => route('caja-chica'),
        ]));
    }

    /**
     * Carga rápida y cuadre de Facturas de Proveedor (CxP) desde Caja Chica.
     */
    public function facturas()
    {
        return view('caja-chica.facturas', array_merge($this->datosBase(), [
            'movimientos' => $this->movimientosDemo(),
            'volver' => route('caja-chica'),
        ]));
    }

    /**
     * Registro y liquidación en lote de Subsidios (Gas & Productos).
     */
    public function subsidios()
    {
        return view('caja-chica.subsidios', array_merge($this->datosBase(), [
            'movimientos' => $this->movimientosDemo(),
            'volver' => route('caja-chica'),
        ]));
    }

    /**
     * Control diario, consultas y configuración de Vouchers POS.
     */
    public function vouchers()
    {
        return view('caja-chica.vouchers', array_merge($this->datosBase(), [
            'volver' => route('caja-chica'),
            'ventasTarjetaPos' => 75.00,
        ]));
    }

    /**
     * Detalle de una transacción de Caja Chica ("Ver detalles").
     *
     * El movimiento se resuelve en el cliente desde localStorage (para incluir
     * los registrados en el navegador) usando los movimientos demo como base.
     */
    public function show(string $id)
    {
        return view('caja-chica.detalle', array_merge($this->datosBase(), [
            'movimientoId' => $id,
            'movimientos' => $this->movimientosDemo(),
        ]));
    }

    /**
     * Datos compartidos por el layout del POS (topbar, drawer, mensajes, caja).
     *
     * Reutiliza los datos demo de InicioController (mensajes, activos, masivo)
     * para que la topbar y el drawer se comporten igual en todas las pantallas.
     * La caja simula la Caja Principal #01 abierta con su PIN y efectivo esperado.
     */
    private function datosBase(): array
    {
        $inicio = new InicioController();
        $conversaciones = $inicio->mensajesDemo();
        $usuariosActivos = $inicio->usuariosActivosDemo();
        $usuariosMasivo = $inicio->usuariosMasivoDemo();

        return [
            'usuario' => [
                'nombre' => 'Administrador',
                'inicial' => 'A',
                'rol' => 'Administrador',
                'estado' => 'En línea',
            ],
            'sucursal' => 'Casa Matriz · Sucursal Central',
            'notificaciones' => $inicio->notificacionesDemo(),
            'mensajes' => $conversaciones,
            'mensajesResumen' => [
                'total' => count($conversaciones),
                'personas' => count(array_filter($conversaciones, fn (array $c) => $c['tipo'] === 'persona')),
                'grupos' => count(array_filter($conversaciones, fn (array $c) => $c['tipo'] === 'grupo')),
                'no_leidos' => array_sum(array_column($conversaciones, 'no_leidos')),
            ],
            'usuariosActivos' => $usuariosActivos,
            'activosOtros' => count(array_filter($usuariosActivos, fn (array $u) => empty($u['yo']))),
            'usuariosMasivo' => $usuariosMasivo,
            'sucursalesMasivo' => array_values(array_unique(array_column($usuariosMasivo, 'sucursal'))),
            'rolesMasivo' => array_values(array_unique(array_column($usuariosMasivo, 'rol'))),
            'caja' => [
                'pin' => '839845',
                'nombre' => 'Caja Principal #01',
                'sucursal' => 'Casa Matriz · Sucursal Central',
                'abierta' => true,
                'efectivo_esperado' => 221.75,
                'ventas_count' => 13,
                'ventas_total' => 1351.25,
            ],
        ];
    }

    /**
     * Botones de "Acciones rápidas" de Caja Chica.
     *
     * Claves usadas por el JS (public/js/caja-chica.js):
     *  - ingreso / egreso: navegan al formulario a pantalla completa (url).
     *  - facturas: muestra un badge pendiente ("4").
     *  - cualquier otra con "proximamente": muestra el toast de módulo en camino.
     */
    private function accionesDemo(): array
    {
        return [
            ['clave' => 'ingreso', 'titulo' => 'Ingreso', 'subtitulo' => 'Entrada', 'icono' => 'entrada-circulo', 'tono' => 'verde', 'url' => route('caja-chica.ingreso')],
            ['clave' => 'egreso', 'titulo' => 'Egreso', 'subtitulo' => 'Salida', 'icono' => 'salida-circulo', 'tono' => 'rojo', 'url' => route('caja-chica.egreso')],
            ['clave' => 'facturas', 'titulo' => 'Facturas prov.', 'subtitulo' => 'Pagar CxP', 'icono' => 'recibo', 'tono' => 'blanco', 'badge' => '4', 'url' => route('caja-chica.facturas')],
            ['clave' => 'subsidios', 'titulo' => 'Subsidios', 'subtitulo' => 'Cargos', 'icono' => 'monedas', 'tono' => 'navy', 'url' => route('caja-chica.subsidios')],
            ['clave' => 'vouchers', 'titulo' => 'Vouchers', 'subtitulo' => 'Mayor', 'icono' => 'voucher', 'tono' => 'amber', 'url' => route('caja-chica.vouchers')],
            ['clave' => 'importar', 'titulo' => 'Importar', 'subtitulo' => 'CSV / Lista', 'icono' => 'subir', 'tono' => 'cian', 'proximamente' => 'Importar movimientos'],
            ['clave' => 'servicio', 'titulo' => 'Servicio Rápido', 'subtitulo' => 'Otros cobros', 'icono' => 'rayo', 'tono' => 'verde2', 'proximamente' => 'Servicio rápido'],
            ['clave' => 'apertura', 'titulo' => 'Apertura arqueo', 'subtitulo' => 'Contado', 'icono' => 'calculadora', 'tono' => 'morado', 'proximamente' => 'Apertura de arqueo'],
            ['clave' => 'cierre', 'titulo' => 'Cierre rápido', 'subtitulo' => 'Corte F4', 'icono' => 'candado', 'tono' => 'oscuro', 'proximamente' => 'Cierre rápido (corte F4)'],
        ];
    }

    /**
     * Movimientos de ejemplo de Caja Chica (coinciden con los totales de las tarjetas).
     *
     * Campos que consume la vista de detalle, la vista rápida y el ticket:
     * monto con signo (negativo = salida), comprobante, credito_fiscal, adjunto,
     * observaciones, sucursal, empleado, proveedor, aprobado_por, creado_el y
     * aprobado_el. Los registros creados en el navegador se guardan con esta
     * misma forma en localStorage (clave mg2026_caja_chica_v1).
     */
    private function movimientosDemo(): array
    {
        $sucursal = 'Casa Matriz · Sucursal Central';

        return [
            [
                'id' => 46084,
                'codigo' => '46084',
                'fecha' => '2026-12-16',
                'hora' => '11:10',
                'tipo' => 'salida',
                'categoria' => 'Gasto / Mensajería',
                'descripcion' => 'Pago envío motorizado pedido local #1042',
                'observaciones' => 'Pago envío motorizado correspondiente al pedido local #1042. Servicio entregado el mismo día.',
                'comprobante' => 'MOV-0105',
                'adjunto' => null,
                'credito_fiscal' => 'No aplica',
                'monto' => -6.50,
                'usuario' => 'Administrador',
                'pago_a' => 'N/A',
                'estado' => 'pendiente',
                'sucursal' => $sucursal,
                'empleado' => '',
                'proveedor' => 'Mensajería Expresa',
                'aprobado_por' => '',
                'creado_el' => '2026-12-16 11:10',
                'aprobado_el' => '',
            ],
            [
                'id' => 46085,
                'codigo' => '46085',
                'fecha' => '2026-12-16',
                'hora' => '08:45',
                'tipo' => 'entrada',
                'categoria' => 'Sencillo / Cambio',
                'descripcion' => 'Ingreso de billetes de $1 y $5 para sencillo de caja',
                'observaciones' => 'Ingreso de sencillo solicitado para el inicio del turno. Pendiente de revisión por administración.',
                'comprobante' => 'MOV-0104',
                'adjunto' => null,
                'credito_fiscal' => 'No aplica',
                'monto' => 25.00,
                'usuario' => 'Administrador',
                'pago_a' => 'N/A',
                'estado' => 'pendiente',
                'sucursal' => $sucursal,
                'empleado' => '',
                'proveedor' => '',
                'aprobado_por' => '',
                'creado_el' => '2026-12-16 08:45',
                'aprobado_el' => '',
            ],
            [
                'id' => 46083,
                'codigo' => '46083',
                'fecha' => '2026-12-15',
                'hora' => '16:20',
                'tipo' => 'entrada',
                'categoria' => 'Abono cliente en efectivo',
                'descripcion' => 'Pago adelantado de mouse inalámbrico',
                'observaciones' => 'Abono recibido en efectivo en caja por anticipo de mouse inalámbrico. Cliente confirmó el pedido.',
                'comprobante' => 'MOV-0103',
                'adjunto' => null,
                'credito_fiscal' => 'No aplica',
                'monto' => 22.50,
                'usuario' => 'Martín Vásquez',
                'pago_a' => 'N/A',
                'estado' => 'aprobado',
                'sucursal' => $sucursal,
                'empleado' => '',
                'proveedor' => '',
                'aprobado_por' => 'Administrador',
                'creado_el' => '2026-12-15 16:20',
                'aprobado_el' => '2026-12-15 16:35',
            ],
            [
                'id' => 46082,
                'codigo' => '46082',
                'fecha' => '2026-12-14',
                'hora' => '17:50',
                'tipo' => 'salida',
                'categoria' => 'Retiro parcial a bóveda',
                'descripcion' => 'Traslado de excedente de efectivo a caja fuerte',
                'observaciones' => 'Traslado autorizado por administración para resguardo del excedente de efectivo del turno.',
                'comprobante' => 'MOV-0102',
                'adjunto' => null,
                'credito_fiscal' => 'No aplica',
                'monto' => -120.00,
                'usuario' => 'María Fernanda López',
                'pago_a' => 'N/A',
                'estado' => 'aprobado',
                'sucursal' => $sucursal,
                'empleado' => '',
                'proveedor' => '',
                'aprobado_por' => 'Administrador',
                'creado_el' => '2026-12-14 17:50',
                'aprobado_el' => '2026-12-14 18:05',
            ],
            [
                'id' => 46081,
                'codigo' => '46081',
                'fecha' => '2026-12-13',
                'hora' => '10:05',
                'tipo' => 'salida',
                'categoria' => 'Gasto / Papelería',
                'descripcion' => 'Compra de recibos y folders para caja',
                'observaciones' => 'Compra de papelería para reposición de recibos, folders y sobres de caja.',
                'comprobante' => 'MOV-0101',
                'adjunto' => null,
                'credito_fiscal' => 'No aplica',
                'monto' => -18.75,
                'usuario' => 'Administrador',
                'pago_a' => 'N/A',
                'estado' => 'aprobado',
                'sucursal' => $sucursal,
                'empleado' => '',
                'proveedor' => 'Librería Central',
                'aprobado_por' => 'María Fernanda López',
                'creado_el' => '2026-12-13 10:05',
                'aprobado_el' => '2026-12-13 10:20',
            ],
        ];
    }
}
