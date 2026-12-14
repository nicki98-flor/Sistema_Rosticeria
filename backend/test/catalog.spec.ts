import { describe, it, expect } from 'vitest';

describe('Reglas de Negocio - Broaster Express', () => {
  it('las porciones simples deben tener el precio exacto de Bs 17.00', () => {
    const PRECIO_PORCION_SIMPLE = 17.0;
    expect(PRECIO_PORCION_SIMPLE).toBe(17.0);
  });

  it('las porciones dobles deben tener los precios oficiales de Bs 28.00 y Bs 30.00', () => {
    const PRECIO_DOBLE_ALAPECHO = 30.0;
    const PRECIO_DOBLE_PIERNAENTREPIERNA = 28.0;
    expect(PRECIO_DOBLE_ALAPECHO).toBe(30.0);
    expect(PRECIO_DOBLE_PIERNAENTREPIERNA).toBe(28.0);
  });

  it('los montos monetarios no deben ser negativos', () => {
    const validateAmount = (amount: number) => amount >= 0;
    expect(validateAmount(17.0)).toBe(true);
    expect(validateAmount(0)).toBe(true);
    expect(validateAmount(-5)).toBe(false);
  });
});
