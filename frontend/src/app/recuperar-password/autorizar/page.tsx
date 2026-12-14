'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  CheckCircle,
  User,
  Mail,
  Shield,
  Clock,
  ArrowRight,
  Copy,
  Check,
} from 'lucide-react';
import {
  verificarTokenAdminRecuperacion,
  autorizarRecuperacionPassword,
  VerificarTokenAdminResponse,
} from '@/lib/api';

function AutorizarContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [checking, setChecking] = useState(Boolean(token));
  const [data, setData] = useState<VerificarTokenAdminResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState(token ? '' : 'No se proporcionó ningún token de autorización en el enlace.');

  const [authorizing, setAuthorizing] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [resetLink, setResetLink] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!token) {
      return;
    }

    let isMounted = true;
    (async () => {
      try {
        const res = await verificarTokenAdminRecuperacion(token);
        if (!isMounted) return;
        if (!res.valido) {
          setErrorMsg(res.mensaje || 'El enlace de autorización es inválido o ya ha expirado.');
        } else {
          setData(res);
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        setErrorMsg(err instanceof Error ? err.message : 'Error al verificar la solicitud.');
      } finally {
        if (isMounted) setChecking(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [token]);

  const handleAutorizar = async () => {
    if (!token) return;
    setAuthorizing(true);
    setErrorMsg('');

    try {
      const res = await autorizarRecuperacionPassword(token);
      setAuthorized(true);
      setSuccessMsg(res.mensaje);
      if (res.enlace_restablecimiento) {
        setResetLink(res.enlace_restablecimiento);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al autorizar la solicitud.');
    } finally {
      setAuthorizing(false);
    }
  };

  const copyToClipboard = () => {
    if (!resetLink) return;
    navigator.clipboard.writeText(resetLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-6">
      {/* Encabezado */}
      <div className="text-center space-y-3">
        <div className="relative w-28 h-28 mx-auto">
          <Image
            src="/logo-broaster.png"
            alt="Broaster Express"
            fill
            sizes="112px"
            className="object-contain drop-shadow-md"
            priority
            unoptimized
          />
        </div>
        <div>
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-[#C91019]/10 text-[#C91019] border border-[#C91019]/20 mb-2">
            Panel de Autorización de Seguridad
          </span>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#4B2118]">
            Verificación de Solicitud
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Como Administrador de Broaster Express, verifique los datos del colaborador antes de autorizar el cambio de su contraseña.
          </p>
        </div>
      </div>

      {/* Estado: Cargando Verificación */}
      {checking && (
        <div className="p-8 bg-[#FFF8EF] border border-[#EFC9A5] rounded-3xl shadow-sm text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-[#C91019] animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            Validando token de seguridad...
          </p>
        </div>
      )}

      {/* Estado: Error o Token Inválido */}
      {!checking && errorMsg && (
        <div className="p-6 bg-red-50 border border-red-200 rounded-3xl text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-black text-red-900 uppercase">
              Enlace No Válido o Expirado
            </h3>
            <p className="text-xs text-red-700 leading-relaxed max-w-md mx-auto">
              {errorMsg}
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl bg-[#FFF8EF] text-red-700 border border-red-200 hover:bg-red-100 transition shadow-sm"
            >
              <span>Ir al Inicio de Sesión</span>
            </Link>
          </div>
        </div>
      )}

      {/* Estado: Solicitud Pendiente lista para Autorizar */}
      {!checking && !errorMsg && data?.solicitud && !authorized && (
        <div className="bg-[#FFF8EF] border-2 border-[#EFC9A5] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center space-x-3 pb-4 border-b border-[#EFC9A5]">
            <div className="w-10 h-10 rounded-2xl bg-[#E21B19]/20 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#C91019]" />
            </div>
            <div>
              <h3 className="text-sm font-black uppercase text-[#4B2118]">
                Detalles del Colaborador
              </h3>
              <p className="text-xs text-slate-500">
                Identidad confirmada en la base de datos
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-[#FFF1DF] border border-[#EFC9A5]">
              <span className="text-slate-500 font-bold flex items-center space-x-2">
                <User className="w-4 h-4 text-slate-400" />
                <span>Nombre Completo:</span>
              </span>
              <span className="font-black text-[#4B2118]">
                {data.solicitud.usuario.nombre_completo}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-[#FFF1DF] border border-[#EFC9A5]">
              <span className="text-slate-500 font-bold flex items-center space-x-2">
                <Mail className="w-4 h-4 text-slate-400" />
                <span>Correo Registrado:</span>
              </span>
              <span className="font-mono text-[#4B2118]">
                {data.solicitud.usuario.correo}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-[#FFF1DF] border border-[#EFC9A5]">
              <span className="text-slate-500 font-bold flex items-center space-x-2">
                <Shield className="w-4 h-4 text-slate-400" />
                <span>Rol en Rosticería:</span>
              </span>
              <span className="font-black px-2.5 py-0.5 rounded-full text-[11px] bg-[#C91019] text-white">
                {data.solicitud.usuario.rol}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-[#FFF1DF] border border-[#EFC9A5]">
              <span className="text-slate-500 font-bold flex items-center space-x-2">
                <Clock className="w-4 h-4 text-slate-400" />
                <span>Fecha Solicitud:</span>
              </span>
              <span className="text-slate-700">
                {new Date(data.solicitud.fecha_creacion).toLocaleString('es-BO')}
              </span>
            </div>
          </div>

          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-[11px] text-amber-800 leading-relaxed">
            <strong>Advertencia de Seguridad:</strong> Al autorizar, se generará una clave temporal que permitirá al usuario definir una nueva contraseña segura.
          </div>

          <button
            type="button"
            onClick={handleAutorizar}
            disabled={authorizing}
            className="w-full flex justify-center items-center py-3.5 px-4 rounded-2xl shadow-lg text-sm font-black uppercase tracking-wider text-white bg-[#16A34A] hover:bg-[#15803d] active:bg-[#166534] text-center transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed shadow-[#16A34A]/25"
          >
            {authorizing ? (
              <span className="flex items-center space-x-2">
                <RefreshCw className="w-4 h-4 animate-spin text-white" />
                <span>Autorizando Solicitud...</span>
              </span>
            ) : (
              <span className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4" />
                <span>Autorizar Restablecimiento de Contraseña</span>
              </span>
            )}
          </button>
        </div>
      )}

      {/* Estado: Autorización Exitosa */}
      {authorized && (
        <div className="bg-[#FFF8EF] border-2 border-emerald-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mx-auto text-emerald-600">
            <CheckCircle className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-black uppercase text-emerald-900">
              ¡Solicitud Autorizada con Éxito!
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
              {successMsg || 'El colaborador ahora puede establecer su nueva contraseña de acceso.'}
            </p>
          </div>

          {resetLink && (
            <div className="p-4 bg-[#FFF1DF] border border-[#EFC9A5] rounded-2xl text-left space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Enlace Directo de Restablecimiento:
              </span>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  readOnly
                  value={resetLink}
                  className="w-full text-xs font-mono bg-[#FFF8EF] border border-[#EFC9A5] rounded-xl px-3 py-2 text-slate-700 select-all"
                />
                <button
                  type="button"
                  onClick={copyToClipboard}
                  className="flex items-center space-x-1 px-3 py-2 bg-[#C91019] text-white rounded-xl text-xs font-bold hover:bg-[#632015] transition flex-shrink-0"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                Este enlace también fue despachado al correo del colaborador. Expira en 2 horas y es de un solo uso.
              </p>
            </div>
          )}

          <div className="pt-2 flex justify-center">
            <Link
              href="/"
              className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-2xl bg-[#C91019] text-white hover:bg-[#632015] transition shadow-md"
            >
              <span>Ir al Panel Principal</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AutorizarPage() {
  return (
    <div className="app-shell min-h-screen w-full flex items-center justify-center p-4 sm:p-8 bg-[#FFF1DF] text-[#4B2118] font-sans">
      <Suspense
        fallback={
          <div className="text-center p-8">
            <RefreshCw className="w-8 h-8 text-[#C91019] animate-spin mx-auto mb-2" />
            <p className="text-xs font-bold uppercase text-slate-500">Cargando...</p>
          </div>
        }
      >
        <AutorizarContent />
      </Suspense>
    </div>
  );
}
