import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Usuario } from './usuario.entity';
import { Rol } from '../rol/rol.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import {
  evaluatePasswordStrength,
  STRONG_PASSWORD_MESSAGE,
} from '../../common/utils/password-strength.util';

@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
    @InjectRepository(Rol)
    private readonly rolRepo: Repository<Rol>,
  ) {}

  async findAll() {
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

  async findOne(id: number): Promise<Usuario> {
    const usuario = await this.usuarioRepo.findOne({
      where: { id_usuario: id },
      relations: ['rol'],
    });
    if (!usuario) {
      throw new NotFoundException(`Usuario con ID ${id} no encontrado.`);
    }
    return usuario;
  }

  async findByEmail(correo: string): Promise<Usuario | null> {
    return this.usuarioRepo.findOne({
      where: { correo },
      relations: ['rol'],
    });
  }

  async create(dto: CreateUserDto) {
    const strength = evaluatePasswordStrength(dto.password);
    if (strength.level !== 'FUERTE') {
      throw new BadRequestException(
        `Nivel detectado: ${strength.label}. ${STRONG_PASSWORD_MESSAGE}`,
      );
    }

    const emailNorm = dto.correo.trim().toLowerCase();
    const existe = await this.usuarioRepo.findOne({ where: { correo: emailNorm } });
    if (existe) {
      throw new ConflictException(`Ya existe un usuario con el correo "${dto.correo}".`);
    }

    const rol = await this.rolRepo.findOne({ where: { id_rol: dto.id_rol } });
    if (!rol) {
      throw new BadRequestException(`El rol con ID ${dto.id_rol} no es válido.`);
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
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
      nombre_completo: `${guardado.nombres} ${guardado.apellidos}`.trim(),
      correo: guardado.correo,
      id_rol: guardado.id_rol,
      rol: rol.nombre,
      activo: guardado.activo,
      nivel_seguridad: strength.label,
    };
  }

  async update(id: number, dto: UpdateUserDto) {
    const usuario = await this.findOne(id);

    if (dto.correo && dto.correo.trim().toLowerCase() !== usuario.correo) {
      const emailNorm = dto.correo.trim().toLowerCase();
      const existe = await this.usuarioRepo.findOne({ where: { correo: emailNorm } });
      if (existe) {
        throw new ConflictException(`El correo "${dto.correo}" ya está en uso.`);
      }
      usuario.correo = emailNorm;
    }

    if (dto.id_rol) {
      const rol = await this.rolRepo.findOne({ where: { id_rol: dto.id_rol } });
      if (!rol) {
        throw new BadRequestException(`El rol con ID ${dto.id_rol} no es válido.`);
      }
      usuario.id_rol = dto.id_rol;
      usuario.rol = rol;
    }

    if (dto.nombres) usuario.nombres = dto.nombres.trim();
    if (dto.apellidos) usuario.apellidos = dto.apellidos.trim();
    if (dto.activo !== undefined) usuario.activo = dto.activo;

    if (dto.password) {
      const strength = evaluatePasswordStrength(dto.password);
      if (strength.level !== 'FUERTE') {
        throw new BadRequestException(
          `Nivel detectado: ${strength.label}. ${STRONG_PASSWORD_MESSAGE}`,
        );
      }
      usuario.password_hash = await bcrypt.hash(dto.password, 10);
    }

    return this.usuarioRepo.save(usuario);
  }

  async toggleUserStatus(id: number) {
    const usuario = await this.findOne(id);
    usuario.activo = !usuario.activo;
    const actualizado = await this.usuarioRepo.save(usuario);

    return {
      id_usuario: actualizado.id_usuario,
      activo: actualizado.activo,
      mensaje: `Usuario ${actualizado.activo ? 'activado' : 'desactivado'} exitosamente.`,
    };
  }
}
