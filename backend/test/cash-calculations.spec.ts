import { describe, expect, it } from 'vitest';
import { calculateCashTotals } from '../src/modules/turno_caja/cash-calculations';

describe('Cálculo de arqueo de caja', () => {
  it('excluye QR y otros pagos digitales del efectivo esperado', () => {
    const result = calculateCashTotals(100, [
      { total: 50, metodo_pago: 'EFECTIVO', estado_venta: 'REGISTRADA' },
      { total: 70, metodo_pago: 'QR', estado_venta: 'REGISTRADA' },
      { total: 30, metodo_pago: 'TRANSFERENCIA', estado_venta: 'REGISTRADA' },
      { total: 20, metodo_pago: 'TARJETA', estado_venta: 'REGISTRADA' },
    ], []);
    expect(result.total_ventas).toBe(170);
    expect(result.ventas_qr).toBe(70);
    expect(result.efectivo_esperado).toBe(150);
  });

  it('suma ingresos y egresos en efectivo sin volver a sumar movimientos de ventas', () => {
    const result = calculateCashTotals(100, [
      { total: 50, metodo_pago: 'EFECTIVO', estado_venta: 'REGISTRADA' },
      { total: 40, metodo_pago: 'EFECTIVO', estado_venta: 'ANULADA' },
    ], [
      { monto: 50, tipo_movimiento: 'INGRESO', id_venta: 12 },
      { monto: 20, tipo_movimiento: 'INGRESO', id_venta: null },
      { monto: 5, tipo_movimiento: 'EGRESO', id_venta: null },
    ]);
    expect(result.total_ingresos_efectivo).toBe(20);
    expect(result.total_egresos_efectivo).toBe(5);
    expect(result.efectivo_esperado).toBe(165);
  });
});
