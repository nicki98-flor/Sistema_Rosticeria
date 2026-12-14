export interface CashSale {
  total: number | string;
  metodo_pago: string;
  estado_venta: string;
}

export interface CashMovement {
  monto: number | string;
  tipo_movimiento: string;
  id_venta: number | null;
  metodo_pago?: string | null;
}

export function calculateCashTotals(montoInicial: number | string, sales: CashSale[], movements: CashMovement[]) {
  const completedSales = sales.filter((sale) => sale.estado_venta === 'REGISTRADA');
  const manualCashMovements = movements.filter((movement) => movement.id_venta == null);
  const salesByMethod = (method: string) => Number(completedSales
    .filter((sale) => sale.metodo_pago === method)
    .reduce((sum, sale) => sum + Number(sale.total), 0).toFixed(2));
  const totalIngresos = Number(manualCashMovements
    .filter((movement) => movement.tipo_movimiento === 'INGRESO' && (!movement.metodo_pago || movement.metodo_pago === 'EFECTIVO'))
    .reduce((sum, movement) => sum + Number(movement.monto), 0).toFixed(2));
  const totalEgresos = Number(manualCashMovements
    .filter((movement) => movement.tipo_movimiento === 'EGRESO' && (!movement.metodo_pago || movement.metodo_pago === 'EFECTIVO'))
    .reduce((sum, movement) => sum + Number(movement.monto), 0).toFixed(2));
  const initial = Number(montoInicial);
  const efectivoEsperado = Number((initial + salesByMethod('EFECTIVO') + totalIngresos - totalEgresos).toFixed(2));
  return {
    monto_inicial: initial,
    ventas_efectivo: salesByMethod('EFECTIVO'),
    ventas_qr: salesByMethod('QR'),
    ventas_transferencia: salesByMethod('TRANSFERENCIA'),
    ventas_tarjeta: salesByMethod('TARJETA'),
    total_ventas: Number(completedSales.reduce((sum, sale) => sum + Number(sale.total), 0).toFixed(2)),
    total_ingresos_efectivo: totalIngresos,
    total_egresos_efectivo: totalEgresos,
    efectivo_esperado: efectivoEsperado,
    saldo_efectivo_estimado: efectivoEsperado,
  };
}
