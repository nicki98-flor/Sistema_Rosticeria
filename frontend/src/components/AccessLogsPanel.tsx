'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Globe,
  History,
  LogIn,
  LogOut,
  Monitor,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { EventoAccesoTipo, fetchAccessLogs, LogAccesoDTO } from '@/lib/api';

function formatBrowserSummary(userAgent: string | null): string {
  if (!userAgent) return 'Desconocido';
  const ua = userAgent;

  let browser = 'Navegador';
  if (ua.includes('Edg/')) browser = 'Edge';
  else if (ua.includes('OPR/') || ua.includes('Opera')) browser = 'Opera';
  else if (ua.includes('Chrome/') && !ua.includes('Edg/')) browser = 'Chrome';
  else if (ua.includes('Firefox/')) browser = 'Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';
  else if (ua.includes('curl/')) browser = 'cURL';

  let os = '';
  if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac OS X')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';

  return os ? `${browser} · ${os}` : browser;
}

function getEventBadge(evento: EventoAccesoTipo) {
  switch (evento) {
    case 'LOGIN':
      return {
        label: 'Ingreso',
        code: 'LOGIN',
        className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        Icon: LogIn,
      };
    case 'LOGOUT':
      return {
        label: 'Salida',
        code: 'LOGOUT',
        className: 'border-blue-200 bg-blue-50 text-blue-800',
        Icon: LogOut,
      };
    case 'CUENTA_BLOQUEADA':
      return {
        label: 'Bloqueo',
        code: 'CUENTA_BLOQUEADA',
        className: 'border-red-200 bg-red-50 text-red-800',
        Icon: ShieldAlert,
      };
    case 'LOGIN_FALLIDO':
    default:
      return {
        label: 'Intento fallido',
        code: 'LOGIN_FALLIDO',
        className: 'border-amber-200 bg-amber-50 text-amber-800',
        Icon: AlertTriangle,
      };
  }
}

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('es-BO', {
    dateStyle: 'short',
    timeStyle: 'medium',
    timeZone: 'America/La_Paz',
  }).format(new Date(iso));
}

