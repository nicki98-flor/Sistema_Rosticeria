'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Header } from '@/components/Header';
import { Sidebar } from '@/components/Sidebar';
import { AuthGuard } from '@/components/AuthGuard';
import { CategoriaDTO, fetchActiveShift, fetchCategoriesWithProducts, fetchSalesReport, fetchShiftSummary, formatBolivianos, SalesReportDTO, ShiftSummaryResponse, TurnoCajaDTO, UsuarioDTO } from '@/lib/api';
import { getSessionUser, isUserAdmin } from '@/lib/auth';
import { Archive, ArrowRight, Banknote, BarChart3, Box, Clock3, Layers, QrCode, ShieldCheck, ShoppingCart, Store, Users, WalletCards } from 'lucide-react';

const localDate = () => {
  const parts = new Intl.DateTimeFormat('en', { timeZone: 'America/La_Paz', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${value.year}-${value.month}-${value.day}`;
};

export default function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<UsuarioDTO | null>(null);
  const [activeShift, setActiveShift] = useState<TurnoCajaDTO | null>(null);
  const [report, setReport] = useState<SalesReportDTO | null>(null);
  const [cashSummary, setCashSummary] = useState<ShiftSummaryResponse['resumen']>(null);
  const [categories, setCategories] = useState<CategoriaDTO[]>([]);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const user = getSessionUser();
    void Promise.resolve().then(() => setCurrentUser(user));
    const admin = isUserAdmin();
    const jobs = [
      fetchActiveShift().then((value) => { setActiveShift(value); }).catch(() => 'No se pudo consultar el turno de caja.'),
      fetchCategoriesWithProducts().then(setCategories).catch(() => 'No se pudo cargar el catálogo.'),
      fetchShiftSummary().then((value) => { setCashSummary(value.resumen); }).catch(() => 'No se pudo cargar el resumen de caja.'),
      ...(admin ? [fetchSalesReport(localDate(), localDate()).then(setReport).catch((error: unknown) => error instanceof Error ? error.message : 'No se pudo cargar el reporte de ventas de hoy.')] : []),
    ];
    void Promise.all(jobs).then((results) => {
      const errors = results.filter((result): result is string => typeof result === 'string');
      if (errors.length) setLoadError(errors.join(' '));
    });
  }, []);

  const isAdmin = currentUser?.rol?.toUpperCase() === 'ADMINISTRADOR';
  const inventoryStats = useMemo(() => {
    const products = categories.flatMap((category) => category.productos || []).filter((product) => product.tipo_producto !== 'INSUMO' && product.controla_stock);
    const configured = products.filter((product) => product.stock_configurado);
    return {
      low: configured.filter((product) => Number(product.stock_actual) > 0 && Number(product.stock_actual) <= Number(product.stock_minimo)).length,
      empty: configured.filter((product) => Number(product.stock_actual) === 0).length,
      pending: products.filter((product) => !product.stock_configurado).length,
    };
  }, [categories]);

  const salesTotal = report?.ingresos_totales ?? cashSummary?.total_ventas ?? null;
  const cashTotal = report?.metodos_pago.find((row) => row.metodo === 'EFECTIVO')?.monto ?? cashSummary?.ventas_efectivo ?? null;
  const qrTotal = report?.metodos_pago.find((row) => row.metodo === 'QR')?.monto ?? cashSummary?.ventas_qr ?? null;
  const orderCount = report?.cantidad_ventas ?? null;

  const shortcuts = [
    { title: 'Control de Caja', detail: 'Apertura, movimientos, arqueo y cierres', href: '/caja', icon: WalletCards, tone: 'text-[#C91019] bg-[#FFE5AE]' },
    { title: 'Punto de Venta', detail: activeShift ? 'Tomar pedidos y emitir tickets' : 'Requiere caja abierta', href: '/pos', icon: ShoppingCart, tone: 'text-[#632015] bg-[#FFBE25]', disabled: !activeShift },
    { title: 'Catálogo', detail: 'Productos, precios y disponibilidad', href: '/catalogo', icon: Layers, tone: 'text-[#E21B19] bg-[#FFE5AE]' },
    ...(isAdmin ? [
      { title: 'Inventario', detail: 'Existencias, ajustes de stock, insumos y recetas', href: '/inventario', icon: Archive, tone: 'text-[#632015] bg-[#FFE5AE]' },
      { title: 'Reportes', detail: 'Ventas, métodos de pago y caja', href: '/reportes', icon: BarChart3, tone: 'text-[#F36A13] bg-[#FFD18A]' },
      { title: 'Usuarios', detail: 'Cuentas, roles y acceso', href: '/usuarios', icon: Users, tone: 'text-[#C91019] bg-[#FFE5AE]' },
    ] : []),
  ];

  return <AuthGuard><div className="app-shell min-h-screen bg-[#FFF1DF] text-[#4B2118]">
    <Header mobileMenuOpen={mobileMenuOpen} onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)} />
    <div className="flex min-h-[calc(100vh-4rem)]"><Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)}/>
      <main className="mx-auto min-w-0 w-full max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
        <header className="relative isolate flex flex-col gap-4 overflow-hidden rounded-[20px] border border-[#EFC9A5] bg-gradient-to-r from-[#FFF8EF] via-[#FFF8EF] to-[#FFE5AE] p-5 shadow-[0_8px_24px_rgb(99_32_21_/_8%)] sm:min-h-[116px] sm:flex-row sm:items-center sm:justify-between">
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-[18%] hidden w-56 opacity-90 sm:block"><Image src="/images/products/pollo-broaster.jpg" alt="" fill sizes="224px" className="object-cover object-center [mask-image:linear-gradient(to_right,transparent,black_30%)]" unoptimized/></div>
          <div className="relative z-10 flex min-w-0 items-center gap-4 sm:max-w-[64%]"><div className="relative h-14 w-14 shrink-0"><Image src="/logo-broaster.png" alt="Broaster Express" fill sizes="56px" className="object-contain" unoptimized/></div><div className="min-w-0"><p className="text-xs font-black uppercase tracking-wider text-[#C91019]">Panel operativo · Sucursal Central</p><h1 className="mt-0.5 text-2xl font-black leading-tight sm:text-3xl">Hola, {currentUser?.nombres || currentUser?.nombre_completo || 'equipo'}</h1><p className="mt-0.5 text-sm text-[#785044]">{currentUser?.rol || 'Colaborador'} · Resumen de actividad real</p></div></div>
          <Link href="/caja" className={`relative z-10 inline-flex shrink-0 items-center gap-2 self-start rounded-xl border px-3.5 py-2.5 text-sm font-bold shadow-sm sm:self-auto ${activeShift ? 'border-green-200 bg-[#E4F8E9] text-green-900' : 'border-amber-300 bg-[#FFF1DF] text-[#632015]'}`}><span className={`h-2.5 w-2.5 rounded-full ${activeShift ? 'bg-[#16834B]' : 'bg-[#FF9416]'}`}/>{activeShift ? `Caja abierta · Turno #${activeShift.id_turno_caja}` : 'Caja cerrada · Abrir turno'}<ArrowRight className="h-4 w-4"/></Link>
        </header>

        {loadError && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Algunos indicadores no están disponibles: {loadError}</p>}

        <section aria-label="Indicadores del día" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { title: 'Ventas de hoy', value: salesTotal == null ? '—' : formatBolivianos(salesTotal), icon: Store, accent: 'text-white', surface: 'border-[#B90D17] bg-gradient-to-br from-[#E21B19] to-[#C91019] text-white', detail: 'text-white/80' },
            { title: 'Efectivo', value: cashTotal == null ? '—' : formatBolivianos(cashTotal), icon: Banknote, accent: 'text-[#632015]', surface: 'border-[#F5B82D] bg-gradient-to-br from-[#FFCF48] to-[#FFBE25] text-[#4B2118]', detail: 'text-[#632015]/75' },
            { title: 'QR', value: qrTotal == null ? '—' : formatBolivianos(qrTotal), icon: QrCode, accent: 'text-[#E21B19]', surface: 'border-[#EFC9A5] bg-[#FFF8EF] text-[#4B2118]', detail: 'text-[#785044]' },
            { title: 'Pedidos', value: orderCount == null ? 'Turno actual' : String(orderCount), icon: ShoppingCart, accent: 'text-[#632015]', surface: 'border-[#EFC9A5] bg-gradient-to-br from-[#FFF8EF] to-[#FFE5AE] text-[#4B2118]', detail: 'text-[#785044]' },
          ].map((metric) => <article key={metric.title} className={`relative min-w-0 overflow-hidden rounded-2xl border p-4 shadow-[0_6px_16px_rgb(99_32_21_/_10%)] transition hover:-translate-y-0.5 hover:shadow-md sm:p-5 ${metric.surface}`}><div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -right-5 h-24 w-24 rounded-full border-[10px] border-current opacity-[.07]"/><div className="relative flex items-center justify-between gap-2"><span className="text-xs font-bold uppercase tracking-wide opacity-90">{metric.title}</span><metric.icon className={`h-5 w-5 shrink-0 ${metric.accent}`}/></div><p className="relative mt-3 truncate text-xl font-black sm:text-2xl">{metric.value}</p><p className={`relative mt-1 text-[11px] ${metric.detail}`}>{isAdmin ? 'Datos del día · La Paz' : activeShift ? 'Datos agregados del turno' : 'Sin turno abierto'}</p></article>)}
        </section>

        <section className="space-y-3"><div className="flex items-end justify-between gap-3"><div><h2 className="text-lg font-black">Operaciones rápidas</h2><p className="text-sm text-[#785044]">Accesos según tu perfil y el estado de caja.</p></div></div><div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{shortcuts.map((item) => {
          const content = <><span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${item.tone}`}><item.icon className="h-5 w-5"/></span><span className="min-w-0 flex-1"><span className="block truncate font-bold">{item.title}</span><span className="mt-0.5 block text-xs leading-5 text-[#785044]">{item.detail}</span></span><ArrowRight className="h-4 w-4 shrink-0 text-[#785044]"/></>;
          const className = `group flex min-w-0 items-center gap-4 rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-4 shadow-sm transition ${item.disabled ? 'cursor-not-allowed opacity-60' : 'hover:-translate-y-0.5 hover:shadow-md'}`;
          return item.disabled
            ? <div key={item.title} aria-disabled="true" title="Abre una caja para habilitar el Punto de Venta" className={className}>{content}</div>
            : <Link key={item.title} href={item.href} className={className}>{content}</Link>;
        })}</div></section>

        <section className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><div><h2 className="font-black">Alertas de inventario</h2><p className="text-xs text-[#785044]">Solo productos con conteo confirmado.</p></div><Box className="h-5 w-5 text-[#C91019]"/></div><div className="mt-4 grid grid-cols-3 gap-2"><div className="rounded-xl bg-amber-50 p-3"><p className="text-[11px] font-semibold text-amber-900">Stock bajo</p><p className="mt-1 text-xl font-black text-amber-900">{inventoryStats.low}</p></div><div className="rounded-xl bg-red-50 p-3"><p className="text-[11px] font-semibold text-red-900">Agotados</p><p className="mt-1 text-xl font-black text-red-900">{inventoryStats.empty}</p></div><div className="rounded-xl bg-slate-100 p-3"><p className="text-[11px] font-semibold text-slate-700">Por configurar</p><p className="mt-1 text-xl font-black text-slate-700">{inventoryStats.pending}</p></div></div><Link href={isAdmin ? '/inventario' : '/catalogo'} className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#632015]">Revisar disponibilidad <ArrowRight className="h-4 w-4"/></Link></article>

          <article className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm"><div className="flex items-center justify-between"><div><h2 className="font-black">Actividad de ventas</h2><p className="text-xs text-[#785044]">{isAdmin ? 'Últimos comprobantes del día' : 'Resumen del turno activo'}</p></div><Clock3 className="h-5 w-5 text-[#E21B19]"/></div>{isAdmin && report?.ventas?.length ? <ul className="mt-3 divide-y divide-[#EFC9A5]">{report.ventas.slice(0,4).map((sale) => <li key={sale.id_venta} className="flex items-center justify-between gap-3 py-2.5"><div className="min-w-0"><p className="truncate text-sm font-bold">{sale.numero_comprobante}</p><p className="text-xs text-[#785044]">{new Date(sale.fecha_venta).toLocaleTimeString()} · {sale.metodo_pago}</p></div><span className="shrink-0 text-sm font-black">{formatBolivianos(sale.total)}</span></li>)}</ul> : <div className="mt-4 rounded-xl bg-[#FFE5AE] p-3 text-sm text-[#785044]">{isAdmin ? 'No hay ventas registradas hoy.' : activeShift ? 'Consulta los movimientos y cierres del turno en Control de Caja.' : 'No hay actividad hasta abrir una caja.'}</div>}{isAdmin && <Link href="/reportes" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#632015]">Ver reportes <ArrowRight className="h-4 w-4"/></Link>}</article>
        </section>

        <footer className="flex items-center gap-2 border-t border-[#EFC9A5] pt-3 text-xs text-[#785044]"><ShieldCheck className="h-4 w-4 text-green-700"/>Los indicadores se cargan desde la API y dependen de los permisos de tu usuario.</footer>
      </main>
    </div>
  </div></AuthGuard>;
}
