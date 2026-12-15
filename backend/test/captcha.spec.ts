import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { CaptchaService } from '../src/modules/auth/captcha.service';
import { AuthController } from '../src/modules/auth/auth.controller';
import { AuthService } from '../src/modules/auth/auth.service';
import { JwtAccessGuard } from '../src/common/guards/jwt-access.guard';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Usuario } from '../src/modules/usuario/usuario.entity';

describe('CaptchaService y endpoint público /api/v1/auth/captcha', () => {
  it('genera un reto SVG base64 válido con identificador y tiempo de expiración', () => {
    const service = new CaptchaService();
    const challenge = service.createChallenge();

    expect(challenge.id).toMatch(/^[0-9a-f]{36}$/);
    expect(challenge.imagen.startsWith('data:image/svg+xml;base64,')).toBe(true);
    expect(challenge.expira_en).toBe(300);

    const svg = Buffer.from(
      challenge.imagen.replace('data:image/svg+xml;base64,', ''),
      'base64',
    ).toString('utf8');
    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');
  });

  it('valida la respuesta correcta una sola vez (insensible a mayúsculas) y consume el reto', () => {
    const service = new CaptchaService();
    const challenge = service.createChallenge();
    const svg = Buffer.from(
      challenge.imagen.replace('data:image/svg+xml;base64,', ''),
      'base64',
    ).toString('utf8');
    const code = Array.from(svg.matchAll(/>([A-Z0-9])<\/text>/g), (m) => m[1]).join('');

    expect(code).toHaveLength(5);
    expect(service.validate(challenge.id, code.toLowerCase())).toBe(true);
    expect(service.validate(challenge.id, code)).toBe(false);
  });

  it('rechaza respuestas incorrectas y consume el reto para evitar fuerza bruta', () => {
    const service = new CaptchaService();
    const challenge = service.createChallenge();
    const svg = Buffer.from(
      challenge.imagen.replace('data:image/svg+xml;base64,', ''),
      'base64',
    ).toString('utf8');
    const code = Array.from(svg.matchAll(/>([A-Z0-9])<\/text>/g), (m) => m[1]).join('');

    expect(service.validate(challenge.id, '00000')).toBe(false);
    expect(service.validate(challenge.id, code)).toBe(false);
  });

  it('expone GET /api/v1/auth/captcha públicamente (HTTP 200 sin JWT)', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        CaptchaService,
        { provide: AuthService, useValue: {} },
        { provide: JwtService, useValue: { verifyAsync: async () => ({}) } },
        { provide: getRepositoryToken(Usuario), useValue: {} },
        Reflector,
        { provide: APP_GUARD, useClass: JwtAccessGuard },
      ],
    }).compile();

    const app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();

    const server = app.listen(0);
    const address = (await server).address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/v1/auth/captcha`);
      expect(response.status).toBe(200);
      const body = (await response.json()) as { id: string; imagen: string; expira_en: number };
      expect(body.id).toMatch(/^[0-9a-f]{36}$/);
      expect(body.imagen.startsWith('data:image/svg+xml;base64,')).toBe(true);
      expect(body.expira_en).toBe(300);
    } finally {
      await app.close();
    }
  });
});