export function AccessLogsPanel() {
  const [logs, setLogs] = useState<LogAccesoDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [eventFilter, setEventFilter] = useState<'TODOS' | EventoAccesoTipo>('TODOS');
  const [search, setSearch] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAccessLogs(150);
      setLogs(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el historial de accesos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    fetchAccessLogs(150)
      .then((data) => {
        if (mounted) {
          setLogs(data);
          setError('');
        }
      })
      .catch((err: unknown) => {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : 'No se pudo cargar el historial de accesos.',
          );
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const counts = useMemo(() => {
    let logins = 0;
    let logouts = 0;
    let alerts = 0;
    for (const item of logs) {
      if (item.evento === 'LOGIN') logins += 1;
      else if (item.evento === 'LOGOUT') logouts += 1;
      else alerts += 1;
    }
    return { total: logs.length, logins, logouts, alerts };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return logs.filter((item) => {
      if (eventFilter !== 'TODOS' && item.evento !== eventFilter) return false;
      if (!query) return true;
      const haystack = [
        item.usuario_nombre,
        item.correo_intentado,
        item.direccion_ip,
        item.navegador,
        item.evento,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [logs, eventFilter, search]);

  const exportCsv = () => {
    const rows = [
      ['ID', 'Usuario', 'Correo', 'Evento', 'IP', 'Navegador', 'Fecha y Hora (La Paz)'],
      ...filteredLogs.map((item) => [
        String(item.id_log),
        item.usuario_nombre || 'No identificado',
        item.correo_intentado || '—',
        item.evento,
        item.direccion_ip || '—',
        item.navegador || '—',
        formatDateTime(item.fecha_evento),
      ]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${String(c ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    link.download = `log-accesos-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <section className="space-y-4">
      {/* Tarjetas resumen */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <article className="rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase text-[#785044]">Eventos recientes</p>
          <p className="mt-1 text-2xl font-black text-[#4B2118]">{counts.total}</p>
        </article>
        <article className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase text-emerald-800">Ingresos (Login)</p>
          <p className="mt-1 text-2xl font-black text-emerald-900">{counts.logins}</p>
        </article>
        <article className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase text-blue-800">Salidas (Logout)</p>
          <p className="mt-1 text-2xl font-black text-blue-900">{counts.logouts}</p>
        </article>
        <article className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase text-amber-800">Fallos / Bloqueos</p>
          <p className="mt-1 text-2xl font-black text-amber-900">{counts.alerts}</p>
        </article>
      </div>

      {/* Contenedor principal */}
      <div className="overflow-hidden rounded-3xl border border-[#EFC9A5] bg-[#FFF8EF] shadow-sm">
        <div className="flex flex-col gap-3 border-b border-[#EFC9A5] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="flex items-center gap-2 text-base font-black uppercase text-[#4B2118]">
              <History className="h-5 w-5 text-[#C91019]" />
              Auditoría y Log de Accesos
            </h2>
            <p className="mt-0.5 text-xs text-[#785044]">
              Registro cronológico de ingreso, salida e intentos fallidos con IP, navegador, fecha y hora.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportCsv}
              disabled={filteredLogs.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] px-3 py-2 text-xs font-bold text-[#4B2118] transition hover:bg-[#FFE5AE] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar CSV
            </button>
            <button
              type="button"
              onClick={() => void loadLogs()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C91019] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#632015] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </button>
          </div>
        </div>

        {/* Barra de búsqueda y filtro por evento */}
        <div className="flex flex-col gap-3 border-b border-[#EFC9A5] bg-[#FFF1DF]/60 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#785044]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por usuario, correo, IP o navegador…"
              className="w-full rounded-xl border border-[#EFC9A5] bg-white py-2 pl-9 pr-3 text-xs text-[#4B2118] outline-none focus:border-[#C91019]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'TODOS' as const, label: 'Todos' },
              { id: 'LOGIN' as const, label: 'Ingreso' },
              { id: 'LOGOUT' as const, label: 'Salida' },
              { id: 'LOGIN_FALLIDO' as const, label: 'Fallidos' },
              { id: 'CUENTA_BLOQUEADA' as const, label: 'Bloqueos' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEventFilter(tab.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                  eventFilter === tab.id
                    ? 'border-[#C91019] bg-[#C91019] text-white'
                    : 'border-[#EFC9A5] bg-[#FFF8EF] text-[#4B2118] hover:bg-[#FFE5AE]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className="m-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <div className="p-10 text-center text-sm text-[#785044]">
            <RefreshCw className="mx-auto mb-2 h-6 w-6 animate-spin text-[#C91019]" />
            Cargando registros de acceso…
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#785044]">
            No hay registros de acceso que coincidan con el filtro.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFC9A5] bg-[#FFF1DF] text-[10px] font-black uppercase tracking-wider text-[#785044]">
                  <th className="px-4 py-3">Usuario</th>
                  <th className="px-4 py-3">Evento</th>
                  <th className="px-4 py-3">Dirección IP</th>
                  <th className="px-4 py-3">Navegador (Browser)</th>
                  <th className="px-4 py-3">Fecha y Hora</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFC9A5]/70">
                {filteredLogs.map((log) => {
                  const badge = getEventBadge(log.evento);
                  const BadgeIcon = badge.Icon;
                  const browserSummary = formatBrowserSummary(log.navegador);

                  return (
                    <tr key={log.id_log} className="transition hover:bg-[#FFF1DF]/50">
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#4B2118]">
                          {log.usuario_nombre || 'Cuenta no registrada'}
                        </div>
                        <div className="font-mono text-[11px] text-[#785044]">
                          {log.correo_intentado || '—'}
                          {log.usuario_rol ? ` · ${log.usuario_rol}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${badge.className}`}
                        >
                          <BadgeIcon className="h-3.5 w-3.5" />
                          <span>{badge.label}</span>
                          <span className="font-mono text-[10px] opacity-75">({badge.code})</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[#4B2118]">
                        <span className="inline-flex items-center gap-1.5">
                          <Globe className="h-3.5 w-3.5 text-[#785044]" />
                          {log.direccion_ip || 'Desconocida'}
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-[280px]">
                        <div
                          className="flex items-center gap-1.5 font-semibold text-[#4B2118]"
                          title={log.navegador || 'Desconocido'}
                        >
                          <Monitor className="h-3.5 w-3.5 shrink-0 text-[#C91019]" />
                          <span>{browserSummary}</span>
                        </div>
                        {log.navegador && (
                          <p
                            className="mt-0.5 truncate text-[10px] text-[#785044]"
                            title={log.navegador}
                          >
                            {log.navegador}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono font-semibold text-[#4B2118]">
                        {formatDateTime(log.fecha_evento)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
