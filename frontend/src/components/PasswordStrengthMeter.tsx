'use client';

import React from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { evaluatePasswordStrength } from '@/lib/passwordStrength';

interface PasswordStrengthMeterProps {
  password: string;
  confirmPassword?: string;
  showConfirmCheck?: boolean;
  compact?: boolean;
}

export function PasswordStrengthMeter({
  password,
  confirmPassword = '',
  showConfirmCheck = false,
  compact = false,
}: PasswordStrengthMeterProps) {
  const strength = evaluatePasswordStrength(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const requirements = [
    { met: strength.checks.hasMinLength, text: 'Mínimo 8 caracteres' },
    { met: strength.checks.hasUppercase, text: 'Al menos una mayúscula (A-Z)' },
    { met: strength.checks.hasLowercase, text: 'Al menos una minúscula (a-z)' },
    { met: strength.checks.hasNumber, text: 'Al menos un número (0-9)' },
    { met: strength.checks.hasSpecial, text: 'Carácter especial (@$!%*?&#._-)' },
    ...(showConfirmCheck
      ? [{ met: passwordsMatch, text: 'Las contraseñas coinciden' }]
      : []),
  ];

  return (
    <div className="space-y-2.5">
      {password.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#785044]">Nivel de contraseña:</span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black uppercase ${strength.badgeClass}`}
            >
              {strength.label}
            </span>
          </div>

          {/* Barra segmentada de 3 niveles: Débil / Intermedio / Fuerte */}
          <div className="grid grid-cols-3 gap-1.5" aria-label={`Fortaleza: ${strength.label}`}>
            <div
              className={`h-2 rounded-full transition-colors ${
                strength.percent >= 33 ? strength.barColorClass : 'bg-slate-200'
              }`}
            />
            <div
              className={`h-2 rounded-full transition-colors ${
                strength.percent >= 66 ? strength.barColorClass : 'bg-slate-200'
              }`}
            />
            <div
              className={`h-2 rounded-full transition-colors ${
                strength.percent === 100 ? strength.barColorClass : 'bg-slate-200'
              }`}
            />
          </div>

          <div className="flex justify-between text-[10px] font-semibold text-[#785044]">
            <span className={strength.level === 'DEBIL' ? 'font-black text-red-700' : ''}>
              Débil
            </span>
            <span className={strength.level === 'INTERMEDIO' ? 'font-black text-amber-700' : ''}>
              Intermedio
            </span>
            <span className={strength.level === 'FUERTE' ? 'font-black text-emerald-700' : ''}>
              Fuerte
            </span>
          </div>
        </div>
      )}

      <div
        className={`rounded-2xl border border-[#EFC9A5] bg-[#FFF1DF] ${compact ? 'p-3 space-y-1.5' : 'p-3.5 space-y-2'}`}
      >
        <p className="flex items-center gap-1.5 text-[11px] font-black uppercase text-[#C91019]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>Requisitos para nivel Fuerte:</span>
        </p>

        <div className={`grid grid-cols-1 ${compact ? '' : 'sm:grid-cols-2'} gap-1.5 text-xs`}>
          {requirements.map((item) => (
            <div
              key={item.text}
              className={`flex items-center space-x-2 transition ${
                item.met ? 'font-semibold text-emerald-700' : 'text-slate-500'
              }`}
            >
              <div
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                  item.met ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'
                }`}
              >
                {item.met ? <Check className="h-3 w-3" /> : <span className="text-[10px]">•</span>}
              </div>
              <span className={compact ? 'text-[11px]' : 'text-xs'}>{item.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
