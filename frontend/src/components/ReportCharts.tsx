'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  BarChart3,
  Clock,
  CreditCard,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { formatBolivianos, SalesReportDTO, TurnoCajaDTO } from '@/lib/api';
import {
  buildCashShiftComparison,
  buildPaymentBreakdown,
  buildSalesTimeline,
  CashShiftChartItem,
  PaymentBreakdownItem,
  TimelinePoint,
} from '@/lib/reportAnalytics';

interface ReportChartsProps {
  report: SalesReportDTO;
  cashHistory: TurnoCajaDTO[];
  desde: string;
  hasta: string;
}

const PAYMENT_COLORS: Record<string, string> = {
  EFECTIVO: '#C91019',
  QR: '#FFBE25',
  TRANSFERENCIA: '#F36A13',
  TARJETA: '#632015',
};

const FALLBACK_COLORS = ['#C91019', '#FFBE25', '#F36A13', '#632015', '#16834B'];

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

interface TooltipPayloadItem<T> {
  payload?: T;
}

function TimelineTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<TooltipPayloadItem<TimelinePoint>>;
}) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;

  return (
    <div className="rounded-xl border border-[#EFC9A5] bg-[#FFF8EF] p-3 text-xs text-[#4B2118] shadow-lg">
      <p className="font-black uppercase tracking-wide text-[#C91019]">{item.label}</p>
      <div className="mt-1.5 space-y-1">
        <p className="flex items-center justify-between gap-4">
          <span className="text-[#785044]">Ingresos:</span>
          <span className="font-black">{formatBolivianos(item.ingresos)}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="text-[#785044]">Pedidos:</span>
          <span className="font-bold">{item.ventas}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="text-[#785044]">Ticket promedio:</span>
          <span className="font-bold">{formatBolivianos(item.ticketPromedio)}</span>
        </p>
      </div>
    </div>
  );
}

function PaymentTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<TooltipPayloadItem<PaymentBreakdownItem>>;
}) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;

  return (
    <div className="rounded-xl border border-[#EFC9A5] bg-[#FFF8EF] p-3 text-xs text-[#4B2118] shadow-lg">
      <p className="font-black uppercase text-[#C91019]">{item.metodo}</p>
      <div className="mt-1.5 space-y-1">
        <p className="flex items-center justify-between gap-4">
          <span className="text-[#785044]">Total cobrado:</span>
          <span className="font-black">{formatBolivianos(item.monto)}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="text-[#785044]">Participación:</span>
          <span className="font-bold">{item.porcentaje}%</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="text-[#785044]">Transacciones:</span>
          <span className="font-bold">{item.cantidadVentas}</span>
        </p>
      </div>
    </div>
  );
}

interface ProductChartRow {
  producto: string;
  nombreCorto: string;
  cantidad: number;
  ingresos: number;
}

function ProductTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<TooltipPayloadItem<ProductChartRow>>;
}) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;

  return (
    <div className="max-w-xs rounded-xl border border-[#EFC9A5] bg-[#FFF8EF] p-3 text-xs text-[#4B2118] shadow-lg">
      <p className="font-black text-[#4B2118]">{item.producto}</p>
      <div className="mt-1.5 space-y-1">
        <p className="flex items-center justify-between gap-4">
          <span className="text-[#785044]">Unidades vendidas:</span>
          <span className="font-black text-[#C91019]">{item.cantidad}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="text-[#785044]">Ingresos generados:</span>
          <span className="font-black">{formatBolivianos(item.ingresos)}</span>
        </p>
      </div>
    </div>
  );
}

function CashTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<TooltipPayloadItem<CashShiftChartItem>>;
}) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;

  return (
    <div className="rounded-xl border border-[#EFC9A5] bg-[#FFF8EF] p-3 text-xs text-[#4B2118] shadow-lg">
      <p className="font-black text-[#C91019]">Turno {item.turno}</p>
      <p className="text-[11px] text-[#785044]">{item.responsable} · {item.estado}</p>
      <div className="mt-2 space-y-1">
        <p className="flex items-center justify-between gap-4">
          <span className="text-[#785044]">Efectivo esperado:</span>
          <span className="font-bold">{formatBolivianos(item.esperado)}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="text-[#785044]">Efectivo contado:</span>
          <span className="font-bold">{formatBolivianos(item.contado)}</span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="text-[#785044]">Diferencia:</span>
          <span
            className={`font-black ${
              item.diferencia === 0
                ? 'text-emerald-700'
                : item.diferencia > 0
                  ? 'text-blue-700'
                  : 'text-red-700'
            }`}
          >
            {formatBolivianos(item.diferencia)}
          </span>
        </p>
      </div>
    </div>
  );
}

