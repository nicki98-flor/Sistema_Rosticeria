'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Header,
} from '@/components/Header';
import {
  Sidebar,
} from '@/components/Sidebar';
import { AuthGuard } from '@/components/AuthGuard';
import {
  fetchUsers,
  createUser,
  toggleUserStatus,
  UsuarioDTO,
  fetchSolicitudesRecuperacion,
  autorizarSolicitudRecuperacion,
  SolicitudRecuperacionItem,
} from '@/lib/api';
import { evaluatePasswordStrength } from '@/lib/passwordStrength';
import { PasswordStrengthMeter } from '@/components/PasswordStrengthMeter';
import { AccessLogsPanel } from '@/components/AccessLogsPanel';
import {
  Users,
  UserPlus,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  X,
  AlertCircle,
  Store,
  ArrowRight,
  KeyRound,
  Copy,
  Eye,
  EyeOff,
  History,
} from 'lucide-react';

export default function UsuariosPage() {
  const [users, setUsers] = useState<UsuarioDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [openModal, setOpenModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'cuentas' | 'logs'>('cuentas');
  const [recoveryRequests, setRecoveryRequests] = useState<SolicitudRecuperacionItem[]>([]);
  const [authorizingRequest, setAuthorizingRequest] = useState<number | null>(null);
  const [authorizedResetLink, setAuthorizedResetLink] = useState('');
  const [copiedResetLink, setCopiedResetLink] = useState(false);

  // Form state
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [modalError, setModalError] = useState('');
  const [idRol, setIdRol] = useState<number>(2); // 2: CAJERO
  const [creating, setCreating] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [usersList, requests] = await Promise.all([
        fetchUsers(),
        fetchSolicitudesRecuperacion(),
      ]);
      setUsers(usersList);
      setRecoveryRequests(requests);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al cargar usuarios';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      fetchUsers(),
      fetchSolicitudesRecuperacion(),
    ])
      .then(([usersList, requests]) => {
        if (isMounted) {
          setUsers(usersList);
          setRecoveryRequests(requests);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          const msg = err instanceof Error ? err.message : 'Error al cargar usuarios';
          setErrorMessage(msg);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggle = async (userId: number) => {
    try {
      await toggleUserStatus(userId);
      setSuccessMessage('Estado de usuario modificado correctamente.');
      await loadData();
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al cambiar estado del usuario';
      setErrorMessage(msg);
    }
  };

  const handleAuthorizeRecovery = async (request: SolicitudRecuperacionItem) => {
    setAuthorizingRequest(request.id_recuperacion);
    setErrorMessage('');
    setSuccessMessage('');
    setAuthorizedResetLink('');
    try {
      const result = await autorizarSolicitudRecuperacion(request.id_recuperacion);
      setAuthorizedResetLink(result.enlace_restablecimiento || '');
      setSuccessMessage(result.correo_enviado
        ? `Se autorizó el restablecimiento para ${request.colaborador}. El sistema envió el enlace a su correo.`
        : `Se autorizó el restablecimiento para ${request.colaborador}. El correo no está configurado; copia el enlace seguro y entrégaselo al colaborador.`);
      setRecoveryRequests(await fetchSolicitudesRecuperacion());
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'No se pudo autorizar el restablecimiento.');
    } finally {
      setAuthorizingRequest(null);
    }
  };

  const copyResetLink = async () => {
    try {
      await navigator.clipboard.writeText(authorizedResetLink);
      setCopiedResetLink(true);
      setTimeout(() => setCopiedResetLink(false), 2500);
    } catch {
      setErrorMessage('No se pudo copiar el enlace. Selecciónalo y cópialo manualmente.');
    }
  };

  const passwordStrength = evaluatePasswordStrength(password);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setErrorMessage('');

    if (passwordStrength.level !== 'FUERTE') {
      setModalError(
        `La contraseña ingresada es "${passwordStrength.label}". Debe alcanzar el nivel Fuerte para registrar al colaborador.`,
      );
      return;
    }

    setCreating(true);

    try {
      await createUser({
        nombres,
        apellidos,
        correo,
        password,
        id_rol: idRol,
      });

      setSuccessMessage('¡Nuevo colaborador registrado exitosamente con contraseña encriptada!');
      setOpenModal(false);
      setNombres('');
      setApellidos('');
      setCorreo('');
      setPassword('');
      setShowPassword(false);
      setModalError('');
      await loadData();
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al crear el usuario';
      setModalError(msg);
    } finally {
      setCreating(false);
    }
  };

  return (
    <AuthGuard requiredRole="ADMINISTRADOR">
      <div className="app-shell min-h-screen bg-[#FFF1DF] text-[#4B2118] flex flex-col font-sans">
        <Header
          mobileMenuOpen={mobileMenuOpen}
          onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
        />

        <div className="flex-1 flex">
          <Sidebar
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            {/* Breadcrumb y Título */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div>
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                  <Link href="/" className="hover:text-[#C91019] transition">
                    Inicio
                  </Link>
                  <span>/</span>
                  <span className="text-[#C91019]">Gestión de Personal</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-[#4B2118] flex items-center gap-2.5">
                  <Users className="w-7 h-7 text-[#C91019]" />
                  Personal y Cuentas de Acceso
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Administración de cajeros, administradores y permisos de acceso para Broaster Express.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/registro"
                  className="inline-flex items-center space-x-2 bg-[#FFF8EF] hover:bg-slate-50 text-[#4B2118] border border-[#EFC9A5] font-bold text-xs uppercase px-4 py-3 rounded-2xl shadow-sm transition"
                >
                  <span>Pantalla de Registro</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>

                <button
                  onClick={() => {
                    setModalError('');
                    setOpenModal(true);
                  }}
                  className="inline-flex items-center space-x-2 bg-[#C91019] hover:bg-[#632015] text-white font-black text-xs uppercase px-4 py-3 rounded-2xl shadow-md transition transform hover:-translate-y-0.5 active:translate-y-0"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Nuevo Colaborador</span>
                </button>
              </div>
            </div>

            {/* Feedback Banners */}
            {errorMessage && (
              <div className="mb-4 p-3 bg-red-100 border border-red-300 rounded-2xl text-xs text-red-700 flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="mb-4 p-3 bg-emerald-100 border border-emerald-300 rounded-2xl text-xs text-emerald-800 flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Selector de pestañas: Cuentas vs Log de Accesos */}
            <div className="mb-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('cuentas')}
                className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-black uppercase tracking-wide transition ${
                  activeTab === 'cuentas'
                    ? 'border-[#C91019] bg-[#C91019] text-white shadow-sm'
                    : 'border-[#EFC9A5] bg-[#FFF8EF] text-[#4B2118] hover:bg-[#FFE5AE]'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>Colaboradores y Solicitudes</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('logs')}
                className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-black uppercase tracking-wide transition ${
                  activeTab === 'logs'
                    ? 'border-[#C91019] bg-[#C91019] text-white shadow-sm'
                    : 'border-[#EFC9A5] bg-[#FFF8EF] text-[#4B2118] hover:bg-[#FFE5AE]'
                }`}
              >
                <History className="h-4 w-4" />
                <span>Log de Accesos (Ingreso / Salida)</span>
              </button>
            </div>

            {activeTab === 'logs' ? (
              <AccessLogsPanel />
            ) : (
              <>
                {authorizedResetLink && <section className="mb-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:p-5" aria-live="polite">
              <div className="flex items-start gap-3"><KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-800"/><div className="min-w-0 flex-1"><h2 className="font-black text-amber-950">Enlace seguro de restablecimiento</h2><p className="mt-1 text-sm text-amber-900">El enlace es de un solo uso y vence en 2 horas. Entrégalo únicamente al colaborador verificado.</p><div className="mt-3 flex flex-col gap-2 sm:flex-row"><input readOnly value={authorizedResetLink} aria-label="Enlace de restablecimiento autorizado" className="min-w-0 flex-1 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs text-[#4B2118]"/><button type="button" onClick={copyResetLink} className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400 bg-white px-4 py-2 text-sm font-bold text-amber-950"><Copy className="h-4 w-4"/>{copiedResetLink ? 'Copiado' : 'Copiar enlace'}</button></div></div><button type="button" onClick={() => setAuthorizedResetLink('')} aria-label="Cerrar enlace" className="rounded-lg p-1 text-amber-800 hover:bg-amber-100"><X className="h-4 w-4"/></button></div>
            </section>}

            <section className="mb-5 overflow-hidden rounded-3xl border border-[#EFC9A5] bg-[#FFF8EF] shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFC9A5] p-4 sm:p-5"><div><h2 className="flex items-center gap-2 font-black text-[#4B2118]"><KeyRound className="h-5 w-5 text-[#C91019]"/>Solicitudes para restablecer contraseña</h2><p className="mt-1 text-xs text-[#785044]">Revisa la identidad y autoriza el enlace desde aquí. Las solicitudes también se notifican por Gmail cuando SMTP está configurado.</p></div><span className="rounded-full bg-[#FFF1DF] px-3 py-1 text-xs font-bold text-[#785044]">{recoveryRequests.filter((request) => request.estado === 'PENDIENTE').length} pendiente(s)</span></div>
              {recoveryRequests.length === 0 ? <p className="p-5 text-sm text-[#785044]">No hay solicitudes registradas.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-[#FFF1DF] text-[10px] uppercase tracking-wide text-[#785044]"><tr><th className="px-4 py-3">Colaborador</th><th className="px-4 py-3">Correo</th><th className="px-4 py-3">Solicitada</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3 text-right">Acción</th></tr></thead><tbody className="divide-y divide-[#EFC9A5]">{recoveryRequests.map((request) => <tr key={request.id_recuperacion}><td className="px-4 py-3"><span className="font-bold">{request.colaborador}</span><span className="ml-2 text-xs text-[#785044]">{request.rol}</span></td><td className="px-4 py-3 font-mono text-xs">{request.correo}</td><td className="px-4 py-3 text-xs">{new Date(request.fecha_creacion).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/La_Paz' })}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-[10px] font-black ${request.estado === 'PENDIENTE' ? 'bg-amber-100 text-amber-900' : request.estado === 'AUTORIZADA' ? 'bg-blue-100 text-blue-800' : request.estado === 'COMPLETADA' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{request.estado}</span></td><td className="px-4 py-3 text-right">{request.estado === 'PENDIENTE' && <button type="button" disabled={authorizingRequest !== null} onClick={() => void handleAuthorizeRecovery(request)} className="rounded-xl bg-[#C91019] px-3 py-2 text-xs font-black text-white disabled:opacity-50">{authorizingRequest === request.id_recuperacion ? 'Autorizando…' : 'Autorizar restablecimiento'}</button>}</td></tr>)}</tbody></table></div>}
            </section>

            {/* Tabla de Usuarios */}
            <div className="bg-[#FFF8EF] rounded-3xl shadow-sm border border-[#EFC9A5] overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#EFC9A5] flex items-center justify-between bg-[#FFF8EF]">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-black uppercase tracking-wider text-[#4B2118]">
                    Personal Registrado ({users.length})
                  </span>
                </div>
                <button
                  onClick={loadData}
                  disabled={loading}
                  className="text-xs font-bold text-slate-500 hover:text-[#4B2118] flex items-center space-x-1"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Actualizar</span>
                </button>
              </div>

              {loading ? (
                <div className="p-12 text-center text-slate-400">
                  <RefreshCw className="w-8 h-8 mx-auto animate-spin text-[#C91019] mb-2" />
                  <p className="text-xs font-semibold">Cargando personal de Broaster Express...</p>
                </div>
              ) : users.length === 0 ? (
                <div className="p-12 text-center text-slate-500">
                  <p className="text-sm font-bold">No hay colaboradores registrados.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FFF1DF] text-[#4B2118] uppercase tracking-wider font-extrabold text-[11px] border-b border-[#EFC9A5]">
                      <tr>
                        <th className="py-3 px-4">ID</th>
                        <th className="py-3 px-4">Colaborador</th>
                        <th className="py-3 px-4">Correo Corporativo</th>
                        <th className="py-3 px-4">Rol Asignado</th>
                        <th className="py-3 px-4">Estado</th>
                        <th className="py-3 px-4">Intentos Fallidos</th>
                        <th className="py-3 px-4 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFC9A5]">
                      {users.map((u) => {
                        const isAdmin = u.rol === 'ADMINISTRADOR';
                        return (
                          <tr key={u.id_usuario} className="hover:bg-[#FFF1DF]/60 transition">
                            <td className="py-3.5 px-4 font-mono font-bold text-slate-500">
                              #{u.id_usuario}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-[#4B2118] text-sm">
                                {u.nombre_completo}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {u.nombres} {u.apellidos}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-slate-700">
                              {u.correo}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                                  isAdmin
                                    ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                }`}
                              >
                                {isAdmin ? (
                                  <ShieldCheck className="w-3 h-3" />
                                ) : (
                                  <Store className="w-3 h-3" />
                                )}
                                <span>{u.rol}</span>
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                  u.activo
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-red-50 text-red-700 border border-red-200'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    u.activo ? 'bg-emerald-500' : 'bg-red-500'
                                  }`}
                                />
                                <span>{u.activo ? 'Habilitado' : 'Suspendido'}</span>
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-mono">
                              <span
                                className={`px-2 py-0.5 rounded font-bold ${
                                  (u.intentos_fallidos || 0) > 0
                                    ? 'bg-red-100 text-red-700'
                                    : 'text-slate-400'
                                }`}
                              >
                                {u.intentos_fallidos || 0} / 3
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                onClick={() => handleToggle(u.id_usuario)}
                                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition border ${
                                  u.activo
                                    ? 'bg-[#FFF8EF] text-red-700 border-red-200 hover:bg-red-50'
                                    : 'bg-[#FFF8EF] text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                                }`}
                              >
                                {u.activo ? 'Suspender' : 'Reactivar'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
              </>
            )}
          </main>
        </div>

        {/* Modal para Crear Usuario */}
        {openModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-start sm:items-center justify-center overflow-y-auto p-3 sm:p-4 backdrop-blur-sm">
            <div className="bg-[#FFF8EF] rounded-3xl max-w-md w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-[#EFC9A5] animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-[#EFC9A5] mb-4">
                <div className="flex items-center space-x-2">
                  <UserPlus className="w-5 h-5 text-[#C91019]" />
                  <h3 className="font-black text-[#4B2118] uppercase text-sm">
                    Registrar Colaborador
                  </h3>
                </div>
                <button
                  onClick={() => setOpenModal(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-3.5">
                {modalError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-[#4B2118] uppercase block mb-1">
                      Nombres
                    </label>
                    <input
                      type="text"
                      required
                      value={nombres}
                      onChange={(e) => setNombres(e.target.value)}
                      placeholder="Ej. Ana"
                      className="w-full bg-[#FFF1DF] border border-[#EFC9A5] rounded-xl px-3 py-2 text-xs text-[#4B2118] outline-none focus:border-[#C91019]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#4B2118] uppercase block mb-1">
                      Apellidos
                    </label>
                    <input
                      type="text"
                      required
                      value={apellidos}
                      onChange={(e) => setApellidos(e.target.value)}
                      placeholder="Ej. Flores"
                      className="w-full bg-[#FFF1DF] border border-[#EFC9A5] rounded-xl px-3 py-2 text-xs text-[#4B2118] outline-none focus:border-[#C91019]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#4B2118] uppercase block mb-1">
                    Correo Electrónico
                  </label>
                  <input
                    type="email"
                    required
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    placeholder="usuario@broasterexpress.com"
                    className="w-full bg-[#FFF1DF] border border-[#EFC9A5] rounded-xl px-3 py-2 text-xs text-[#4B2118] outline-none focus:border-[#C91019]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#4B2118] uppercase block mb-1">
                    Contraseña Segura (Débil / Intermedio / Fuerte)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 8 caracteres, mayús, minús, número y símbolo"
                      className="w-full bg-[#FFF1DF] border border-[#EFC9A5] rounded-xl pl-3 pr-10 py-2 text-xs text-[#4B2118] outline-none focus:border-[#C91019]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-[#4B2118]"
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <PasswordStrengthMeter password={password} compact />

                <div>
                  <label className="text-[11px] font-bold text-[#4B2118] uppercase block mb-1">
                    Rol en el Sistema
                  </label>
                  <select
                    value={idRol}
                    onChange={(e) => setIdRol(Number(e.target.value))}
                    className="w-full bg-[#FFF1DF] border border-[#EFC9A5] rounded-xl px-3 py-2 text-xs text-[#4B2118] outline-none focus:border-[#C91019]"
                  >
                    <option value={2}>CAJERO (Punto de Venta y Mostrador)</option>
                    <option value={1}>ADMINISTRADOR (Gestión Completa)</option>
                  </select>
                </div>

                <div className="flex space-x-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setOpenModal(false)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-[#4B2118] font-bold rounded-xl text-xs"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={creating || passwordStrength.level !== 'FUERTE'}
                    className="flex-1 py-2.5 bg-[#C91019] hover:bg-[#632015] text-white font-black rounded-xl text-xs uppercase shadow disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {creating ? 'Guardando...' : 'Guardar Usuario'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AuthGuard>
  );
}
