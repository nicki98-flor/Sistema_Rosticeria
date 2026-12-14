import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as crypto from 'crypto';
import * as bcrypt from 'bcryptjs';
import { RecuperacionPassword } from './recuperacion_password.entity';
import { Usuario } from '../usuario/usuario.entity';
import { MailerService } from './mailer.service';
import {
  SolicitarRecuperacionDto,
  AutorizarRecuperacionDto,
  RestablecerPasswordDto,
} from './dto/solicitar-recuperacion.dto';

@Injectable()
export class RecuperacionPasswordService {
  private readonly logger = new Logger(RecuperacionPasswordService.name);

  constructor(
    @InjectRepository(RecuperacionPassword)
    private readonly recRepo: Repository<RecuperacionPassword>,
    @InjectRepository(Usuario)
    private readonly userRepo: Repository<Usuario>,
    private readonly mailerService: MailerService,
  ) {}

  /**
   * Paso 1: El usuario solicita recuperación de contraseña.
   * Se registra la solicitud en estado PENDING y se notifica al administrador.
   */
  async solicitarRecuperacion(dto: SolicitarRecuperacionDto) {
    const emailNorm = dto.correo.trim().toLowerCase();
    const usuario = await this.userRepo.findOne({
      where: { correo: emailNorm },
      relations: ['rol'],
    });

    // Mensaje genérico de seguridad para no revelar existencia de cuentas
    if (!usuario) {
      this.logger.warn('[Recuperación] Solicitud sin cuenta coincidente.');
      return {
        success: true,
        mensaje: this.getRecoveryMessage(),
        smtp_configurado: this.mailerService.isConfigured(),
        aviso_smtp: this.mailerService.isConfigured() ? undefined : 'El servicio de correo necesita configuración SMTP. Contacte al administrador.',
      };
    }

    if (!usuario.activo) {
      return {
        success: true,
        mensaje: this.getRecoveryMessage(),
        smtp_configurado: this.mailerService.isConfigured(),
        aviso_smtp: this.mailerService.isConfigured() ? undefined : 'El servicio de correo necesita configuración SMTP. Contacte al administrador.',
      };
    }

    const recentRequests = await this.recRepo.find({
      where: { id_usuario: usuario.id_usuario },
      order: { fecha_creacion: 'DESC' },
      take: 3,
    });
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    if (recentRequests.length >= 3 && new Date(recentRequests[2].fecha_creacion).getTime() > oneHourAgo) {
      return {
        success: true,
        mensaje: this.getRecoveryMessage(),
        smtp_configurado: this.mailerService.isConfigured(),
        aviso_smtp: this.mailerService.isConfigured() ? undefined : 'El servicio de correo necesita configuración SMTP. Contacte al administrador.',
      };
    }

    // Invalidar solicitudes anteriores sin usar de este usuario
    await this.recRepo
      .createQueryBuilder()
      .update(RecuperacionPassword)
      .set({ fecha_uso: new Date() })
      .where('id_usuario = :id AND fecha_uso IS NULL', { id: usuario.id_usuario })
      .execute();

    // Generar token único para que el administrador autorice la solicitud
    const rawAdminToken = crypto.randomBytes(32).toString('hex');
    const adminTokenHash = crypto.createHash('sha256').update(rawAdminToken).digest('hex');

    // Expiración de la solicitud de 24 horas
    const expiracion = new Date();
    expiracion.setHours(expiracion.getHours() + 24);

    // Formato seguro: PENDING:adminTokenHash
    const registro = this.recRepo.create({
      id_usuario: usuario.id_usuario,
      token_hash: `PENDING:${adminTokenHash}`,
      fecha_expiracion: expiracion,
    });

    await this.recRepo.save(registro);

    // Construir enlace de autorización para el administrador
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const authLink = `${frontendUrl}/recuperar-password/autorizar?token=${rawAdminToken}`;
    const adminEmail = this.mailerService.getAdminEmail();

    // Enviar notificación al correo del administrador
    const mailResult = await this.mailerService.sendMail({
      to: adminEmail,
      subject: `[BROASTER EXPRESS] Solicitud de Recuperación de Contraseña - ${usuario.nombres} ${usuario.apellidos}`,
      text: `BROASTER EXPRESS - SOLICITUD DE RECUPERACIÓN DE CONTRASEÑA\n\nEl colaborador ${usuario.nombres} ${usuario.apellidos} (${usuario.correo}) con rol ${usuario.rol?.nombre || 'CAJERO'} ha solicitado restablecer su contraseña de acceso.\n\nPara verificar y autorizar esta solicitud, ingrese al siguiente enlace oficial:\n${authLink}\n\nEste enlace expira en 24 horas y solo puede utilizarse una vez.\nSi usted no reconoce esta solicitud, no ingrese al enlace.`,
      html: `
        <div style="font-family: Arial, sans-serif; background-color: #FFF8F0; padding: 24px; color: #292D35;">
          <div style="max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 2px solid #F0E8DF; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
            <div style="background-color: #E50914; padding: 20px; text-align: center; border-bottom: 4px solid #FFB800;">
              <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 900; text-transform: uppercase;">BROASTER EXPRESS</h1>
              <p style="color: #FFB800; margin: 4px 0 0 0; font-size: 12px; font-weight: bold; text-transform: uppercase;">Seguridad y Control de Accesos</p>
            </div>
            <div style="padding: 24px;">
              <h2 style="color: #292D35; font-size: 18px; margin-top: 0;">Solicitud de Recuperación de Contraseña</h2>
              <p style="font-size: 14px; line-height: 1.5; color: #555;">Se ha registrado una solicitud de restablecimiento de contraseña para el siguiente colaborador de la rosticería:</p>
              
              <table style="width: 100%; border-collapse: collapse; margin: 16px 0; background: #FFF8F0; border-radius: 8px; border: 1px solid #F0E8DF;">
                <tr>
                  <td style="padding: 10px 14px; font-weight: bold; font-size: 13px; color: #666; width: 40%;">Colaborador:</td>
                  <td style="padding: 10px 14px; font-weight: bold; font-size: 13px; color: #292D35;">${usuario.nombres} ${usuario.apellidos}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-weight: bold; font-size: 13px; color: #666;">Correo registrado:</td>
                  <td style="padding: 10px 14px; font-size: 13px; color: #292D35; font-family: monospace;">${usuario.correo}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-weight: bold; font-size: 13px; color: #666;">Rol asignado:</td>
                  <td style="padding: 10px 14px; font-size: 13px; color: #E50914; font-weight: bold;">${usuario.rol?.nombre || 'CAJERO'}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-weight: bold; font-size: 13px; color: #666;">Fecha y hora:</td>
                  <td style="padding: 10px 14px; font-size: 13px; color: #555;">${new Date().toLocaleString('es-BO')}</td>
                </tr>
              </table>

              <p style="font-size: 13px; color: #555; line-height: 1.5;">Como Administrador, verifique la identidad del colaborador. Si la solicitud es legítima, presione el siguiente botón para autorizar el restablecimiento:</p>

              <div style="text-align: center; margin: 24px 0;">
                <a href="${authLink}" style="background-color: #E50914; color: #ffffff; text-decoration: none; padding: 14px 28px; font-size: 14px; font-weight: 900; border-radius: 12px; display: inline-block; box-shadow: 0 4px 10px rgba(229,9,20,0.3); text-transform: uppercase;">Autorizar Solicitud de Recuperación</a>
              </div>

              <p style="font-size: 11px; color: #888; text-align: center; margin-bottom: 0;">
                Este enlace de autorización expira en 24 horas y es de un solo uso.<br/>
                Si no reconoce esta solicitud, ignórela o notifíquelo de inmediato.
              </p>
            </div>
          </div>
        </div>
      `,
    });
    if (!mailResult.enviado) this.logger.error(`[Recuperación] No se pudo entregar la notificación: ${mailResult.mensaje}`);

    return {
      success: true,
      mensaje: this.getRecoveryMessage(),
      smtp_configurado: this.mailerService.isConfigured(),
      aviso_smtp: this.mailerService.isConfigured() ? undefined : 'El servicio de correo necesita configuración SMTP. Contacte al administrador.',
    };
  }