export function ReportCharts({ report, cashHistory, desde, hasta }: ReportChartsProps) {
  const isClient = useIsClient();
  const [productMetric, setProductMetric] = useState<'cantidad' | 'ingresos'>('cantidad');

  const timeline = useMemo(
    () => buildSalesTimeline(report, desde, hasta),
    [report, desde, hasta],
  );
  const paymentData = useMemo(() => buildPaymentBreakdown(report), [report]);
  const productData = useMemo<ProductChartRow[]>(() => {
    const sorted = [...(report.productos || [])].sort((a, b) =>
      productMetric === 'cantidad' ? b.cantidad - a.cantidad : b.ingresos - a.ingresos,
    );
    return sorted.slice(0, 8).map((item) => ({
      producto: item.producto,
      nombreCorto: item.producto.length > 22 ? `${item.producto.slice(0, 21)}…` : item.producto,
      cantidad: Number(item.cantidad || 0),
      ingresos: Number(Number(item.ingresos || 0).toFixed(2)),
    }));
  }, [report.productos, productMetric]);

  const cashChartData = useMemo(() => buildCashShiftComparison(cashHistory), [cashHistory]);
  const hasTimelineSales = timeline.points.some((point) => point.ingresos > 0 || point.ventas > 0);

  return (
    <div className="space-y-5">
      {/* Fila 1: Tendencia temporal + Métodos de pago */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Gráfico 1: Evolución de ingresos y pedidos */}
        <article className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-black uppercase text-[#4B2118]">
                {timeline.granularity === 'hora' ? (
                  <Clock className="h-4 w-4 text-[#C91019]" />
                ) : (
                  <TrendingUp className="h-4 w-4 text-[#C91019]" />
                )}
                {timeline.granularity === 'hora'
                  ? 'Evolución de ventas por hora'
                  : 'Evolución de ventas por día'}
              </h2>
              <p className="mt-0.5 text-xs text-[#785044]">
                Comparativa entre ingresos generados (Bs) y cantidad de pedidos completados.
              </p>
            </div>
            <span className="rounded-full border border-[#EFC9A5] bg-[#FFF1DF] px-2.5 py-1 text-[11px] font-bold text-[#632015]">
              {timeline.granularity === 'hora' ? 'Franja horaria · La Paz' : `${timeline.points.length} días`}
            </span>
          </div>

          {!hasTimelineSales ? (
            <div className="flex h-[270px] flex-col items-center justify-center rounded-xl border border-dashed border-[#EFC9A5] bg-[#FFF1DF]/60 p-6 text-center text-sm text-[#785044]">
              <BarChart3 className="mb-2 h-8 w-8 text-[#C91019]/50" />
              <p className="font-bold">Sin ventas registradas en este periodo</p>
              <p className="mt-1 text-xs">Prueba otro rango de fechas o selecciona los últimos 7 / 30 días.</p>
            </div>
          ) : !isClient ? (
            <div className="h-[270px] animate-pulse rounded-xl bg-[#FFF1DF]" />
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <ComposedChart data={timeline.points} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
                  <defs>
                    <linearGradient id="ingresosFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C91019" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#C91019" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFC9A5" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#785044', fontSize: 11, fontWeight: 600 }}
                    axisLine={{ stroke: '#EFC9A5' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fill: '#785044', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `Bs ${v}`}
                    width={62}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    allowDecimals={false}
                    tick={{ fill: '#632015', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={32}
                  />
                  <Tooltip content={<TimelineTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="ingresos"
                    name="Ingresos (Bs)"
                    stroke="#C91019"
                    strokeWidth={2.5}
                    fill="url(#ingresosFill)"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="ventas"
                    name="Pedidos"
                    stroke="#F36A13"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#FFBE25', stroke: '#632015', strokeWidth: 1.5 }}
                    activeDot={{ r: 5 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        {/* Gráfico 2: Distribución por métodos de pago (Dona) */}
        <article className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm xl:col-span-5">
          <div className="mb-4">
            <h2 className="flex items-center gap-2 font-black uppercase text-[#4B2118]">
              <CreditCard className="h-4 w-4 text-[#C91019]" />
              Distribución por método de pago
            </h2>
            <p className="mt-0.5 text-xs text-[#785044]">
              Participación porcentual y monto total recaudado por canal de cobro.
            </p>
          </div>

          {paymentData.length === 0 ? (
            <div className="flex h-[270px] flex-col items-center justify-center rounded-xl border border-dashed border-[#EFC9A5] bg-[#FFF1DF]/60 p-6 text-center text-sm text-[#785044]">
              <CreditCard className="mb-2 h-8 w-8 text-[#C91019]/50" />
              <p className="font-bold">Sin cobros registrados en este rango</p>
            </div>
          ) : !isClient ? (
            <div className="h-[270px] animate-pulse rounded-xl bg-[#FFF1DF]" />
          ) : (
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
              <div className="relative h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={paymentData}
                      dataKey="monto"
                      nameKey="metodo"
                      cx="50%"
                      cy="50%"
                      innerRadius={54}
                      outerRadius={84}
                      paddingAngle={3}
                      stroke="#FFF8EF"
                      strokeWidth={2}
                    >
                      {paymentData.map((entry, index) => (
                        <Cell
                          key={entry.metodo}
                          fill={PAYMENT_COLORS[entry.metodo] || FALLBACK_COLORS[index % FALLBACK_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<PaymentTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-bold uppercase text-[#785044]">Total</span>
                  <span className="text-sm font-black text-[#4B2118]">
                    {formatBolivianos(report.ingresos_totales)}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                {paymentData.map((entry, index) => {
                  const color =
                    PAYMENT_COLORS[entry.metodo] || FALLBACK_COLORS[index % FALLBACK_COLORS.length];
                  return (
                    <div
                      key={entry.metodo}
                      className="rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 font-black text-[#4B2118]">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full"
                            style={{ backgroundColor: color }}
                          />
                          {entry.metodo}
                        </span>
                        <span className="rounded-md bg-[#FFF8EF] px-2 py-0.5 font-black text-[#C91019]">
                          {entry.porcentaje}%
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[#785044]">
                        <span>{entry.cantidadVentas} pedido(s)</span>
                        <span className="font-bold text-[#4B2118]">{formatBolivianos(entry.monto)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </article>
      </div>

      {/* Fila 2: Top productos + Comparativa de arqueos de caja */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Gráfico 3: Ranking de productos */}
        <article className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-black uppercase text-[#4B2118]">
                <Award className="h-4 w-4 text-[#C91019]" />
                Top productos más vendidos
              </h2>
              <p className="mt-0.5 text-xs text-[#785044]">
                Desempeño de los 8 productos principales por unidades o ingresos.
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setProductMetric('cantidad')}
                className={`rounded-lg px-3 py-1 transition ${
                  productMetric === 'cantidad'
                    ? 'bg-[#C91019] text-white shadow-sm'
                    : 'text-[#4B2118] hover:text-[#C91019]'
                }`}
              >
                Unidades
              </button>
              <button
                type="button"
                onClick={() => setProductMetric('ingresos')}
                className={`rounded-lg px-3 py-1 transition ${
                  productMetric === 'ingresos'
                    ? 'bg-[#C91019] text-white shadow-sm'
                    : 'text-[#4B2118] hover:text-[#C91019]'
                }`}
              >
                Ingresos (Bs)
              </button>
            </div>
          </div>

          {productData.length === 0 ? (
            <div className="flex h-[270px] flex-col items-center justify-center rounded-xl border border-dashed border-[#EFC9A5] bg-[#FFF1DF]/60 p-6 text-center text-sm text-[#785044]">
              <Award className="mb-2 h-8 w-8 text-[#C91019]/50" />
              <p className="font-bold">No hay productos vendidos en este rango</p>
            </div>
          ) : !isClient ? (
            <div className="h-[270px] animate-pulse rounded-xl bg-[#FFF1DF]" />
          ) : (
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={productData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFC9A5" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: '#785044', fontSize: 11 }}
                    axisLine={{ stroke: '#EFC9A5' }}
                    tickLine={false}
                    tickFormatter={(v) => (productMetric === 'ingresos' ? `Bs ${v}` : String(v))}
                  />
                  <YAxis
                    type="category"
                    dataKey="nombreCorto"
                    width={138}
                    tick={{ fill: '#4B2118', fontSize: 11, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<ProductTooltip />} cursor={{ fill: '#FFF1DF' }} />
                  <Bar
                    dataKey={productMetric}
                    name={productMetric === 'cantidad' ? 'Unidades' : 'Ingresos (Bs)'}
                    radius={[0, 8, 8, 0]}
                    barSize={20}
                  >
                    {productData.map((entry, index) => (
                      <Cell
                        key={entry.producto}
                        fill={index === 0 ? '#C91019' : index < 3 ? '#F36A13' : '#FFBE25'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        {/* Gráfico 4: Comparativa de turnos de caja */}
        <article className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm xl:col-span-5">
          <div className="mb-4">
            <h2 className="flex items-center gap-2 font-black uppercase text-[#4B2118]">
              <Wallet className="h-4 w-4 text-[#C91019]" />
              Arqueo de turnos de caja
            </h2>
            <p className="mt-0.5 text-xs text-[#785044]">
              Comparación entre efectivo esperado y contado en las últimas sesiones.
            </p>
          </div>

          {cashChartData.length === 0 ? (
            <div className="flex h-[270px] flex-col items-center justify-center rounded-xl border border-dashed border-[#EFC9A5] bg-[#FFF1DF]/60 p-6 text-center text-sm text-[#785044]">
              <Wallet className="mb-2 h-8 w-8 text-[#C91019]/50" />
              <p className="font-bold">Aún no hay turnos de caja registrados</p>
            </div>
          ) : !isClient ? (
            <div className="h-[270px] animate-pulse rounded-xl bg-[#FFF1DF]" />
          ) : (
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={cashChartData} margin={{ top: 8, right: 12, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFC9A5" vertical={false} />
                  <XAxis
                    dataKey="turno"
                    tick={{ fill: '#785044', fontSize: 10, fontWeight: 600 }}
                    axisLine={{ stroke: '#EFC9A5' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#785044', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `Bs ${v}`}
                    width={58}
                  />
                  <Tooltip content={<CashTooltip />} cursor={{ fill: '#FFF1DF' }} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                  <Bar
                    dataKey="esperado"
                    name="Esperado (Bs)"
                    fill="#632015"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                  />
                  <Bar
                    dataKey="contado"
                    name="Contado (Bs)"
                    fill="#FFBE25"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
