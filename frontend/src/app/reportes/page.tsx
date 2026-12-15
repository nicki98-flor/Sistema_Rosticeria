'use client';

import { useEffect, useMemo, useState } from 'react';
import { Header } from '@/components/Header';
import { Sidebar } from '@/components/Sidebar';
import { AuthGuard } from '@/components/AuthGuard';
import { ReportCharts } from '@/components/ReportCharts';
import {
  fetchCashHistory,
  fetchSalesReport,
  formatBolivianos,
  SalesReportDTO,
  TurnoCajaDTO,
} from '@/lib/api';
import {
  computeReportMetrics,
  formatLaPazDate,
  shiftLaPazDate,
} from '@/lib/reportAnalytics';
import { downloadSalesReportPdf } from '@/lib/reportPdf';
import {
  Award,
  BarChart3,
  CalendarRange,
  DollarSign,
  Download,
  FileDown,
  Receipt,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';

export default function ReportesPage() {
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [report, setReport] = useState<SalesReportDTO | null>(null);
  const [cashHistory, setCashHistory] = useState<TurnoCajaDTO[]>([]);
  const [busy, setBusy] = useState(true);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [error, setError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // Rangos rápidos calculados tras el montaje para no evaluar la fecha durante el prerender.
  const [presets, setPresets] = useState({
    today: '',
    sevenDaysAgo: '',
    thirtyDaysAgo: '',
    monthStart: '',
  });

  useEffect(() => {
    const now = new Date();
    const today = formatLaPazDate(now);
    void Promise.resolve().then(() => {
      setPresets({
        today,
        sevenDaysAgo: shiftLaPazDate(now, -6),
        thirtyDaysAgo: shiftLaPazDate(now, -29),
        monthStart: `${today.slice(0, 8)}01`,
      });
    });
  }, []);

  async function load() {
    setBusy(true);
    setError('');
    try {
      const [sales, history] = await Promise.all([
        fetchSalesReport(desde, hasta),
        fetchCashHistory(),
      ]);
      setReport(sales);
      setCashHistory(history);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Error al cargar reportes.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!desde || !hasta) {
      const initialDate = formatLaPazDate(new Date());
      void Promise.resolve().then(() => {
        setDesde((value) => value || initialDate);
        setHasta((value) => value || initialDate);
      });
      return;
    }

    let mounted = true;
    Promise.all([fetchSalesReport(desde, hasta), fetchCashHistory()])
      .then(([sales, history]) => {
        if (mounted) {
          setReport(sales);
          setCashHistory(history);
        }
      })
      .catch((reason: unknown) => {
        if (mounted) {
          setError(reason instanceof Error ? reason.message : 'Error al cargar reportes.');
        }
      })
      .finally(() => {
        if (mounted) setBusy(false);
      });

    return () => {
      mounted = false;
    };
  }, [desde, hasta]);

  const applyPreset = (preset: 'today' | '7d' | '30d' | 'month') => {
    const now = new Date();
    const todayStr = formatLaPazDate(now);
    setBusy(true);
    setError('');
    if (preset === 'today') {
      setDesde(todayStr);
      setHasta(todayStr);
    } else if (preset === '7d') {
      setDesde(shiftLaPazDate(now, -6));
      setHasta(todayStr);
    } else if (preset === '30d') {
      setDesde(shiftLaPazDate(now, -29));
      setHasta(todayStr);
    } else {
      setDesde(`${todayStr.slice(0, 8)}01`);
      setHasta(todayStr);
    }
  };

  const metrics = useMemo(() => (report ? computeReportMetrics(report) : null), [report]);

  const exportCsv = () => {
    if (!report || !metrics) return;
    const rows = [
      ['Sistema', 'Broaster Express'],
      ['Reporte', 'Ventas, productos y caja'],
      ['Desde', desde],
      ['Hasta', hasta],
      ['Generado', new Date().toLocaleString()],
      [],
      ['Indicador', 'Valor'],
      ['Cantidad de ventas', String(report.cantidad_ventas)],
      ['Ingresos totales', String(report.ingresos_totales)],
      ['Ticket promedio', String(metrics.ticketPromedio)],
      ['Unidades vendidas', String(metrics.totalUnidades)],
      [],
      ['Método de pago', 'Total'],
      ...report.metodos_pago.map((item) => [item.metodo, String(item.monto)]),
      [],
      ['Producto', 'Cantidad', 'Ingresos'],
      ...report.productos.map((item) => [
        item.producto,
        String(item.cantidad),
        String(item.ingresos),
      ]),
      [],
      ['Sesiones de caja'],
      ['Apertura', 'Responsable', 'Estado', 'Efectivo esperado', 'Contado', 'Diferencia'],
      ...cashHistory.map((shift) => [
        shift.fecha_apertura,
        shift.usuario_apertura?.nombre_completo || shift.usuario_apertura?.correo || '',
        shift.estado,
        String(shift.monto_esperado ?? ''),
        String(shift.monto_contado ?? ''),
        String(shift.diferencia ?? ''),
      ]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    link.download = `reporte-ventas-${desde}-${hasta}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const exportPdf = async () => {
    if (!report) return;
    setPdfBusy(true);
    setError('');
    try {
      await downloadSalesReportPdf(report, cashHistory, desde, hasta);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? `No se pudo generar el PDF: ${reason.message}`
          : 'No se pudo generar el PDF.',
      );
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <AuthGuard>
      <div className="app-shell min-h-screen flex flex-col bg-[#FFF1DF] text-[#4B2118] font-sans">
        <Header
          mobileMenuOpen={mobileMenuOpen}
          onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
        />
        <div className="flex-1 flex">
          <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
            {/* Cabecera */}
            <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[#C91019]">
                  <BarChart3 className="w-5 h-5" />
                  <span className="text-xs font-black uppercase tracking-wider">
                    Inteligencia comercial
                  </span>
                </div>
                <h1 className="mt-1 text-2xl sm:text-3xl font-black uppercase">
                  Reportes y estadísticas
                </h1>
                <p className="text-sm text-[#785044]">
                  Análisis interactivo de ventas, canales de pago, productos y arqueos de caja.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 no-print">
                <button
                  onClick={exportCsv}
                  disabled={!report}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#EFC9A5] bg-[#FFF8EF] px-4 py-2 text-sm font-bold transition hover:bg-[#FFE5AE] disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  Excel / CSV
                </button>
                <button
                  onClick={() => void exportPdf()}
                  disabled={!report || busy || pdfBusy}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C91019] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#632015] disabled:cursor-wait disabled:opacity-50"
                >
                  <FileDown className={`w-4 h-4 ${pdfBusy ? 'animate-bounce' : ''}`} />
                  {pdfBusy ? 'Generando PDF…' : 'Descargar PDF'}
                </button>
              </div>
            </section>

            {/* Filtros de fecha y atajos rápidos */}
            <section className="flex flex-col gap-3 rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-4 shadow-sm no-print lg:flex-row lg:items-end lg:justify-between">
              <div className="flex flex-wrap items-end gap-3">
                <label className="text-xs font-bold text-[#4B2118]">
                  Desde
                  <input
                    type="date"
                    value={desde}
                    onChange={(e) => setDesde(e.target.value)}
                    className="mt-1 block rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] px-3 py-2 text-sm outline-none focus:border-[#C91019]"
                  />
                </label>
                <label className="text-xs font-bold text-[#4B2118]">
                  Hasta
                  <input
                    type="date"
                    value={hasta}
                    onChange={(e) => setHasta(e.target.value)}
                    className="mt-1 block rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] px-3 py-2 text-sm outline-none focus:border-[#C91019]"
                  />
                </label>
                <button
                  onClick={() => void load()}
                  disabled={busy || desde > hasta}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C91019] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#632015] disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
                  Actualizar
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 inline-flex items-center gap-1 text-xs font-bold text-[#785044]">
                  <CalendarRange className="h-3.5 w-3.5 text-[#C91019]" />
                  Rango rápido:
                </span>
                {[
                  { id: 'today' as const, label: 'Hoy', active: desde === presets.today && hasta === presets.today },
                  {
                    id: '7d' as const,
                    label: '7 días',
                    active: desde === presets.sevenDaysAgo && hasta === presets.today,
                  },
                  {
                    id: '30d' as const,
                    label: '30 días',
                    active: desde === presets.thirtyDaysAgo && hasta === presets.today,
                  },
                  {
                    id: 'month' as const,
                    label: 'Este mes',
                    active: desde === presets.monthStart && hasta === presets.today,
                  },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                      preset.active
                        ? 'border-[#C91019] bg-[#C91019] text-white'
                        : 'border-[#EFC9A5] bg-[#FFF1DF] text-[#4B2118] hover:bg-[#FFE5AE]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </section>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            {busy && (
              <div className="flex items-center gap-2 rounded-xl border border-[#EFC9A5] bg-[#FFF8EF] p-4 text-sm text-[#785044]">
                <RefreshCw className="h-4 w-4 animate-spin text-[#C91019]" />
                <span>Consultando estadísticas reales de ventas y caja…</span>
              </div>
            )}

            {!busy && report && metrics && (
              <>
                {/* 4 Tarjetas KPI */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <article className="rounded-2xl border border-[#B90D17] bg-gradient-to-br from-[#E21B19] to-[#C91019] p-5 text-white shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wide text-white/85">
                        Ingresos registrados
                      </p>
                      <DollarSign className="h-5 w-5 text-[#FFBE25]" />
                    </div>
                    <p className="mt-2 text-3xl font-black">
                      {formatBolivianos(report.ingresos_totales)}
                    </p>
                    <p className="mt-1 text-xs text-white/80">
                      Periodo {desde} al {hasta}
                    </p>
                  </article>

                  <article className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wide text-[#785044]">
                        Ventas completadas
                      </p>
                      <Receipt className="h-5 w-5 text-[#C91019]" />
                    </div>
                    <p className="mt-2 text-3xl font-black text-[#4B2118]">
                      {report.cantidad_ventas}
                    </p>
                    <p className="mt-1 text-xs text-[#785044]">
                      {metrics.totalUnidades} unidad(es) despachadas
                    </p>
                  </article>

                  <article className="rounded-2xl border border-[#F5B82D] bg-gradient-to-br from-[#FFCF48] to-[#FFBE25] p-5 text-[#4B2118] shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wide text-[#632015]/80">
                        Ticket promedio
                      </p>
                      <ShoppingBag className="h-5 w-5 text-[#632015]" />
                    </div>
                    <p className="mt-2 text-3xl font-black">
                      {formatBolivianos(metrics.ticketPromedio)}
                    </p>
                    <p className="mt-1 text-xs text-[#632015]/80">
                      Promedio de {metrics.unidadesPorPedido} prod. por pedido
                    </p>
                  </article>

                  <article className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wide text-[#785044]">
                        Producto estrella
                      </p>
                      <Award className="h-5 w-5 text-[#F36A13]" />
                    </div>
                    <p className="mt-2 truncate text-lg font-black text-[#4B2118]">
                      {metrics.topProducto ? metrics.topProducto.producto : 'Sin ventas'}
                    </p>
                    <p className="mt-1 text-xs text-[#785044]">
                      {metrics.topProducto
                        ? `${metrics.topProducto.cantidad} uds · ${formatBolivianos(metrics.topProducto.ingresos)}`
                        : 'Sin registros en este rango'}
                    </p>
                  </article>
                </section>

                {/* Gráficos estadísticos interactivos */}
                <ReportCharts
                  report={report}
                  cashHistory={cashHistory}
                  desde={desde}
                  hasta={hasta}
                />

                {/* Tabla detalle de productos */}
                <section className="overflow-x-auto rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-black uppercase text-[#4B2118]">
                        Rendimiento detallado por producto
                      </h2>
                      <p className="text-xs text-[#785044]">
                        Participación sobre el total de ingresos en el rango consultado.
                      </p>
                    </div>
                    <span className="rounded-full border border-[#EFC9A5] bg-[#FFF1DF] px-3 py-1 text-xs font-bold text-[#632015]">
                      {report.productos.length} producto(s)
                    </span>
                  </div>
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="border-b border-[#EFC9A5] text-xs uppercase text-[#785044]">
                      <tr>
                        <th className="py-2">#</th>
                        <th>Producto</th>
                        <th className="text-right">Unidades</th>
                        <th className="text-right">Ingresos</th>
                        <th className="text-right">% Ingresos</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.productos.map((item, idx) => {
                        const share =
                          report.ingresos_totales > 0
                            ? ((Number(item.ingresos) / Number(report.ingresos_totales)) * 100).toFixed(1)
                            : '0.0';
                        return (
                          <tr
                            key={item.producto}
                            className="border-b border-[#EFC9A5]/70 last:border-0"
                          >
                            <td className="py-2.5 font-mono text-xs text-[#785044]">{idx + 1}</td>
                            <td className="py-2.5 font-bold text-[#4B2118]">{item.producto}</td>
                            <td className="py-2.5 text-right font-semibold">{item.cantidad}</td>
                            <td className="py-2.5 text-right font-black text-[#C91019]">
                              {formatBolivianos(item.ingresos)}
                            </td>
                            <td className="py-2.5 text-right font-mono text-xs font-bold text-[#632015]">
                              {share}%
                            </td>
                          </tr>
                        );
                      })}
                      {report.productos.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-5 text-center text-[#785044]">
                            No se vendieron productos en el rango seleccionado.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </section>

                {/* Sesiones de caja recientes */}
                <section className="overflow-x-auto rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm">
                  <h2 className="mb-4 font-black uppercase text-[#4B2118]">
                    Sesiones de caja recientes
                  </h2>
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="border-b border-[#EFC9A5] text-xs uppercase text-[#785044]">
                      <tr>
                        <th className="py-2">Apertura</th>
                        <th>Responsable</th>
                        <th>Estado</th>
                        <th>Efectivo esperado</th>
                        <th>Contado</th>
                        <th>Diferencia</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cashHistory.map((shift) => (
                        <tr
                          key={shift.id_turno_caja}
                          className="border-b border-[#EFC9A5]/70 last:border-0"
                        >
                          <td className="py-3">
                            {new Date(shift.fecha_apertura).toLocaleString()}
                          </td>
                          <td>
                            {shift.usuario_apertura?.nombre_completo ||
                              shift.usuario_apertura?.correo ||
                              '—'}
                          </td>
                          <td>{shift.estado}</td>
                          <td>{formatBolivianos(shift.monto_esperado ?? 0)}</td>
                          <td>
                            {shift.monto_contado == null
                              ? '—'
                              : formatBolivianos(shift.monto_contado)}
                          </td>
                          <td>
                            {shift.diferencia == null ? '—' : formatBolivianos(shift.diferencia)}
                          </td>
                        </tr>
                      ))}
                      {cashHistory.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-5 text-center text-[#785044]">
                            Aún no hay sesiones de caja.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </section>
              </>
            )}
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
