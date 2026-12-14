import { describe, expect, it, vi } from 'vitest';
import { LogAccesoService } from '../src/modules/log_acceso/log_acceso.service';

describe('LogAccesoService (Auditoría de ingreso y salida)', () => {
  it('normaliza IP IPv4-mapped y guarda evento, navegador e ID de usuario', async () => {
    const create = vi.fn((data) => data);
    const save = vi.fn(async (data) => ({ id_log: 1, fecha_evento: new Date(), ...data }));
    const service = new LogAccesoService(
      { create, save } as never,
      { find: vi.fn(async () => []) } as never,
    );

    const saved = await service.registrar(
      'LOGIN',
      'admin@broasterexpress.com',
      1,
      '::ffff:192.168.1.25',
      'Mozilla/5.0 Chrome/142.0',
    );

    expect(create).toHaveBeenCalledWith({
      evento: 'LOGIN',
      correo_intentado: 'admin@broasterexpress.com',
      id_usuario: 1,
      direccion_ip: '192.168.1.25',
      navegador: 'Mozilla/5.0 Chrome/142.0',
    });
    expect(saved.evento).toBe('LOGIN');
    expect(saved.direccion_ip).toBe('192.168.1.25');
  });

  it('enriquece el historial con nombre completo y rol del usuario', async () => {
    const now = new Date();
    const logRepo = {
      find: vi.fn(async () => [
        {
          id_log: 10,
          id_usuario: 2,
          correo_intentado: 'cajero@broasterexpress.com',
          evento: 'LOGOUT',
          direccion_ip: '127.0.0.1',
          navegador: 'Mozilla/5.0 Safari/605.1.15',
          fecha_evento: now,
        },
      ]),
    };
    const usuarioRepo = {
      find: vi.fn(async () => [
        {
          id_usuario: 2,
          nombres: 'Ana',
          apellidos: 'Flores',
          correo: 'cajero@broasterexpress.com',
          rol: { nombre: 'CAJERO' },
        },
      ]),
    };

    const service = new LogAccesoService(logRepo as never, usuarioRepo as never);
    const items = await service.findAll(50);

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id_log: 10,
      usuario_nombre: 'Ana Flores',
      usuario_rol: 'CAJERO',
      evento: 'LOGOUT',
      direccion_ip: '127.0.0.1',
      navegador: 'Mozilla/5.0 Safari/605.1.15',
      fecha_evento: now,
    });
  });
});