  private getRecoveryMessage(): string {
    return 'Si los datos corresponden a una cuenta activa, se registró la solicitud para verificación del administrador.';
  }

  /**
   * Paso 2: El administrador verifica y autoriza la solicitud de recuperación.
   */
  async autorizarRecuperacion(dto: AutorizarRecuperacionDto) {
    const adminTokenHash = crypto.createHash('sha256').update(dto.token_admin.trim()).digest('hex');
    const targetPattern = `PENDING:${adminTokenHash}`;

    const registro = await this.recRepo.findOne({
      where: { token_hash: targetPattern },
    });

    if (!registro || registro.fecha_uso || !registro.token_hash.startsWith('PENDING:')) {
      throw new BadRequestException(
        'El enlace de autorización es inválido, ha expirado o ya ha sido utilizado.',
      );
    }

    return this.emitirRestablecimiento(registro);
  }

  async autorizarSolicitudAdministrador(idRecuperacion: number) {
    const registro = await this.recRepo.findOne({ where: { id_recuperacion: idRecuperacion } });
    if (!registro || registro.fecha_uso || !registro.token_hash.startsWith('PENDING:')) {
      throw new BadRequestException('La solicitud ya fue procesada o no está pendiente.');
    }
    return this.emitirRestablecimiento(registro);
  }

