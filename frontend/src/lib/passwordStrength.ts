export type PasswordStrengthLevel = 'DEBIL' | 'INTERMEDIO' | 'FUERTE';
export type PasswordStrengthLabel = 'Débil' | 'Intermedio' | 'Fuerte';

export interface PasswordStrengthResult {
  level: PasswordStrengthLevel;
  label: PasswordStrengthLabel;
  score: number;
  percent: 33 | 66 | 100;
  barColorClass: string;
  badgeClass: string;
  checks: {
    hasMinLength: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const value = password || '';
  const checks = {
    hasMinLength: value.length >= 8,
    hasUppercase: /[A-Z]/.test(value),
    hasLowercase: /[a-z]/.test(value),
    hasNumber: /\d/.test(value),
    hasSpecial: /[^A-Za-z0-9]/.test(value),
  };

  const score =
    (checks.hasMinLength ? 1 : 0) +
    (checks.hasUppercase ? 1 : 0) +
    (checks.hasLowercase ? 1 : 0) +
    (checks.hasNumber ? 1 : 0) +
    (checks.hasSpecial ? 1 : 0);

  if (score === 5) {
    return {
      level: 'FUERTE',
      label: 'Fuerte',
      score,
      percent: 100,
      barColorClass: 'bg-emerald-500',
      badgeClass: 'border-emerald-200 bg-emerald-100 text-emerald-800',
      checks,
    };
  }

  if (value.length >= 6 && score >= 3) {
    return {
      level: 'INTERMEDIO',
      label: 'Intermedio',
      score,
      percent: 66,
      barColorClass: 'bg-amber-500',
      badgeClass: 'border-amber-200 bg-amber-100 text-amber-800',
      checks,
    };
  }

  return {
    level: 'DEBIL',
    label: 'Débil',
    score,
    percent: 33,
    barColorClass: 'bg-red-500',
    badgeClass: 'border-red-200 bg-red-100 text-red-800',
    checks,
  };
}
