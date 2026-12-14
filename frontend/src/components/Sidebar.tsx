'use client';

import React, { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  Layers,
  Archive,
  DollarSign,
  BarChart3,
  Users,
  ShieldCheck,
  X,
} from 'lucide-react';
import { isUserAdmin } from '@/lib/auth';

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const isAdmin = useSyncExternalStore(
    (callback) => {
      window.addEventListener('storage', callback);
      return () => window.removeEventListener('storage', callback);
    },
    isUserAdmin,
    () => false,
  );

  const menuItems = [
    {
      name: 'Inicio / Panel',
      href: '/',
      icon: LayoutDashboard,
      active: pathname === '/',
      available: true,
      adminOnly: false,
    },
    {
      name: 'Hacer Pedido (POS)',
      href: '/pos',
      icon: ShoppingCart,
      active: pathname === '/pos',
      available: true,
      adminOnly: false,
    },
    {
      name: 'Catálogo de Menú',
      href: '/catalogo',
      icon: Layers,
      active: pathname === '/catalogo',
      available: true,
      adminOnly: false,
    },
    {
      name: 'Control de Caja',
      href: '/caja',
      icon: DollarSign,
      active: pathname === '/caja',
      available: true,
      adminOnly: false,
    },
    {
      name: 'Usuarios y Roles',
      href: '/usuarios',
      icon: Users,
      active: pathname === '/usuarios',
      available: true,
      adminOnly: true,
    },
    {
      name: 'Inventario',
      href: '/inventario',
      icon: Archive,
      active: pathname === '/inventario',
      available: true,
      adminOnly: true,
    },
    {
      name: 'Reportes y Estadísticas',
      href: '/reportes',
      icon: BarChart3,
      active: pathname === '/reportes',
      available: true,
      adminOnly: true,
    },
  ];

  const visibleItems = menuItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <>
      {/* Backdrop oscuro para móvil */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden backdrop-blur-sm transition-opacity no-print"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Navegación lateral con superficie crema y acentos de marca */}
      <aside
        className={`fixed md:sticky top-16 sm:top-20 md:top-auto left-0 bottom-0 z-50 md:z-10 w-[min(18rem,88vw)] shrink-0 border-r border-[#EFC9A5] bg-[#FFF8EF] p-4 text-[#4B2118] shadow-[4px_0_18px_rgb(99_32_21_/_5%)] flex flex-col justify-between transform transition-transform duration-300 ease-in-out md:translate-x-0 ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        } min-h-[calc(100vh-4rem)] sm:min-h-[calc(100vh-5rem)] no-print`}
      >
        <div>
          {/* Cabecera del menú en móvil */}
          <div className="flex md:hidden items-center justify-between pb-3 mb-3 border-b border-[#EFC9A5]">
            <span className="text-xs font-black uppercase text-[#C91019] tracking-wider">
              Navegación del Sistema
            </span>
            <button
              onClick={onCloseMobile}
              className="p-1 rounded-lg text-slate-400 hover:text-[#4B2118] hover:bg-[#FFF1DF]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="hidden md:block border-b border-[#EFC9A5] px-3 py-2 text-[10px] font-extrabold uppercase tracking-[.12em] text-[#785044]">
            Módulos del Sistema
          </div>

          <nav className="mt-2 space-y-1.5">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              if (item.available) {
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={onCloseMobile}
                    className={`flex items-center space-x-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition ${
                      item.active
                        ? 'bg-gradient-to-r from-[#C91019] to-[#E21B19] text-white shadow-md shadow-[#C91019]/25 font-bold'
                        : 'text-[#4B2118] hover:bg-[#FFF1DF] hover:text-[#C91019]'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 ${
                        item.active ? 'text-white' : 'text-[#C91019]'
                      }`}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              }

              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs text-slate-400 cursor-not-allowed select-none group bg-[#FFF1DF]/50 border border-[#EFC9A5]"
                >
                  <div className="flex items-center space-x-3">
                    <Icon className="w-4 h-4 text-slate-400" />
                    <span>{item.name}</span>
                  </div>
                  <span className="text-[9px] font-mono uppercase bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded">
                    Próx
                  </span>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Footer del Sidebar */}
        <div className="space-y-1 rounded-2xl border border-[#EFC9A5] bg-gradient-to-br from-[#FFF8EF] to-[#FFE5AE] p-3 text-[11px] text-[#785044]">
          <div className="flex items-center space-x-1.5 font-bold text-[#632015]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#16834B]" />
            <span>Broaster Express POS</span>
          </div>
          <p className="text-[10px] text-slate-400">
            Sucursal Central • Sistema de Gestión
          </p>
        </div>
      </aside>
    </>
  );
}
