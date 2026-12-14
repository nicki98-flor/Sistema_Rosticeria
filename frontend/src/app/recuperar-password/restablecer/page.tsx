'use client';

import React, { useState, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  KeyRound,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { restablecerPassword } from '@/lib/api';
import { evaluatePasswordStrength } from '@/lib/passwordStrength';
import { PasswordStrengthMeter } from '@/components/PasswordStrengthMeter';

function RestablecerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get('token') || '';

  const [token, setToken] = useState(tokenFromUrl);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  const strength = evaluatePasswordStrength(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const isPasswordSecure = strength.level === 'FUERTE' && passwordsMatch;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');

    if (!token.trim()) {
      setMessage('El token de restablecimiento es obligatorio. Verifique el enlace recibido.');
      return;
    }

    if (!isPasswordSecure) {
      setMessage('La nueva contraseña debe cumplir con todos los requisitos de seguridad.');
      return;
    }

    setLoading(true);

    try {
      const res = await restablecerPassword(token.trim(), password);
      setIsSuccess(true);
      setMessage(res.mensaje);

      // Redirigir al login tras 2.5 segundos
      setTimeout(() => {
        router.push('/login');
      }, 2500);
    } catch (err: unknown) {
      setIsSuccess(false);
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Error al restablecer la contraseña. El enlace puede haber expirado.';
      setMessage(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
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
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-[#16A34A]/10 text-[#16A34A] border border-[#16A34A]/20 mb-2">
            Solicitud Aprobada por Administración
          </span>
          <h1 className="text-2xl font-black uppercase tracking-tight text-[#4B2118]">
            Definir Nueva Contraseña
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Crea una contraseña segura para tu cuenta de colaborador en Broaster Express.
          </p>
        </div>
      </div>

      {/* Alerta de Mensaje */}
      {message && (
        <div
          className={`p-4 rounded-2xl flex items-start space-x-3 text-xs leading-relaxed border transition-all ${
            isSuccess
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          {isSuccess ? (
            <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          )}
          <div className="flex-1 space-y-1">
            <span className="font-bold block text-sm">
              {isSuccess ? '¡Contraseña Actualizada!' : 'Aviso de Validación'}
            </span>
            <span>{message}</span>
            {isSuccess && (
              <p className="text-[11px] text-emerald-700 font-semibold pt-1">
                Redirigiendo automáticamente a la pantalla de inicio de sesión...
              </p>
            )}
          </div>
        </div>
      )}

      {/* Formulario */}
      {!isSuccess && (
        <form
          className="bg-[#FFF8EF] border-2 border-[#EFC9A5] rounded-3xl p-6 sm:p-8 shadow-sm space-y-4"
          onSubmit={handleSubmit}
        >
          {/* Campo Token (Oculto o de solo lectura si viene de URL) */}
          {!tokenFromUrl && (
            <div>
              <label
                htmlFor="token"
                className="block text-xs font-bold uppercase tracking-wider text-[#4B2118] mb-1.5"
              >
                Token de Autorización <span className="text-[#C91019]">*</span>
              </label>
              <div className="relative rounded-2xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  id="token"
                  name="token"
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Pega aquí el token si no vino en el enlace"
                  className="block w-full pl-10 pr-4 py-3 bg-[#FFF1DF] border border-[#EFC9A5] rounded-2xl text-[#4B2118] placeholder-slate-400 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#C91019] focus:border-[#C91019] transition"
                />
              </div>
            </div>
          )}

          {/* Campo Nueva Contraseña */}
          <div>
            <label
              htmlFor="password"
              className="block text-xs font-bold uppercase tracking-wider text-[#4B2118] mb-1.5"
            >
              Nueva Contraseña <span className="text-[#C91019]">*</span>
            </label>
            <div className="relative rounded-2xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="block w-full pl-10 pr-11 py-3 bg-[#FFF1DF] border border-[#EFC9A5] rounded-2xl text-[#4B2118] placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#C91019] focus:border-[#C91019] transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-[#4B2118] transition"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Campo Confirmar Contraseña */}
          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-xs font-bold uppercase tracking-wider text-[#4B2118] mb-1.5"
            >
              Confirmar Nueva Contraseña <span className="text-[#C91019]">*</span>
            </label>
            <div className="relative rounded-2xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••••••"
                className="block w-full pl-10 pr-11 py-3 bg-[#FFF1DF] border border-[#EFC9A5] rounded-2xl text-[#4B2118] placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#C91019] focus:border-[#C91019] transition"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-[#4B2118] transition"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Indicador Débil / Intermedio / Fuerte en Tiempo Real */}
          <PasswordStrengthMeter
            password={password}
            confirmPassword={confirmPassword}
            showConfirmCheck
          />

          {/* Botón de Guardado */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || !isPasswordSecure}
              className="w-full flex justify-center items-center py-3.5 px-4 rounded-2xl shadow-lg text-sm font-black uppercase tracking-wider text-white bg-[#C91019] hover:bg-[#632015] active:bg-[#632015] text-center transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed shadow-[#C91019]/25"
            >
              {loading ? (
                <span className="flex items-center space-x-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  <span>Actualizando Contraseña...</span>
                </span>
              ) : (
                <span className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4" />
                  <span>Guardar Nueva Contraseña</span>
                </span>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Volver */}
      <div className="text-center">
        <Link
          href="/login"
          className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-[#C91019] transition"
        >
          <span>Volver a Inicio de Sesión</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}

export default function RestablecerPasswordPage() {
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
        <RestablecerContent />
      </Suspense>
    </div>
  );
}
