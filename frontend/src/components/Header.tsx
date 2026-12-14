'use client';

import React, { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { LogIn, LogOut, Menu, X, ShoppingCart, User } from 'lucide-react';
import { clearSession, getSessionUser } from '@/lib/auth';
import { checkBackendHealth, registerLogoutEvent } from '@/lib/api';

interface HeaderProps {
  mobileMenuOpen?: boolean;
  onToggleMobileMenu?: () => void;
}

export function Header({
  mobileMenuOpen,
  onToggleMobileMenu,
}: HeaderProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [currentUser, setCurrentUser] = useState<{
    nombres?: string;
    nombre_completo?: string;
    rol?: string;
    correo?: string;
  } | null>(null);
  const [backendConnected, setBackendConnected] = useState(false);

  useEffect(() => {
    startTransition(() => {
      const user = getSessionUser();
      if (user) {
        setCurrentUser(user);
      }
    });
  }, []);

  useEffect(() => {
    let mounted = true;
    const refreshBackendStatus = async () => {
      const health = await checkBackendHealth();
      if (mounted) setBackendConnected(health.status === 'ok');
    };
    void refreshBackendStatus();
    const interval = window.setInterval(() => void refreshBackendStatus(), 15000);
    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, []);

  const handleLogout = async () => {
    try { await registerLogoutEvent(); } catch { /* La sesión local debe cerrarse aunque el servidor no responda. */ }
    clearSession();
    setCurrentUser(null);
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b-4 border-[#FFBE25] bg-gradient-to-r from-[#632015] via-[#54170F] to-[#42130F] text-white shadow-[0_5px_18px_rgb(75_33_24_/_18%)] no-print">
      <div className="mx-auto flex min-h-16 max-w-[1600px] items-center justify-between gap-2 px-3 sm:min-h-[76px] sm:px-5 lg:px-7">
        {/* Lado izquierdo: Botón menú móvil + Logo oficial */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {/* Botón hamburguesa móvil */}
          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="rounded-xl p-2 text-white transition hover:bg-white/10 active:bg-white/15 focus:outline-none md:hidden"
            aria-label="Abrir menú"
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>

          {/* Logo e identidad de marca - Redirige a la página de inicio */}
          <Link href="/" className="group flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="relative h-12 w-12 shrink-0 drop-shadow-md transition group-hover:scale-105 sm:h-16 sm:w-16">
              <Image
                src="/logo-broaster.png"
                alt="Broaster Express"
                fill
                sizes="(max-width: 640px) 48px, 64px"
                className="object-contain"
                priority
                unoptimized
              />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1 sm:gap-1.5">
                <span className="text-base font-black italic uppercase tracking-tight text-white drop-shadow-sm sm:text-2xl">
                  Broaster
                </span>
                <span className="text-base font-black italic uppercase tracking-tight text-[#FFBE25] drop-shadow-sm sm:text-2xl">
                  Express
                </span>
              </div>
              <span className="flex items-center gap-1.5 text-[8px] font-semibold uppercase tracking-wider text-white/85 sm:text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FFBE25]"></span>
                Rosticería & Punto de Venta
              </span>
            </div>
          </Link>
        </div>

        {/* Lado derecho: Sesión del personal y botón de pedidos */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {/* Indicador de conexión con backend */}
          <button
            type="button"
            title={backendConnected ? 'Servidor Conectado' : 'Sin Conexión con Backend'}
            aria-label={backendConnected ? 'Sistema conectado' : 'Sistema desconectado'}
            aria-live="polite"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/25 bg-black/20 transition hover:bg-white/10"
          >
            <span className={`h-3 w-3 rounded-full ${backendConnected ? 'bg-[#48C982]' : 'bg-[#F04444]'}`} />
          </button>

          {/* Botón Destacado: Hacer un Pedido (POS) */}
          <Link
            href="/pos"
            className="flex items-center gap-1.5 rounded-full border border-[#FFD96D] bg-gradient-to-b from-[#FFBE25] to-[#FF9416] px-2.5 py-2 text-[11px] font-black text-[#4B2118] shadow-md transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 sm:gap-2 sm:px-4 sm:text-sm"
          >
            <ShoppingCart className="h-4 w-4 text-[#632015]" />
            <span className="hidden sm:inline">Hacer un Pedido</span>
            <span className="sm:hidden">Pedido</span>
          </Link>

          {/* Estado de usuario o acceso */}
          {currentUser ? (
            <div className="flex items-center space-x-2">
              <div className="hidden lg:flex flex-col rounded-full border border-white/15 bg-black/20 px-3 py-1 text-right leading-tight">
                <span className="text-xs font-bold text-white flex items-center gap-1 justify-end">
                  <User className="h-3.5 w-3.5 text-[#FFBE25]" />
                  {currentUser.nombres || currentUser.nombre_completo}
                </span>
                <span className="text-[10px] font-mono font-bold uppercase text-[#FFBE25]">
                  {currentUser.rol || 'PERSONAL'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Cerrar sesión"
                className="flex items-center gap-1 rounded-full border border-white/25 bg-black/20 px-2.5 py-2 text-xs font-bold text-white transition hover:bg-white/10 sm:px-3"
              >
                <LogOut className="h-4 w-4 text-[#FFBE25]" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center space-x-1.5 bg-[#FFF8EF] hover:bg-[#EFC9A5] text-[#C91019] text-xs sm:text-sm font-extrabold px-3.5 py-2 rounded-xl transition shadow-md"
            >
              <LogIn className="w-4 h-4" />
              <span>Ingreso</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
