import { Injectable } from '@nestjs/common';
import { randomBytes, randomInt, timingSafeEqual } from 'crypto';

export interface CaptchaChallenge {
  id: string;
  imagen: string;
  expira_en: number;
}

interface CaptchaEntry {
  answer: string;
  expiresAt: number;
}

/** Tiempo de vida de cada reto: 5 minutos. */
const CAPTCHA_TTL_MS = 5 * 60 * 1000;
/** Límite defensivo para evitar crecimiento de memoria. */
const MAX_CHALLENGES = 5000;
/** Alfabeto sin caracteres ambiguos (0/O, 1/I/L). */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 5;
const WIDTH = 220;
const HEIGHT = 72;
const INK_COLORS = ['#4B2118', '#632015', '#C91019', '#7A3B1E'];

/**
 * CAPTCHA local del sistema Broaster Express.
 *
 * Genera la imagen SVG y guarda la respuesta únicamente en la memoria del
 * servidor. No depende de Cloudflare ni de ningún proveedor externo.
 *
 * Nota: al usar memoria del proceso, los retos son válidos para una sola
 * instancia del backend. Si en el futuro se despliegan varias instancias,
 * conviene mover el almacenamiento a Redis o a la base de datos.
 */
@Injectable()
export class CaptchaService {
  private readonly challenges = new Map<string, CaptchaEntry>();

  /**
   * Crea un reto nuevo y devuelve la imagen lista para mostrarse en el frontend.
   */
  createChallenge(): CaptchaChallenge {
    this.purgeExpired();

    const code = this.generateCode();
    const id = randomBytes(18).toString('hex');
    this.challenges.set(id, {
      answer: code,
      expiresAt: Date.now() + CAPTCHA_TTL_MS,
    });

    const svg = this.renderSvg(code);

    return {
      id,
      imagen: `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`,
      expira_en: Math.floor(CAPTCHA_TTL_MS / 1000),
    };
  }

  /**
   * Valida la respuesta del usuario. El reto se consume siempre (un solo uso),
   * incluso cuando la respuesta es incorrecta, para impedir fuerza bruta.
   */
  validate(id: string, answer: string): boolean {
    if (!id || !answer) return false;

    const challenge = this.challenges.get(id);
    if (!challenge) return false;

    this.challenges.delete(id);

    if (challenge.expiresAt <= Date.now()) return false;

    const expected = Buffer.from(challenge.answer, 'utf8');
    const provided = Buffer.from(answer.trim().toUpperCase().replace(/\s+/g, ''), 'utf8');

    if (expected.length !== provided.length) return false;
    return timingSafeEqual(expected, provided);
  }

  private generateCode(): string {
    let code = '';
    for (let index = 0; index < CODE_LENGTH; index += 1) {
      code += ALPHABET[randomInt(0, ALPHABET.length)];
    }
    return code;
  }

  private purgeExpired(): void {
    const now = Date.now();
    for (const [id, entry] of this.challenges) {
      if (entry.expiresAt <= now) this.challenges.delete(id);
    }

    // Si aún se alcanzó el máximo, descarta los retos más antiguos.
    while (this.challenges.size >= MAX_CHALLENGES) {
      const oldest = this.challenges.keys().next().value;
      if (oldest === undefined) break;
      this.challenges.delete(oldest);
    }
  }

  private renderSvg(code: string): string {
    const characters = code.split('');
    const slot = WIDTH / (characters.length + 1);

    const noiseDots = Array.from({ length: 32 }, () => {
      const color = randomInt(0, 2) === 0 ? '#E8B98F' : '#C98B5E';
      return `<circle cx="${randomInt(0, WIDTH)}" cy="${randomInt(0, HEIGHT)}" r="${randomInt(1, 3)}" fill="${color}" />`;
    }).join('');

    const noiseLines = Array.from({ length: 5 }, () => {
      const color = randomInt(0, 2) === 0 ? '#EFC9A5' : '#D9A57C';
      return `<line x1="${randomInt(0, WIDTH)}" y1="${randomInt(0, HEIGHT)}" x2="${randomInt(0, WIDTH)}" y2="${randomInt(0, HEIGHT)}" stroke="${color}" stroke-width="${randomInt(1, 3)}" />`;
    }).join('');

    const glyphs = characters
      .map((character, index) => {
        const x = slot * (index + 0.9) + randomInt(-3, 4);
        const y = HEIGHT / 2 + randomInt(-4, 5);
        const rotation = randomInt(-22, 23);
        const fontSize = randomInt(30, 38);
        const color = INK_COLORS[randomInt(0, INK_COLORS.length)];
        return `<text x="${x.toFixed(1)}" y="${y}" font-family="Verdana, Arial, sans-serif" font-size="${fontSize}" font-weight="700" fill="${color}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${rotation} ${x.toFixed(1)} ${y})">${character}</text>`;
      })
      .join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="Código de verificación"><rect width="${WIDTH}" height="${HEIGHT}" rx="10" fill="#FFF1DF" />${noiseDots}${noiseLines}${glyphs}</svg>`;
  }
}
