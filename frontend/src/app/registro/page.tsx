'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Lock,
  Mail,
  User,
  UserCheck,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  ArrowLeft,
  Store,
  UserPlus,
} from 'lucide-react';
import { registerUser } from '@/lib/api';
import { evaluatePasswordStrength } from '@/lib/passwordStrength';
import { PasswordStrengthMeter } from '@/components/PasswordStrengthMeter';

export default function RegisterPage() {
  const router = useRouter();

  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  const strength = evaluatePasswordStrength(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim());
  const isFormValid =
    nombres.trim().length >= 2 &&
    apellidos.trim().length >= 2 &&
    emailValid &&
    strength.level === 'FUERTE' &&
    passwordsMatch;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setIsSuccess(false);

    if (nombres.trim().length < 2 || apellidos.trim().length < 2) {
      setMessage('Ingresa tus nombres y apellidos completos (mínimo 2 caracteres cada uno).');
      return;
    }

    if (!emailValid) {
      setMessage('Ingresa un correo electrónico válido (ej. usuario@broasterexpress.com).');
      return;
    }

    if (strength.level !== 'FUERTE') {
      setMessage(
        `Tu contraseña actual es "${strength.label}". Debe alcanzar el nivel Fuerte para registrar la cuenta.`,
      );
      return;
    }

    if (!passwordsMatch) {
      setMessage('Las contraseñas ingresadas no coinciden.');
      return;
    }

    setLoading(true);

    try {
      const response = await registerUser({
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        correo: correo.trim().toLowerCase(),
        password,
      });

      setIsSuccess(true);
      setMessage(
        `¡Cuenta creada exitosamente para ${response.nombre_completo}! Redirigiendo al inicio de sesión...`,
      );

      setTimeout(() => {
        router.push('/login');
      }, 1500);
    } catch (err: unknown) {
      setIsSuccess(false);
      setMessage(
        err instanceof Error ? err.message : 'Error al registrar el usuario en el servidor.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell min-h-[100dvh] bg-[#FFF1DF] px-4 py-8 text-[#4B2118] sm:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(420px,560px)] lg:items-center lg:gap-12 lg:px-[clamp(32px,7vw,120px)]">
      {/* Columna izquierda: Identidad visual consistente con Login y Recuperación */}
      <section className="mx-auto mb-7 flex w-full max-w-md flex-col items-center text-center lg:mb-0 lg:max-w-lg lg:items-start lg:text-left">
        <div className="relative h-28 w-28 sm:h-36 sm:w-36 lg:h-48 lg:w-48">
          <Image
            src="/logo-broaster.png"
            alt="Broaster Express"
            fill
            sizes="(max-width: 1024px) 144px, 192px"
            className="object-contain"
            priority
            unoptimized
          />
        </div>
        <span className="mt-3 text-xs font-black uppercase tracking-[.2em] text-[#C91019]">
          Sistema de gestión
        </span>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-[#4B2118] sm:text-4xl">
          Broaster Express
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-[#785044]">
          Crea tu cuenta de colaborador para operar en el Punto de Venta, control de caja y catálogo.
        </p>

        <div className="mt-6 hidden w-full max-w-md space-y-2.5 rounded-2xl border border-[#EFC9A5] bg-[#FFF8EF] p-4 text-left text-xs text-[#785044] shadow-sm lg:block">
          <p className="flex items-center gap-2 font-black uppercase tracking-wide text-[#632015]">
            <ShieldCheck className="h-4 w-4 text-[#C91019]" />
            Políticas de seguridad al registrar
          </p>
          <ul className="space-y-1.5 leading-5">
            <li>• Validación en tiempo real de contraseña: Débil, Intermedio o Fuerte.</li>
            <li>• Contraseña guardada de forma encriptada (hash irreversible bcrypt).</li>
            <li>• Asignación automática de perfil operativo seguro (Cajero).</li>
          </ul>
        </div>
      </section>

      {/* Columna derecha: Tarjeta de formulario de registro */}
      <section className="mx-auto w-full max-w-xl rounded-3xl border border-[#EFC9A5] bg-[#FFF8EF] p-6 shadow-xl shadow-[#632015]/[.06] sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#785044] transition hover:text-[#C91019]"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al inicio de sesión
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EFC9A5] bg-[#FFF1DF] px-3 py-1 text-[11px] font-bold text-[#632015]">
            <UserPlus className="h-3.5 w-3.5 text-[#C91019]" />
            Registro de usuario
          </span>
        </div>

        <div className="mb-5 mt-4">
          <h2 className="text-2xl font-black text-[#4B2118]">Crear cuenta</h2>
          <p className="mt-1 text-sm text-[#785044]">
            Completa tus datos personales, correo y una contraseña nivel Fuerte.
          </p>
        </div>

        {message && (
          <div
            role={isSuccess ? 'status' : 'alert'}
            className={`mb-5 flex gap-3 rounded-xl border p-3 text-sm ${
              isSuccess
                ? 'border-green-200 bg-green-50 text-green-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {isSuccess ? (
              <CheckCircle className="h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0" />
            )}
            <span>{message}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          {/* Nombres y Apellidos */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-[#4B2118]" htmlFor="nombres">
              Nombres <span className="text-[#C91019]">*</span>
              <span className="relative mt-1.5 block">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#785044]" />
                <input
                  id="nombres"
                  name="nombres"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={nombres}
                  onChange={(e) => setNombres(e.target.value)}
                  placeholder="Ej. Juan Carlos"
                  className="w-full rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] py-3 pl-10 pr-3 text-sm outline-none transition focus:border-[#C91019] focus:ring-2 focus:ring-[#C91019]/15"
                />
              </span>
            </label>

            <label className="block text-sm font-semibold text-[#4B2118]" htmlFor="apellidos">
              Apellidos <span className="text-[#C91019]">*</span>
              <span className="relative mt-1.5 block">
                <UserCheck className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#785044]" />
                <input
                  id="apellidos"
                  name="apellidos"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={apellidos}
                  onChange={(e) => setApellidos(e.target.value)}
                  placeholder="Ej. Pérez Flores"
                  className="w-full rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] py-3 pl-10 pr-3 text-sm outline-none transition focus:border-[#C91019] focus:ring-2 focus:ring-[#C91019]/15"
                />
              </span>
            </label>
          </div>

          {/* Correo y Rol asignado */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-[#4B2118]" htmlFor="correo">
              Correo electrónico <span className="text-[#C91019]">*</span>
              <span className="relative mt-1.5 block">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#785044]" />
                <input
                  id="correo"
                  name="correo"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={150}
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="usuario@broasterexpress.com"
                  className="w-full rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] py-3 pl-10 pr-3 text-sm outline-none transition focus:border-[#C91019] focus:ring-2 focus:ring-[#C91019]/15"
                />
              </span>
              {correo.length > 0 && !emailValid && (
                <span className="mt-1 block text-[11px] font-medium text-red-700">
                  Ingresa un correo con formato válido.
                </span>
              )}
            </label>

            <div>
              <span className="block text-sm font-semibold text-[#4B2118]">Rol asignado</span>
              <div className="mt-1.5 flex items-center gap-2.5 rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] px-3 py-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C91019]/10">
                  <Store className="h-4 w-4 text-[#C91019]" />
                </div>
                <div className="min-w-0">
                  <span className="block truncate text-xs font-black text-[#4B2118]">
                    Cajero / Punto de Venta
                  </span>
                  <span className="block text-[11px] text-[#785044]">
                    Asignación automática
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Contraseña y Confirmación */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-[#4B2118]" htmlFor="password">
              Contraseña <span className="text-[#C91019]">*</span>
              <span className="relative mt-1.5 block">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#785044]" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  className="w-full rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] py-3 pl-10 pr-11 text-sm outline-none transition focus:border-[#C91019] focus:ring-2 focus:ring-[#C91019]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#785044] hover:text-[#632015]"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </span>
            </label>

            <label
              className="block text-sm font-semibold text-[#4B2118]"
              htmlFor="confirmPassword"
            >
              Confirmar contraseña <span className="text-[#C91019]">*</span>
              <span className="relative mt-1.5 block">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#785044]" />
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite la contraseña"
                  className={`w-full rounded-xl border bg-[#FFF1DF] py-3 pl-10 pr-11 text-sm outline-none transition focus:ring-2 ${
                    confirmPassword.length > 0 && !passwordsMatch
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
                      : 'border-[#EFC9A5] focus:border-[#C91019] focus:ring-[#C91019]/15'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#785044] hover:text-[#632015]"
                  aria-label={showConfirmPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </span>
            </label>
          </div>

          {/* Medidor Débil / Intermedio / Fuerte y requisitos */}
          <PasswordStrengthMeter
            password={password}
            confirmPassword={confirmPassword}
            showConfirmCheck
          />

          <button
            type="submit"
            disabled={loading || !isFormValid}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C91019] px-4 py-3.5 text-sm font-black text-white shadow-md transition hover:bg-[#632015] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {loading && <RefreshCw className="h-4 w-4 animate-spin" />}
            {loading ? 'Registrando usuario…' : 'Crear y registrar usuario'}
          </button>
        </form>

        <div className="mt-6 border-t border-[#EFC9A5] pt-4 text-center text-xs text-[#785044]">
          <span>¿Ya tienes una cuenta en Broaster Express? </span>
          <Link href="/login" className="font-bold text-[#C91019] hover:underline">
            Iniciar sesión aquí
          </Link>
        </div>
      </section>
    </main>
  );
}
