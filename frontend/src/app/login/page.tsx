'use client';

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle, Eye, EyeOff, Lock, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { loginUser } from '@/lib/api';
import { isUserAuthenticated, setSession } from '@/lib/auth';

type TurnstileWidget = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    action: string;
    callback: (token: string) => void;
    'expired-callback': () => void;
    'error-callback': () => void;
  }) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window { turnstile?: TurnstileWidget }
}

export default function LoginPage() {
  const router = useRouter();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReady, setTurnstileReady] = useState(false);
  const [turnstileError, setTurnstileError] = useState('');
  const turnstileContainer = useRef<HTMLDivElement>(null);
  const turnstileWidgetId = useRef<string | null>(null);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => { if (isUserAuthenticated()) router.replace('/'); }, [router]);

  const renderTurnstile = useCallback(() => {
    if (!turnstileReady || !turnstileSiteKey || !window.turnstile || !turnstileContainer.current || turnstileWidgetId.current) return;
    try {
      turnstileWidgetId.current = window.turnstile.render(turnstileContainer.current, {
        sitekey: turnstileSiteKey,
        action: 'login',
        callback: (token) => { setTurnstileToken(token); setTurnstileError(''); },
        'expired-callback': () => setTurnstileToken(''),
        'error-callback': () => { setTurnstileToken(''); setTurnstileError('No se pudo completar la verificación. Vuelve a intentarlo.'); },
      });
    } catch {
      setTurnstileError('No se pudo iniciar la verificación. Recarga esta página.');
    }
  }, [turnstileReady, turnstileSiteKey]);

  useEffect(() => {
    renderTurnstile();
    return () => {
      if (turnstileWidgetId.current && window.turnstile) window.turnstile.remove(turnstileWidgetId.current);
      turnstileWidgetId.current = null;
    };
  }, [renderTurnstile]);

  const resetTurnstile = useCallback(() => {
    setTurnstileToken('');
    setTurnstileError('');
    if (turnstileWidgetId.current && window.turnstile) window.turnstile.reset(turnstileWidgetId.current);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!correo.trim() || !password) { setMessage('Ingresa tu correo y contraseña.'); setIsSuccess(false); return; }
    if (!turnstileToken) { setMessage('Completa la verificación de Cloudflare Turnstile.'); setIsSuccess(false); return; }
    setLoading(true); setMessage('');
    let loggedIn = false;
    try {
      const response = await loginUser(correo.trim(), password, turnstileToken);
      setSession(response.token, response.usuario);
      loggedIn = true;
      setIsSuccess(true); setMessage(`Bienvenido/a, ${response.usuario.nombre_completo}.`);
      setTimeout(() => router.push('/'), 500);
    } catch (error) {
      setIsSuccess(false); setMessage(error instanceof Error ? error.message : 'No se pudo iniciar sesión.');
    } finally {
      setLoading(false);
      if (!loggedIn) resetTurnstile();
    }
  }

  return <>{turnstileSiteKey && <Script
    src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
    strategy="afterInteractive"
    onReady={() => {
      if (window.turnstile) {
        setTurnstileError('');
        setTurnstileReady(true);
      } else {
        setTurnstileError('No se pudo iniciar la verificación. Recarga esta página.');
      }
    }}
    onError={() => setTurnstileError('No se pudo cargar la verificación. Revisa tu conexión y recarga esta página.')}
  />}<main className="auth-shell min-h-[100dvh] bg-[#FFF1DF] px-4 py-8 sm:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(360px,480px)] lg:items-center lg:gap-12 lg:px-[clamp(32px,9vw,140px)]">
    <section className="mx-auto mb-7 flex w-full max-w-md flex-col items-center text-center lg:mb-0 lg:max-w-lg lg:items-start lg:text-left">
      <div className="relative h-28 w-28 sm:h-36 sm:w-36 lg:h-48 lg:w-48">
        <Image src="/logo-broaster.png" alt="Broaster Express" fill sizes="(max-width: 1024px) 144px, 192px" className="object-contain" priority unoptimized />
      </div>
      <span className="mt-3 text-xs font-black uppercase tracking-[.2em] text-[#C91019]">Sistema de gestión</span>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-[#4B2118] sm:text-4xl">Broaster Express</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-[#785044]">Ventas, caja e inventario en un solo lugar para el equipo de la rosticería.</p>
    </section>

    <section className="mx-auto w-full max-w-md rounded-3xl border border-[#EFC9A5] bg-[#FFF8EF] p-6 shadow-xl shadow-[#632015]/[.06] sm:p-8">
      <div className="mb-6">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#EFC9A5] bg-[#FFF1DF] px-3 py-1.5 text-xs font-bold text-[#632015]"><ShieldCheck className="h-4 w-4"/>Acceso para el personal</span>
        <h2 className="mt-4 text-2xl font-black text-[#4B2118]">Iniciar sesión</h2>
        <p className="mt-1 text-sm text-[#785044]">Ingresa con tus credenciales autorizadas.</p>
      </div>
      {message && <div role="status" className={`mb-5 flex gap-3 rounded-xl border p-3 text-sm ${isSuccess ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
        {isSuccess ? <CheckCircle className="h-5 w-5 shrink-0"/> : <AlertCircle className="h-5 w-5 shrink-0"/>}<span>{message}</span>
      </div>}
      <form className="space-y-4" onSubmit={handleSubmit}>
        <label className="block text-sm font-semibold text-[#4B2118]" htmlFor="correo">Correo electrónico
          <span className="relative mt-1.5 block"><Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#785044]"/><input id="correo" name="correo" type="email" autoComplete="username" required value={correo} onChange={(event) => setCorreo(event.target.value)} className="w-full rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] py-3 pl-10 pr-3 text-sm outline-none transition focus:border-[#C91019] focus:ring-2 focus:ring-[#C91019]/15" placeholder="usuario@broasterexpress.com"/></span>
        </label>
        <label className="block text-sm font-semibold text-[#4B2118]" htmlFor="password">Contraseña
          <span className="relative mt-1.5 block"><Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#785044]"/><input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] py-3 pl-10 pr-12 text-sm outline-none transition focus:border-[#C91019] focus:ring-2 focus:ring-[#C91019]/15" placeholder="••••••••••••"/><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#785044] hover:text-[#632015]" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{showPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}</button></span>
        </label>
        <div className="rounded-xl border border-[#EFC9A5] bg-[#FFF1DF] p-3">
          <p className="mb-2 text-sm font-bold text-[#4B2118]">Verificación de seguridad</p>
          {turnstileSiteKey ? <div ref={turnstileContainer} className="min-h-[65px]" aria-label="Cloudflare Turnstile"/> : <p role="alert" className="text-xs text-red-700">Configura NEXT_PUBLIC_TURNSTILE_SITE_KEY en frontend/.env.local para mostrar la verificación.</p>}
          {turnstileSiteKey && <p role="status" className={`mt-1 text-xs ${turnstileError ? 'text-red-700' : 'text-[#785044]'}`}>
            {turnstileError || (turnstileToken ? 'Verificación completada.' : turnstileReady ? 'Espera la confirmación de Cloudflare o marca la casilla si aparece.' : 'Cargando la verificación…')}
          </p>}
          {turnstileError && <button type="button" onClick={() => {
            if (turnstileWidgetId.current) resetTurnstile();
            else window.location.reload();
          }} className="mt-2 text-xs font-semibold text-[#632015] underline">Reintentar verificación</button>}
        </div>
        <div className="flex justify-end"><Link href="/recuperar-password" className="text-sm font-semibold text-[#632015] hover:underline">¿Olvidaste tu contraseña?</Link></div>
        <button type="submit" disabled={loading || !turnstileToken || !turnstileSiteKey} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C91019] px-4 py-3.5 text-sm font-black text-white shadow-md transition hover:bg-[#632015] disabled:cursor-wait disabled:opacity-60">{loading && <RefreshCw className="h-4 w-4 animate-spin"/>}{loading ? 'Verificando…' : 'Ingresar al sistema'}</button>
      </form>
      <div className="mt-6 border-t border-[#EFC9A5] pt-4 text-center text-xs leading-5 text-[#785044] space-y-3">
        <div className="space-y-2">
          <p className="font-medium">¿Eres colaborador nuevo en Broaster Express?</p>
          <Link
            href="/registro"
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#C91019] bg-[#FFF1DF] px-4 py-2.5 text-sm font-black text-[#C91019] transition hover:bg-[#C91019] hover:text-white"
          >
            Crear cuenta
          </Link>
        </div>
        <p className="text-[11px] text-[#785044]/90">Las cuentas con permisos de administración son gestionadas por el responsable.</p>
      </div>
    </section>
  </main></>;
}
