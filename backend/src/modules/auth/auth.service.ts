import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { Usuario } from '../usuario/usuario.entity';
import { Rol } from '../rol/rol.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterUserDto } from './dto/register-user.dto';
import { CreateUserDto } from '../usuario/dto/create-user.dto';
import { LogAccesoService } from '../log_acceso/log_acceso.service';
import {
  evaluatePasswordStrength,
  STRONG_PASSWORD_MESSAGE,
} from '../../common/utils/password-strength.util';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
    @InjectRepository(Rol)
    private readonly rolRepo: Repository<Rol>,
    private readonly jwtService: JwtService,
    private readonly logAccesoService: LogAccesoService,
  ) {}

  /**
   * Valida credenciales con control de bloqueo por fuerza bruta (3 intentos)
   */
  async validateUser(
    correo: string,
    pass: string,
    accessDetails: { ip?: string; navegador?: string } = {},
  ): Promise<Usuario> {
    const emailNorm = correo.trim().toLowerCase();
    const usuario = await this.usuarioRepo.findOne({
      where: { correo: emailNorm },
      relations: ['rol'],
    });

    if (!usuario) {
      await this.logAccesoService.registrar(
        'LOGIN_FALLIDO',
        emailNorm,
        undefined,
        accessDetails.ip,
        accessDetails.navegador,
      );
      throw new UnauthorizedException('Credenciales inválidas. Verifique su correo y contraseña.');
    }

    if (!usuario.activo) {
      await this.logAccesoService.registrar(
        'LOGIN_FALLIDO',
        usuario.correo,
        usuario.id_usuario,
        accessDetails.ip,
        accessDetails.navegador,
      );
      throw new UnauthorizedException('Esta cuenta se encuentra desactivada por la administración.');
    }

    // Verificar si la cuenta está bloqueada temporalmente
    if (usuario.bloqueado_hasta && new Date(usuario.bloqueado_hasta) > new Date()) {
      await this.logAccesoService.registrar(
        'CUENTA_BLOQUEADA',
        usuario.correo,
        usuario.id_usuario,
        accessDetails.ip,
        accessDetails.navegador,
      );
      const tiempoRestante = Math.ceil(
        (new Date(usuario.bloqueado_hasta).getTime() - Date.now()) / (60 * 1000),
      );
      throw new UnauthorizedException(
        `Cuenta bloqueada temporalmente por exceso de intentos fallidos. Intente de nuevo en ${tiempoRestante} minuto(s).`,
      );
    }

    const match = await bcrypt.compare(pass, usuario.password_hash);
    if (!match) {
      usuario.intentos_fallidos = (usuario.intentos_fallidos || 0) + 1;
      const lockedNow = usuario.intentos_fallidos >= 3;
      if (lockedNow) {
        usuario.bloqueado_hasta = new Date(Date.now() + 15 * 60 * 1000); // 15 min bloqueo
      }
      await this.usuarioRepo.save(usuario);

      await this.logAccesoService.registrar(
        lockedNow ? 'CUENTA_BLOQUEADA' : 'LOGIN_FALLIDO',
        usuario.correo,
        usuario.id_usuario,
        accessDetails.ip,
        accessDetails.navegador,
      );

      const intentosRestantes = Math.max(0, 3 - usuario.intentos_fallidos);
      if (intentosRestantes === 0) {
        throw new UnauthorizedException(
          'Ha superado los 3 intentos permitidos. Su cuenta ha sido bloqueada por 15 minutos.',
        );
      }
      throw new UnauthorizedException(
        `Credenciales incorrectas. Le quedan ${intentosRestantes} intento(s) antes del bloqueo.`,
      );
    }

    // Si tuvo éxito, restablecemos contador de intentos fallidos
    usuario.intentos_fallidos = 0;
    usuario.bloqueado_hasta = null as any;
    await this.usuarioRepo.save(usuario);

    return usuario;
  }

  /** Verifica el token del widget Turnstile desde el servidor; falla cerrado si Cloudflare no valida. */
  private async verifyTurnstileToken(token: string): Promise<void> {
    const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
    if (!secret) {
      throw new ServiceUnavailableException('Cloudflare Turnstile no está configurado en el servidor.');
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret, response: token }),
        signal: controller.signal,
      });
      const result = await response.json() as { success?: boolean; action?: string; hostname?: string };
      const expectedHostname = process.env.TURNSTILE_EXPECTED_HOSTNAME?.trim();
      if (!response.ok || !result.success || (result.action && result.action !== 'login') || (expectedHostname && result.hostname !== expectedHostname)) {
        throw new BadRequestException('No se pudo validar Turnstile. Completa nuevamente la verificación.');
      }
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof ServiceUnavailableException) throw error;
      throw new ServiceUnavailableException('No se pudo contactar Cloudflare para validar Turnstile. Intenta nuevamente.');
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Inicia sesión y genera token JWT oficial
   */
  async login(dto: LoginDto, accessDetails: { ip?: string; navegador?: string } = {}) {
    await this.verifyTurnstileToken(dto.turnstile_token);
    const usuario = await this.validateUser(dto.correo, dto.password, accessDetails);

    const payload = {
      sub: usuario.id_usuario,
      correo: usuario.correo,
      nombre_completo: `${usuario.nombres} ${usuario.apellidos}`,
      rol: usuario.rol?.nombre || 'CAJERO',
    };

    const token = this.jwtService.sign(payload);

    await this.logAccesoService.registrar(
      'LOGIN',
      usuario.correo,
      usuario.id_usuario,
      accessDetails.ip,
      accessDetails.navegador,
    );

    return {
      success: true,
      mensaje: '¡Inicio de sesión exitoso!',
      token,
      usuario: {
        id_usuario: usuario.id_usuario,
        nombres: usuario.nombres,
        apellidos: usuario.apellidos,
        nombre_completo: `${usuario.nombres} ${usuario.apellidos}`,
        correo: usuario.correo,
        rol: usuario.rol?.nombre || 'CAJERO',
        activo: usuario.activo,
      },
    };
  }

  async logout(idUsuario: number, correo: string, accessDetails: { ip?: string; navegador?: string } = {}) {
    await this.logAccesoService.registrar(
      'LOGOUT',
      correo,
      idUsuario,
      accessDetails.ip,
      accessDetails.navegador,
    );
    return { success: true, mensaje: 'Salida registrada.' };
  }

  /**
   * Retorna todos los usuarios del sistema para el panel de administración
   */
  async findAllUsers() {
    const usuarios = await this.usuarioRepo.find({
      relations: ['rol'],
      order: { id_usuario: 'ASC' },
    });

    return usuarios.map((u) => ({
      id_usuario: u.id_usuario,
      nombres: u.nombres,
      apellidos: u.apellidos,
      nombre_completo: `${u.nombres} ${u.apellidos}`.trim(),
      correo: u.correo,
      rol: u.rol?.nombre || 'SIN_ROL',
      id_rol: u.id_rol,
      activo: u.activo,
      intentos_fallidos: u.intentos_fallidos,
      bloqueado_hasta: u.bloqueado_hasta,
      fecha_creacion: u.fecha_creacion,
    }));
  }

  /**
   * Registro público/de autoservicio con validación estricta de seguridad.
   * Por directriz de seguridad de la rosticería, el registro público asigna
   * inmutablemente el rol CAJERO (id 2). Solo administradores pueden asignar roles privilegiados.
   */
  async register(dto: RegisterUserDto) {
    const strength = evaluatePasswordStrength(dto.password);
    if (strength.level !== 'FUERTE') {
      throw new BadRequestException(
        `Nivel detectado: ${strength.label}. ${STRONG_PASSWORD_MESSAGE}`,
      );
    }

    const cajeroRole = await this.rolRepo.findOne({ where: { nombre: 'CAJERO' } });
    if (!cajeroRole) {
      throw new BadRequestException('No se encuentra configurado el rol predeterminado de cajero.');
    }

    // El rol de autoservicio se resuelve en el servidor y nunca se acepta del cliente.
    return this.createUser({
      nombres: dto.nombres,
      apellidos: dto.apellidos,
      correo: dto.correo,
      password: dto.password,
      id_rol: cajeroRole.id_rol,
    });
  }

  /**
   * Registra un nuevo colaborador con validaciones de unicidad de correo, rol y fortaleza de contraseña
   */
  async createUser(dto: CreateUserDto) {
    const strength = evaluatePasswordStrength(dto.password);
    if (strength.level !== 'FUERTE') {
      throw new BadRequestException(
        `Nivel detectado: ${strength.label}. ${STRONG_PASSWORD_MESSAGE}`,
      );
    }

    const emailNorm = dto.correo.trim().toLowerCase();

    const existe = await this.usuarioRepo.findOne({ where: { correo: emailNorm } });
    if (existe) {
      throw new BadRequestException(`El correo "${dto.correo}" ya está registrado en el sistema.`);
    }

    const rol = await this.rolRepo.findOne({ where: { id_rol: dto.id_rol } });
    if (!rol) {
      throw new BadRequestException(`El rol seleccionado no es válido.`);
    }

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(dto.password, saltRounds);

    const nuevoUsuario = this.usuarioRepo.create({
      id_rol: dto.id_rol,
      nombres: dto.nombres.trim(),
      apellidos: dto.apellidos.trim(),
      correo: emailNorm,
      password_hash: passwordHash,
      activo: true,
      intentos_fallidos: 0,
    });

    const guardado = await this.usuarioRepo.save(nuevoUsuario);

    return {
      id_usuario: guardado.id_usuario,
      nombres: guardado.nombres,
      apellidos: guardado.apellidos,
      nombre_completo: `${guardado.nombres} ${guardado.apellidos}`,
      correo: guardado.correo,
      id_rol: guardado.id_rol,
      rol: rol.nombre,
      activo: guardado.activo,
      nivel_seguridad: strength.label,
    };
  }

  /**
   * Activa o desactiva a un colaborador
   */
  async toggleUserStatus(id: number) {
    const usuario = await this.usuarioRepo.findOne({ where: { id_usuario: id } });
    if (!usuario) {
      throw new NotFoundException(`Usuario con ID ${id} no encontrado.`);
    }

    usuario.activo = !usuario.activo;
    const actualizado = await this.usuarioRepo.save(usuario);

    return {
      id_usuario: actualizado.id_usuario,
      activo: actualizado.activo,
      mensaje: `Usuario ${actualizado.activo ? 'activado' : 'desactivado'} con éxito.`,
    };
  }

  /**
   * Obtiene la lista de roles del sistema
   */
  async findAllRoles() {
    return this.rolRepo.find({ order: { id_rol: 'ASC' } });
  }
}
