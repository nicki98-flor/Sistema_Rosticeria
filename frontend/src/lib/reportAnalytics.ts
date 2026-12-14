import type { SalesReportDTO, TurnoCajaDTO } from './api';

const TIMEZONE = 'America/La_Paz';

export interface ReportMetrics {
  ticketPromedio: number;
  totalUnidades: number;
  unidadesPorPedido: number;
  topProducto: { producto: string; cantidad: number; ingresos: number } | null;
}

export interface TimelinePoint {
  key: string;
  label: string;
  ingresos: number;
  ventas: number;
  ticketPromedio: number;
}

export interface SalesTimeline {
  granularity: 'hora' | 'dia';
  points: TimelinePoint[];
}

export interface PaymentBreakdownItem {
  metodo: string;
  monto: number;
  cantidadVentas: number;
  porcentaje: number;
}

export interface CashShiftChartItem {
  turno: string;
  responsable: string;
  estado: string;
  esperado: number;
  contado: number;
  diferencia: number;
}

function getLaPazParts(dateInput: string | Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(dateInput));

  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    shortDate: `${map.day}/${map.month}`,
    hour: Number(map.hour ?? 0),
  };
}

export function formatLaPazDate(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(date);
}

export function shiftLaPazDate(baseDate: Date, deltaDays: number): string {
  const shifted = new Date(baseDate.getTime() + deltaDays * 24 * 60 * 60 * 1000);
  return formatLaPazDate(shifted);
}

export function computeReportMetrics(report: SalesReportDTO): ReportMetrics {
  const totalUnidades = report.productos.reduce((sum, item) => sum + Number(item.cantidad || 0), 0);
  const cantidadVentas = Number(report.cantidad_ventas || 0);
  const ingresos = Number(report.ingresos_totales || 0);

  return {
    ticketPromedio: cantidadVentas > 0 ? Number((ingresos / cantidadVentas).toFixed(2)) : 0,
    totalUnidades,
    unidadesPorPedido: cantidadVentas > 0 ? Number((totalUnidades / cantidadVentas).toFixed(1)) : 0,
    topProducto: report.productos.length > 0 ? report.productos[0] : null,
  };
}

export function buildSalesTimeline(
  report: SalesReportDTO,
  desde: string,
  hasta: string,
): SalesTimeline {
  const isSingleDay = Boolean(desde && hasta && desde === hasta);

  if (isSingleDay) {
    const byHour = new Map<number, { ingresos: number; ventas: number }>();
    let minHour = 23;
    let maxHour = 0;

    for (const sale of report.ventas || []) {
      const { hour } = getLaPazParts(sale.fecha_venta);
      minHour = Math.min(minHour, hour);
      maxHour = Math.max(maxHour, hour);
      const current = byHour.get(hour) || { ingresos: 0, ventas: 0 };
      current.ingresos += Number(sale.total || 0);
      current.ventas += 1;
      byHour.set(hour, current);
    }

    const startHour = byHour.size > 0 ? Math.min(minHour, 9) : 9;
    const endHour = byHour.size > 0 ? Math.max(maxHour, 21) : 21;
    const points: TimelinePoint[] = [];

    for (let h = startHour; h <= endHour; h += 1) {
      const bucket = byHour.get(h) || { ingresos: 0, ventas: 0 };
      const label = `${String(h).padStart(2, '0')}:00`;
      points.push({
        key: label,
        label,
        ingresos: Number(bucket.ingresos.toFixed(2)),
        ventas: bucket.ventas,
        ticketPromedio: bucket.ventas > 0 ? Number((bucket.ingresos / bucket.ventas).toFixed(2)) : 0,
      });
    }

    return { granularity: 'hora', points };
  }

  const byDay = new Map<string, { ingresos: number; ventas: number }>();
  for (const sale of report.ventas || []) {
    const { dateKey } = getLaPazParts(sale.fecha_venta);
    const current = byDay.get(dateKey) || { ingresos: 0, ventas: 0 };
    current.ingresos += Number(sale.total || 0);
    current.ventas += 1;
    byDay.set(dateKey, current);
  }

  const points: TimelinePoint[] = [];
  if (desde && hasta && desde <= hasta) {
    const start = new Date(`${desde}T12:00:00Z`);
    const end = new Date(`${hasta}T12:00:00Z`);
    const totalDays = Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1;

    if (totalDays > 0 && totalDays <= 90) {
      for (let i = 0; i < totalDays; i += 1) {
        const cursor = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
        const key = cursor.toISOString().slice(0, 10);
        const [, month, day] = key.split('-');
        const bucket = byDay.get(key) || { ingresos: 0, ventas: 0 };
        points.push({
          key,
          label: `${day}/${month}`,
          ingresos: Number(bucket.ingresos.toFixed(2)),
          ventas: bucket.ventas,
          ticketPromedio: bucket.ventas > 0 ? Number((bucket.ingresos / bucket.ventas).toFixed(2)) : 0,
        });
      }
      return { granularity: 'dia', points };
    }
  }

  for (const [key, bucket] of [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const [, month, day] = key.split('-');
    points.push({
      key,
      label: `${day}/${month}`,
      ingresos: Number(bucket.ingresos.toFixed(2)),
      ventas: bucket.ventas,
      ticketPromedio: bucket.ventas > 0 ? Number((bucket.ingresos / bucket.ventas).toFixed(2)) : 0,
    });
  }

  return { granularity: 'dia', points };
}

export function buildPaymentBreakdown(report: SalesReportDTO): PaymentBreakdownItem[] {
  const counts = new Map<string, number>();
  for (const sale of report.ventas || []) {
    counts.set(sale.metodo_pago, (counts.get(sale.metodo_pago) || 0) + 1);
  }

  const totalMonto = Number(report.ingresos_totales || 0);
  return [...(report.metodos_pago || [])]
    .sort((a, b) => Number(b.monto) - Number(a.monto))
    .map((item) => {
      const monto = Number(item.monto || 0);
      return {
        metodo: item.metodo,
        monto: Number(monto.toFixed(2)),
        cantidadVentas: counts.get(item.metodo) || 0,
        porcentaje: totalMonto > 0 ? Number(((monto / totalMonto) * 100).toFixed(1)) : 0,
      };
    });
}

export function buildCashShiftComparison(cashHistory: TurnoCajaDTO[]): CashShiftChartItem[] {
  return [...(cashHistory || [])]
    .slice(0, 8)
    .reverse()
    .map((shift) => {
      const { shortDate } = getLaPazParts(shift.fecha_apertura);
      const esperado = Number(shift.monto_esperado ?? 0);
      const contado = shift.monto_contado == null ? esperado : Number(shift.monto_contado);
      const diferencia = shift.diferencia == null ? 0 : Number(shift.diferencia);
      return {
        turno: `#${shift.id_turno_caja} (${shortDate})`,
        responsable:
          shift.usuario_apertura?.nombre_completo || shift.usuario_apertura?.correo || 'Personal',
        estado: shift.estado,
        esperado: Number(esperado.toFixed(2)),
        contado: Number(contado.toFixed(2)),
        diferencia: Number(diferencia.toFixed(2)),
      };
    });
}
