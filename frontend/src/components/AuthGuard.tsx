'use client';

import React, { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { isUserAuthenticated, clearSession, getUserRole } from '@/lib/auth';

interface AuthGuardProps {
  children: React.ReactNode;
  requiredRole?: string;
}

export function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    startTransition(() => {
      const auth = isUserAuthenticated();
      if (!auth) {
        clearSession();
        setAuthorized(false);
        router.replace('/login');
      } else if (requiredRole && getUserRole() !== requiredRole) {
        setAuthorized(false);
        router.replace('/');
      } else {
        setAuthorized(true);
      }
    });
  }, [router, requiredRole]);

  if (authorized === null) {
    return (
      <div className="min-h-screen bg-[#FFF1DF] flex flex-col items-center justify-center p-6 text-[#4B2118]">
        <div className="w-12 h-12 border-4 border-[#C91019] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-[#4B2118]/80 uppercase tracking-wider">
          Verificando credenciales del personal...
        </p>
      </div>
    );
  }

  if (!authorized) {
    return null;
  }

  return <>{children}</>;
}