  private async emitirRestablecimiento(registro: RecuperacionPassword) {
    if (new Date() > new Date(registro.fecha_expiracion)) {
      throw new BadRequestException('La solicitud de recuperación ha expirado. El usuario debe solicitar una nueva.');
    }

    const usuario = await this.userRepo.findOne({
      where: { id_usuario: registro.id_usuario },
      relations: ['rol'],
    });

    if (!usuario) {
      throw new NotFoundException('El usuario asociado a esta solicitud ya no existe en el sistema.');
    }

    // Generar token seguro para el restablecimiento del usuario
    const rawUserToken = crypto.randomBytes(32).toString('hex');
    const userTokenHash = crypto.createHash('sha256').update(rawUserToken).digest('hex');

    // Transicionar el estado del registro a AUTHORIZED:userTokenHash
    registro.token_hash = `AUTHORIZED:${userTokenHash}`;
    // Se otorga 1 hora adicional al usuario para ingresar su nueva contraseña
    const nuevaExpiracion = new Date();
    nuevaExpiracion.setHours(nuevaExpiracion.getHours() + 2);
    registro.fecha_expiracion = nuevaExpiracion;

    await this.recRepo.save(registro);

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const resetLink = `${frontendUrl}/recuperar-password/restablecer?token=${rawUserToken}`;

    // Notificar al correo del colaborador si SMTP está configurado
    const mailResult = await this.mailerService.sendMail({
      to: usuario.correo,
      subject: '[BROASTER EXPRESS] Su solicitud de recuperación ha sido autorizada',
      text: `Hola ${usuario.nombres},\n\nEl administrador ha autorizado su solicitud de recuperación de contraseña.\nIngrese al siguiente enlace para definir su nueva contraseña:\n${resetLink}\n\nEste enlace expira en 2 horas.`,
      html: `
        <div style="font-family: Arial, sans-serif; background-color: #FFF8F0; padding: 24px; color: #292D35;">
          <div style="max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 2px solid #F0E8DF; padding: 24px;">
            <h2 style="color: #E50914; margin-top: 0;">Solicitud de Recuperación Autorizada</h2>
            <p>Hola <strong>${usuario.nombres}</strong>,</p>
            <p>El administrador de Broaster Express ha autorizado su solicitud de restablecimiento de contraseña.</p>
            <p>Haga clic en el siguiente botón para establecer su nueva contraseña de acceso:</p>
            <div style="text-align: center; margin: 24px 0;">
              <a href="${resetLink}" style="background-color: #E50914; color: #ffffff; text-decoration: none; padding: 12px 24px; font-weight: bold; border-radius: 12px; display: inline-block;">Restablecer mi Contraseña</a>
            </div>
            <p style="font-size: 12px; color: #777;">Este enlace es de uso único y expira en 2 horas.</p>
          </div>
        </div>
      `,
    });

    return {
      success: true,
      mensaje: `Solicitud autorizada exitosamente para el usuario ${usuario.nombres} ${usuario.apellidos}.`,
      usuario: {
        id_usuario: usuario.id_usuario,
        nombre_completo: `${usuario.nombres} ${usuario.apellidos}`,
        correo: usuario.correo,
        rol: usuario.rol?.nombre || 'CAJERO',
      },
      token_restablecimiento: rawUserToken,
      enlace_restablecimiento: resetLink,
      correo_enviado: mailResult.enviado,
    };
  }

  /**
   * Paso 3: El usuario ingresa el token autorizado y establece su nueva contraseña.
   */
  async restablecerPassword(dto: RestablecerPasswordDto) {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
    if (!passwordRegex.test(dto.nueva_password)) {
      throw new BadRequestException(
        'La nueva contraseña no cumple con los requisitos de seguridad (mínimo 8 caracteres, al menos una mayúscula, una minúscula, un número y un símbolo especial).',
      );
    }

    const userTokenHash = crypto.createHash('sha256').update(dto.token.trim()).digest('hex');
    const targetPattern = `AUTHORIZED:${userTokenHash}`;

    const registro = await this.recRepo.findOne({
      where: { token_hash: targetPattern },
    });

    if (!registro || registro.fecha_uso) {
      throw new BadRequestException(
        'El enlace o token de restablecimiento es inválido, no ha sido autorizado o ya ha sido utilizado.',
      );
    }

    if (new Date() > new Date(registro.fecha_expiracion)) {
      throw new BadRequestException(
        'El token ha expirado. Por favor, solicita una nueva recuperación de contraseña.',
      );
    }

    const usuario = await this.userRepo.findOne({
      where: { id_usuario: registro.id_usuario },
    });

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado en la base de datos.');
    }

