'use client';

import { FormEvent, useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { AuthGuard } from '@/components/AuthGuard';
import { closeCashShift, createCashMovement, fetchActiveShift, fetchCashHistory, fetchCashMovements, fetchRecentCashSales, fetchShiftSummary, formatBolivianos, openCashShift, MovimientoCajaDTO, ShiftSummaryResponse, TurnoCajaDTO, UsuarioDTO, VentaDTO } from '@/lib/api';
import { getSessionUser, isUserAdmin } from '@/lib/auth';
import { AlertCircle, ArrowDownLeft, ArrowUpRight, Banknote, Clock3, History, RefreshCw, Store } from 'lucide-react';

const money = (value: number | string | null | undefined) => formatBolivianos(Number(value ?? 0));
const personName = (person?: UsuarioDTO | null) => person?.nombre_completo || [person?.nombres, person?.apellidos].filter(Boolean).join(' ') || 'Usuario no disponible';

export default function CajaPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shift, setShift] = useState<TurnoCajaDTO | null>(null);
  const [summary, setSummary] = useState<ShiftSummaryResponse['resumen']>(null);
  const [movements, setMovements] = useState<MovimientoCajaDTO[]>([]);
  const [sales, setSales] = useState<VentaDTO[]>([]);
  const [history, setHistory] = useState<TurnoCajaDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [opening, setOpening] = useState(false);
  const [openAmount, setOpenAmount] = useState('');
  const [movementType, setMovementType] = useState<'INGRESO' | 'EGRESO'>('INGRESO');
  const [concept, setConcept] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'EFECTIVO' | 'QR'>('EFECTIVO');
  const [counted, setCounted] = useState('');
  const [closeObservation, setCloseObservation] = useState('');
  const [showMovementForm, setShowMovementForm] = useState(false);
  const [showCloseForm, setShowCloseForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const canMoveCash = useSyncExternalStore((callback) => { window.addEventListener('storage', callback); return () => window.removeEventListener('storage', callback); }, isUserAdmin, () => false);
  const user = typeof window !== 'undefined' ? getSessionUser() : null;

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [active, previous, recentSales] = await Promise.all([fetchActiveShift(), fetchCashHistory(), fetchRecentCashSales()]);
      setShift(active); setHistory(previous); setSales(recentSales);
      if (active) {
        const [balance, rows] = await Promise.all([fetchShiftSummary(), fetchCashMovements(active.id_turno_caja)]);
        setSummary(balance.resumen); setMovements(rows);
      } else { setSummary(null); setMovements([]); }
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo cargar Control de Caja.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function handleOpen(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      await openCashShift(Number(openAmount));
      setOpening(false); setOpenAmount(''); setNotice('Caja abierta. El Punto de Venta está disponible por separado.'); await load();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'No se pudo abrir la caja.';
      // Refresh the active turn after a rejected opening (for example, if another user
      // already opened it) so the page shows the real register state.
      await load();
      setError(message);
    }
    finally { setBusy(false); }
  }

  async function handleMovement(event: FormEvent) {
    event.preventDefault(); if (!shift) return; setBusy(true); setError(''); setNotice('');
    try {
      await createCashMovement({ id_turno_caja: shift.id_turno_caja, tipo_movimiento: movementType, metodo_pago: paymentMethod, concepto: concept.trim(), monto: Number(amount), observacion: reason.trim() || undefined });
      setConcept(''); setAmount(''); setReason(''); setShowMovementForm(false); setNotice('Movimiento registrado.'); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo registrar el movimiento.'); }
    finally { setBusy(false); }
  }

  async function handleClose(event: FormEvent) {
    event.preventDefault(); if (!shift) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await closeCashShift(Number(counted), closeObservation.trim() || undefined);
      setCounted(''); setCloseObservation(''); setShowCloseForm(false); setNotice('Arqueo guardado y caja cerrada.'); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo cerrar la caja.'); }
    finally { setBusy(false); }
  }

  const expected = Number(summary?.efectivo_esperado ?? summary?.saldo_efectivo_estimado ?? 0);
  const difference = counted === '' ? null : Number(counted) - expected;

  return <AuthGuard><div className="app-shell min-h-screen bg-[#FFF1DF] text-[#4B2118]">
    <Header mobileMenuOpen={mobileOpen} onToggleMobileMenu={() => setMobileOpen(!mobileOpen)} />
    <div className="flex min-h-[calc(100vh-4rem)]"><Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)}/>
      <main className="mx-auto min-w-0 w-full max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
        <header className="flex flex-col gap-4 rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-xs font-black uppercase tracking-wider text-[#C91019]">Administración financiera del turno</p><h1 className="mt-1 text-2xl font-black sm:text-3xl">Control de Caja</h1><p className="mt-1 text-sm text-[#785044]">Aperturas, movimientos, arqueo y cierres. Las ventas se registran en el POS.</p></div>
          <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-3 py-2 text-xs font-black ${shift ? 'bg-green-50 text-green-800' : 'bg-[#FFE5AE] text-[#785044]'}`}>{shift ? 'Abierta' : 'Cerrada'}</span><Link href="/pos" className="rounded-xl bg-[#C91019] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#632015]">Ir al Punto de Venta</Link></div>
        </header>
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertCircle className="mr-2 inline h-4 w-4"/>{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
        {loading ? <p className="flex items-center gap-2 text-sm text-[#785044]"><RefreshCw className="h-4 w-4 animate-spin"/>Cargando datos de caja…</p> : shift ? <>
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {[
              ['Monto inicial', summary?.monto_inicial, Store], ['Ventas efectivo', summary?.ventas_efectivo, Banknote], ['Ventas QR', summary?.ventas_qr, ArrowUpRight], ['Ingresos adicionales', summary?.total_ingresos_efectivo, ArrowDownLeft], ['Egresos', summary?.total_egresos_efectivo, ArrowUpRight], ['Efectivo esperado', expected, Banknote],
            ].map(([label, value, Icon]) => { const MetricIcon = Icon as typeof Store; return <article key={String(label)} className="min-w-0 rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-4 shadow-sm"><MetricIcon className="h-4 w-4 text-[#C91019]"/><p className="mt-3 text-[11px] font-bold uppercase text-[#785044]">{String(label)}</p><p className="mt-1 truncate text-lg font-black">{money(value as number | string | null)}</p></article>; })}
          </section>
          <section className="grid gap-3 lg:grid-cols-[minmax(210px,.8fr)_repeat(2,minmax(0,1fr))]">
            <article className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-4 shadow-sm"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h2 className="font-black">Turno #{shift.id_turno_caja}</h2><p className="mt-1 text-sm text-[#785044]">Abrió: <strong className="text-[#4B2118]">{shift.usuario_apertura ? personName(shift.usuario_apertura) : user?.nombre_completo || 'Usuario actual'}</strong></p><p className="mt-1 text-xs text-[#785044]"><Clock3 className="mr-1 inline h-3.5 w-3.5"/>{new Date(shift.fecha_apertura).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'America/La_Paz' })}</p></div><span className="shrink-0 rounded-lg bg-[#FFF1DF] px-2 py-1.5 text-xs font-semibold">QR {money(summary?.ventas_qr)}</span></div></article>
            {canMoveCash && <button onClick={() => setShowMovementForm(true)} className="flex min-h-24 items-center justify-center rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-4 text-center shadow-sm transition hover:border-[#C91019]"><span><span className="block font-black">Registrar movimiento</span><span className="mt-1 block text-sm text-[#785044]">Ingreso o pago · efectivo o QR</span></span></button>}
            <button onClick={() => setShowCloseForm(true)} className="flex min-h-24 items-center justify-center rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-4 text-center shadow-sm transition hover:border-[#C91019]"><span><span className="block font-black">Arqueo y cierre</span><span className="mt-1 block text-sm text-[#785044]">Revisar efectivo y diferencia</span></span></button>
          </section>
          <article className="overflow-hidden rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] shadow-sm"><div className="border-b border-[#EFC9A5] px-4 py-3 sm:px-5"><h2 className="font-black">Movimientos del turno</h2></div><table className="w-full table-fixed text-left text-xs sm:text-sm"><colgroup><col className="w-[19%] sm:w-[19%]"/><col className="w-[12%]"/><col className="w-[27%]"/><col className="w-[12%]"/><col className="w-[14%]"/><col className="w-[16%]"/></colgroup><thead className="bg-[#FFE5AE] text-[10px] uppercase text-[#785044] sm:text-xs"><tr><th className="px-2 py-2 sm:px-3">Fecha y hora</th><th className="px-2 py-2 sm:px-3">Tipo</th><th className="px-2 py-2 sm:px-3">Concepto</th><th className="px-2 py-2 sm:px-3">Método</th><th className="px-2 py-2 text-right sm:px-3">Importe</th><th className="px-2 py-2 sm:px-3">Usuario</th></tr></thead><tbody>{movements.map((row) => { const isSale = row.id_venta != null || /venta|cobro/i.test(row.concepto); const shortConcept = isSale ? 'Cobro de venta' : row.tipo_movimiento === 'EGRESO' ? 'Pago / egreso' : 'Ingreso'; return <tr key={row.id_movimiento_caja} className="border-t border-[#EFC9A5]"><td className="break-words px-2 py-3 text-[11px] leading-tight sm:px-3 sm:text-sm">{new Date(row.fecha_movimiento).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'America/La_Paz' })}</td><td className="break-words px-2 py-3 sm:px-3">{row.tipo_movimiento === 'INGRESO' ? 'Ingreso' : 'Egreso'}</td><td className="break-words px-2 py-3 sm:px-3"><span className="block font-semibold">{shortConcept}</span><span title={row.concepto} className="block whitespace-normal break-words text-[10px] leading-tight text-[#785044] sm:text-xs">{row.concepto}</span></td><td className="break-words px-2 py-3 text-[10px] sm:px-3 sm:text-xs">{row.metodo_pago || 'EFECTIVO'}</td><td className="break-words px-2 py-3 text-right font-bold sm:px-3">{money(row.monto)}</td><td className="break-words px-2 py-3 text-[11px] leading-tight sm:px-3 sm:text-sm">{personName(row.usuario)}</td></tr>; })}{movements.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-[#785044]">Todavía no hay movimientos manuales en este turno.</td></tr>}</tbody></table></article>
        </> : <section className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-6 shadow-sm"><div className="mx-auto max-w-lg text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFE5AE] text-[#C91019]"><Store className="h-6 w-6"/></div><h2 className="mt-3 text-xl font-black">No hay una caja abierta</h2><p className="mt-2 text-sm text-[#785044]">Abre el turno aquí. Al terminar permanecerás en Control de Caja; el POS se encuentra en su módulo independiente.</p><button onClick={() => setOpening(true)} className="mt-5 rounded-xl bg-[#C91019] px-5 py-3 text-sm font-black text-white hover:bg-[#632015]">Abrir Caja</button></div></section>}
        <section className="overflow-hidden rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFC9A5] px-5 py-4"><div><h2 className="font-black">Historial de cobros</h2><p className="mt-1 text-xs text-[#785044]">Cada cobro queda asociado a la cuenta que lo registró.</p></div><span className="rounded-full bg-[#FFF1DF] px-3 py-1 text-xs font-bold text-[#785044]">Últimos {sales.length}</span></div><div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[#FFE5AE] text-xs uppercase text-[#785044]"><tr><th className="px-4 py-3">Fecha y hora</th><th className="px-4 py-3">Turno</th><th className="px-4 py-3">Comprobante</th><th className="px-4 py-3">Cobrado por</th><th className="px-4 py-3">Método</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3 text-right">Total</th></tr></thead><tbody>{sales.map((sale) => <tr key={sale.id_venta} className="border-t border-[#EFC9A5]"><td className="whitespace-nowrap px-4 py-3">{new Date(sale.fecha_venta).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'America/La_Paz' })}</td><td className="px-4 py-3">#{sale.id_turno_caja}</td><td className="px-4 py-3 font-mono text-xs">{sale.numero_comprobante || `#${sale.id_venta}`}</td><td className="px-4 py-3"><span className="font-semibold">{sale.usuario?.nombre_completo || 'Usuario no disponible'}</span><span className="ml-1 text-xs text-[#785044]">{sale.usuario?.rol ? `· ${sale.usuario.rol}` : ''}</span></td><td className="px-4 py-3">{sale.metodo_pago}</td><td className="px-4 py-3">{sale.estado_venta}</td><td className="px-4 py-3 text-right font-bold">{money(sale.total)}</td></tr>)}{!sales.length && <tr><td colSpan={7} className="px-4 py-8 text-center text-[#785044]">Todavía no hay cobros registrados.</td></tr>}</tbody></table></div></section>
        <section className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-5 shadow-sm"><button onClick={() => setShowHistory((value) => !value)} className="flex items-center gap-2 font-black"><History className="h-4 w-4 text-[#C91019]"/>Historial de caja ({history.length})</button>{showHistory && <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[#FFE5AE] text-xs uppercase text-[#785044]"><tr><th className="px-3 py-2">Turno</th><th className="px-3 py-2">Apertura · fecha y responsable</th><th className="px-3 py-2">Cierre · fecha y responsable</th><th className="px-3 py-2">Estado</th><th className="px-3 py-2">Diferencia</th></tr></thead><tbody>{history.map((row) => <tr key={row.id_turno_caja} className="border-t border-[#EFC9A5]"><td className="px-3 py-2">#{row.id_turno_caja}</td><td className="px-3 py-2"><span className="block">{new Date(row.fecha_apertura).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'America/La_Paz' })}</span><span className="text-xs text-[#785044]">{personName(row.usuario_apertura)}</span></td><td className="px-3 py-2">{row.fecha_cierre ? <><span className="block">{new Date(row.fecha_cierre).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'America/La_Paz' })}</span><span className="text-xs text-[#785044]">{personName(row.usuario_cierre)}</span></> : 'Aún abierta'}</td><td className="px-3 py-2">{row.estado}</td><td className="px-3 py-2">{row.diferencia == null ? '—' : money(row.diferencia)}</td></tr>)}</tbody></table></div>}</section>
      </main>
    </div>
    {showMovementForm && shift && <div className="fixed inset-0 z-[60] grid place-items-center bg-black/50 p-4"><form onSubmit={handleMovement} className="w-full max-w-lg space-y-4 rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-6 shadow-xl"><div><p className="text-xs font-black uppercase tracking-wide text-[#C91019]">Turno #{shift.id_turno_caja}</p><h2 className="mt-1 text-xl font-black">Registrar movimiento</h2><p className="mt-1 text-sm text-[#785044]">Elige el tipo de operación, el método y describe brevemente el motivo.</p></div><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setMovementType('INGRESO')} aria-pressed={movementType === 'INGRESO'} className={`rounded-xl border px-3 py-3 text-sm font-bold ${movementType === 'INGRESO' ? 'border-green-700 bg-green-50 text-green-800' : 'border-[#EFC9A5]'}`}>Ingreso / cobro</button><button type="button" onClick={() => setMovementType('EGRESO')} aria-pressed={movementType === 'EGRESO'} className={`rounded-xl border px-3 py-3 text-sm font-bold ${movementType === 'EGRESO' ? 'border-[#C91019] bg-red-50 text-[#632015]' : 'border-[#EFC9A5]'}`}>Pago / egreso</button></div><fieldset><legend className="mb-2 text-sm font-bold">Método de pago</legend><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setPaymentMethod('EFECTIVO')} aria-pressed={paymentMethod === 'EFECTIVO'} className={`rounded-xl border px-3 py-3 text-sm font-bold ${paymentMethod === 'EFECTIVO' ? 'border-[#C91019] bg-[#FFF1DF] text-[#632015]' : 'border-[#EFC9A5]'}`}>Efectivo</button><button type="button" onClick={() => setPaymentMethod('QR')} aria-pressed={paymentMethod === 'QR'} className={`rounded-xl border px-3 py-3 text-sm font-bold ${paymentMethod === 'QR' ? 'border-[#C91019] bg-[#FFF1DF] text-[#632015]' : 'border-[#EFC9A5]'}`}>QR</button></div></fieldset><label className="block text-sm font-semibold">Tipo de cobro o pago<input required maxLength={255} value={concept} onChange={(event) => setConcept(event.target.value)} placeholder={movementType === 'INGRESO' ? 'Ej.: Cobro de venta externa' : 'Ej.: Pago a proveedor'} className="mt-1 w-full rounded-xl border border-[#EFC9A5] px-3 py-2.5 text-sm"/></label><label className="block text-sm font-semibold">Importe en Bs<input required type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0,00" className="mt-1 w-full rounded-xl border border-[#EFC9A5] px-3 py-2.5 text-sm"/></label><label className="block text-sm font-semibold">Observación <span className="font-normal text-[#785044]">(opcional)</span><textarea maxLength={255} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Detalle adicional" className="mt-1 w-full rounded-xl border border-[#EFC9A5] px-3 py-2.5 text-sm"/></label><div className="flex gap-2"><button type="button" onClick={() => setShowMovementForm(false)} className="flex-1 rounded-xl border border-[#EFC9A5] px-4 py-3 text-sm font-bold">Cancelar</button><button disabled={busy} className="flex-1 rounded-xl bg-[#C91019] px-4 py-3 text-sm font-black text-white disabled:opacity-50">{busy ? 'Guardando…' : 'Guardar movimiento'}</button></div></form></div>}
    {showCloseForm && shift && <div className="fixed inset-0 z-[60] grid place-items-center bg-black/50 p-4"><form onSubmit={handleClose} className="w-full max-w-md space-y-4 rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-6 shadow-xl"><div><p className="text-xs font-black uppercase tracking-wide text-[#C91019]">Turno #{shift.id_turno_caja}</p><h2 className="mt-1 text-xl font-black">Arqueo y cierre</h2><p className="mt-1 text-sm text-[#785044]">Cuenta el efectivo físico. Los cobros QR no se incluyen en ese total.</p></div><div className="rounded-xl bg-[#FFF1DF] p-4"><p className="text-sm text-[#785044]">Efectivo esperado</p><p className="text-2xl font-black">{money(expected)}</p><p className="mt-1 text-xs text-[#785044]">Ventas QR: {money(summary?.ventas_qr)}</p></div><label className="block text-sm font-semibold">Efectivo contado en Bs<input required autoFocus type="number" min="0" step="0.01" value={counted} onChange={(event) => setCounted(event.target.value)} placeholder="0,00" className="mt-1 w-full rounded-xl border border-[#EFC9A5] px-3 py-3"/></label>{difference !== null && <p className={`rounded-xl p-3 text-sm font-bold ${difference === 0 ? 'bg-green-50 text-green-700' : difference > 0 ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-red-700'}`}>{difference === 0 ? 'Caja cuadrada' : difference > 0 ? 'Sobrante' : 'Faltante'}: {money(Math.abs(difference))}</p>}<label className="block text-sm font-semibold">Observaciones <span className="font-normal text-[#785044]">(opcional)</span><textarea maxLength={255} value={closeObservation} onChange={(event) => setCloseObservation(event.target.value)} placeholder="Detalle de arqueo" className="mt-1 w-full rounded-xl border border-[#EFC9A5] px-3 py-2.5 text-sm"/></label><div className="flex gap-2"><button type="button" onClick={() => setShowCloseForm(false)} className="flex-1 rounded-xl border border-[#EFC9A5] px-4 py-3 text-sm font-bold">Cancelar</button><button disabled={busy || counted === ''} className="flex-1 rounded-xl bg-[#C91019] px-4 py-3 text-sm font-black text-white disabled:opacity-50">{busy ? 'Guardando…' : 'Confirmar cierre'}</button></div></form></div>}
    {opening && <div className="fixed inset-0 z-[60] grid place-items-center bg-black/50 p-4"><form onSubmit={handleOpen} className="w-full max-w-sm space-y-4 rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-6 shadow-xl"><h2 className="text-xl font-black">Abrir turno de caja</h2><p className="text-sm text-[#785044]">Responsable: {user?.nombre_completo || 'Usuario actual'}</p><label className="block text-sm font-semibold">Monto inicial en efectivo<input required autoFocus type="number" min="0" step="0.01" value={openAmount} onChange={(event) => setOpenAmount(event.target.value)} className="mt-1 w-full rounded-xl border border-[#EFC9A5] px-3 py-3"/></label><div className="flex gap-2"><button type="button" onClick={() => setOpening(false)} className="flex-1 rounded-xl border border-[#EFC9A5] px-4 py-3 text-sm font-bold">Cancelar</button><button disabled={busy} className="flex-1 rounded-xl bg-[#C91019] px-4 py-3 text-sm font-black text-white">{busy ? 'Abriendo…' : 'Confirmar apertura'}</button></div></form></div>}
  </div></AuthGuard>;
}
