import { describe, expect, it } from 'vitest';
import * as bcrypt from 'bcryptjs';
import {
  evaluatePasswordStrength,
  STRONG_PASSWORD_REGEX,
} from '../src/common/utils/password-strength.util';

describe('Validación de contraseña (Débil / Intermedio / Fuerte)', () => {
  it('clasifica contraseñas cortas o simples como Débil', () => {
    expect(evaluatePasswordStrength('1234').label).toBe('Débil');
    expect(evaluatePasswordStrength('abcdef').label).toBe('Débil');
    expect(evaluatePasswordStrength('12345678').label).toBe('Débil');
  });

  it('clasifica contraseñas con 3 o 4 criterios como Intermedio', () => {
    expect(evaluatePasswordStrength('Abc123').label).toBe('Intermedio');
    expect(evaluatePasswordStrength('Abcd1234').label).toBe('Intermedio');
    expect(evaluatePasswordStrength('abcd1234*').label).toBe('Intermedio');
  });

  it('clasifica contraseñas que cumplen los 5 criterios como Fuerte', () => {
    const res = evaluatePasswordStrength('Cajero123*Seguro');
    expect(res.level).toBe('FUERTE');
    expect(res.label).toBe('Fuerte');
    expect(res.score).toBe(5);
    expect(STRONG_PASSWORD_REGEX.test('Cajero123*Seguro')).toBe(true);
  });

  it('encripta la contraseña con bcryptjs de forma irreversible y verificable', async () => {
    const plain = 'Cajero123*Seguro';
    const hash = await bcrypt.hash(plain, 10);
    expect(hash).not.toBe(plain);
    expect(hash.startsWith('$2')).toBe(true);
    await expect(bcrypt.compare(plain, hash)).resolves.toBe(true);
    await expect(bcrypt.compare('OtraClave123*', hash)).resolves.toBe(false);
  });
});
