export type PasswordStrengthLevel = 'DEBIL' | 'INTERMEDIO' | 'FUERTE';
export type PasswordStrengthLabel = 'Débil' | 'Intermedio' | 'Fuerte';

export const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export const STRONG_PASSWORD_MESSAGE =
  'La contraseña debe tener nivel Fuerte: mínimo 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.';

export interface PasswordStrengthResult {
  level: PasswordStrengthLevel;
  label: PasswordStrengthLabel;
  score: number;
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
    return { level: 'FUERTE', label: 'Fuerte', score, checks };
  }

  if (value.length >= 6 && score >= 3) {
    return { level: 'INTERMEDIO', label: 'Intermedio', score, checks };
  }

  return { level: 'DEBIL', label: 'Débil', score, checks };
}