    // Hash seguro con bcryptjs (10 salt rounds)
    const saltRounds = 10;
    usuario.password_hash = await bcrypt.hash(dto.nueva_password, saltRounds);
    usuario.intentos_fallidos = 0;
    usuario.bloqueado_hasta = null as any;

    await this.userRepo.save(usuario);

    // Marcar token como utilizado de forma irreversible
    registro.fecha_uso = new Date();
    await this.recRepo.save(registro);

    // Invalidar cualquier otro token remanente para este usuario
    await this.recRepo
      .createQueryBuilder()
      .update(RecuperacionPassword)
      .set({ fecha_uso: new Date() })
      .where('id_usuario = :id AND id_recuperacion != :currentId', {
        id: usuario.id_usuario,
        currentId: registro.id_recuperacion,
      })
      .execute();

    this.logger.log(`[Contraseña Restablecida] Usuario ID #${usuario.id_usuario} (${usuario.correo}) actualizó su contraseña exitosamente.`);

    return {
      success: true,
      mensaje: '¡Contraseña actualizada exitosamente! Ya puedes iniciar sesión con tus nuevas credenciales.',
    };
  }

  /**
   * Consulta detalles de una solicitud pendiente para el administrador
   */
  async verificarTokenAdmin(tokenAdmin: string) {
    const adminTokenHash = crypto.createHash('sha256').update(tokenAdmin.trim()).digest('hex');
    const targetPattern = `PENDING:${adminTokenHash}`;

    const registro = await this.recRepo.findOne({
      where: { token_hash: targetPattern },
    });

    if (!registro || registro.fecha_uso) {
      return {
        valido: false,
        mensaje: 'La solicitud no existe, ya fue procesada o el token es inválido.',
      };
    }

    if (new Date() > new Date(registro.fecha_expiracion)) {
      return {
        valido: false,
        mensaje: 'Esta solicitud de recuperación ya ha expirado.',
      };
    }

    const usuario = await this.userRepo.findOne({
      where: { id_usuario: registro.id_usuario },
      relations: ['rol'],
    });

    if (!usuario) {
      return { valido: false, mensaje: 'Usuario no encontrado.' };
    }

    return {
      valido: true,
      solicitud: {
        id_recuperacion: registro.id_recuperacion,
        fecha_creacion: registro.fecha_creacion,
        fecha_expiracion: registro.fecha_expiracion,
        usuario: {
          id_usuario: usuario.id_usuario,
          nombre_completo: `${usuario.nombres} ${usuario.apellidos}`,
          correo: usuario.correo,
          rol: usuario.rol?.nombre || 'CAJERO',
        },
      },
    };
  }

  /**
   * Lista solicitudes de recuperación para auditoría del administrador
   */
  async listarSolicitudes() {
    const solicitudes = await this.recRepo.find({
      order: { id_recuperacion: 'DESC' },
      take: 30,
    });

    const userIds = Array.from(new Set(solicitudes.map((s) => s.id_usuario)));
    const usuarios = await this.userRepo.findByIds(userIds);
    const userMap = new Map<number, Usuario>();
    usuarios.forEach((u) => userMap.set(u.id_usuario, u));

    return solicitudes.map((s) => {
      const u = userMap.get(s.id_usuario);
      const isPending = s.token_hash.startsWith('PENDING:');
      const isAuthorized = s.token_hash.startsWith('AUTHORIZED:');
      const isUsed = Boolean(s.fecha_uso);
      const isExpired = new Date() > new Date(s.fecha_expiracion);

      let estado = 'PENDIENTE';
      if (isUsed) estado = 'COMPLETADA';
      else if (isExpired) estado = 'EXPIRADA';
      else if (isAuthorized) estado = 'AUTORIZADA';

      return {
        id_recuperacion: s.id_recuperacion,
        id_usuario: s.id_usuario,
        colaborador: u ? `${u.nombres} ${u.apellidos}` : 'Usuario desconocido',
        correo: u?.correo || 'N/A',
        rol: u?.rol?.nombre || 'CAJERO',
        estado,
        fecha_creacion: s.fecha_creacion,
        fecha_expiracion: s.fecha_expiracion,
        fecha_uso: s.fecha_uso,
      };
    });
  }
}
