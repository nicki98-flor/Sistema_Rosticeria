'use client';

import { FormEvent, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, CheckCircle, LockKeyhole, Mail, RefreshCw, Send, ShieldCheck } from 'lucide-react';
import { solicitarRecuperacionPassword } from '@/lib/api';

export default function RecuperarPasswordPage() {
  const [correo, setCorreo] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [smtpConfigurado, setSmtpConfigurado] = useState<boolean | null>(null);
  const [avisoSmtp, setAvisoSmtp] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setIsSuccess(false);
    setSmtpConfigurado(null);
    setAvisoSmtp(null);

    const email = correo.trim().toLowerCase();
    if (!email) {
      setMessage('Ingresa el correo electrónico registrado en tu cuenta.');
      return;
    }

    setLoading(true);
    try {
      const response = await solicitarRecuperacionPassword(email);
      setIsSuccess(true);
      setMessage(response.mensaje);
      setSmtpConfigurado(response.smtp_configurado);
      setAvisoSmtp(response.aviso_smtp || null);
    } catch (error) {
      setIsSuccess(false);
      setMessage(error instanceof Error ? error.message : 'No se pudo registrar la solicitud. Inténtalo nuevamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell min-h-[100dvh] bg-[#FFF1DF] px-4 py-8 text-[#4B2118] sm:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(360px,480px)] lg:items-center lg:gap-12 lg:px-[clamp(32px,9vw,140px)]">
      <section className="mx-auto mb-7 flex w-full max-w-md flex-col items-center text-center lg:mb-0 lg:max-w-lg lg:items-start lg:text-left">
        <div className="relative h-28 w-28 sm:h-36 sm:w-36 lg:h-48 lg:w-48">
          <Image src="/logo-broaster.png" alt="Logo de Broaster Express" fill sizes="(max-width: 1024px) 144px, 192px" className="object-contain" priority unoptimized />
        </div>
        <span className="mt-3 text-xs font-black uppercase tracking-[.2em] text-[#C91019]">Sistema de gestión</span>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-[#4B2118] sm:text-4xl">Broaster Express</h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-[#785044]">Recupera el acceso a tu cuenta mediante una solicitud revisada por el administrador.</p>
      </section>

      <section className="mx-auto w-full max-w-md rounded-3xl border border-[#EFC9A5] bg-[#FFF8EF] p-6 shadow-xl shadow-[#632015]/[.06] sm:p-8">
        <Link href="/login" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#785044] transition hover:text-[#C91019]"><ArrowLeft className="h-4 w-4"/>Volver al inicio de sesión</Link>
        <div className="mb-6 mt-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#EFC9A5] bg-[#FFF1DF] px-3 py-1.5 text-xs font-bold text-[#632015]"><ShieldCheck className="h-4 w-4"/>Acceso seguro</span>
          <h2 className="mt-4 text-2xl font-black text-[#4B2118]">¿Olvidaste tu contraseña?</h2>
          <p className="mt-1 text-sm leading-5 text-[#785044]">Escribe el correo asociado a tu cuenta. El administrador revisará la solicitud antes de habilitar el cambio.</p>
        </div>

        {message && <div role={isSuccess ? 'status' : 'alert'} className={`mb-5 flex gap-3 rounded-xl border p-3 text-sm ${isSuccess ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
          {isSuccess ? <CheckCircle className="h-5 w-5 shrink-0"/> : <AlertCircle className="h-5 w-5 shrink-0"/>}
          <div className="min-w-0"><p className="font-bold">{isSuccess ? 'Solicitud registrada' : 'No se pudo completar'}</p><p className="mt-1">{message}</p>
            {isSuccess && smtpConfigurado === false && <p className="mt-2 border-t border-amber-200 pt-2 text-xs text-amber-900">{avisoSmtp || 'El correo no está configurado. La solicitud quedará visible para el administrador en Usuarios y Roles.'} El administrador también podrá entregarte un enlace seguro desde el sistema.</p>}
            {isSuccess && smtpConfigurado === true && <p className="mt-2 text-xs text-green-800">Si la cuenta está activa, el administrador recibirá la notificación por correo.</p>}
          </div>
        </div>}

        <div className="mb-5 rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] p-4">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-[#632015]"><LockKeyhole className="h-4 w-4 text-[#C91019]"/>Verificación del administrador</div>
          <ol className="mt-2 list-inside list-decimal space-y-1 text-xs leading-5 text-[#785044]"><li>Envía tu correo registrado.</li><li>El administrador revisará la solicitud.</li><li>Al autorizarla, recibirás un enlace de un solo uso para crear tu contraseña.</li></ol>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-semibold text-[#4B2118]" htmlFor="correo">Correo electrónico
            <span className="relative mt-1.5 block"><Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#785044]"/><input id="correo" name="correo" type="email" autoComplete="email" required maxLength={150} value={correo} onChange={(event) => setCorreo(event.target.value)} className="w-full rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] py-3 pl-10 pr-3 text-sm outline-none transition focus:border-[#C91019] focus:ring-2 focus:ring-[#C91019]/15" placeholder="usuario@broasterexpress.com"/></span>
          </label>
          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C91019] px-4 py-3.5 text-sm font-black text-white shadow-md transition hover:bg-[#632015] disabled:cursor-wait disabled:opacity-60">{loading ? <><RefreshCw className="h-4 w-4 animate-spin"/>Enviando solicitud…</> : <><Send className="h-4 w-4"/>Enviar solicitud</>}</button>
        </form>

        <p className="mt-6 border-t border-[#EFC9A5] pt-4 text-center text-xs leading-5 text-[#785044]">¿Recordaste tu contraseña? <Link href="/login" className="font-bold text-[#C91019] hover:underline">Inicia sesión aquí</Link></p>
      </section>
    </main>
  );
}
