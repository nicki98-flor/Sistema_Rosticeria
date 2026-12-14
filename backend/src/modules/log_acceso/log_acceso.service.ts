import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { LogAcceso } from './log_acceso.entity';
import { Usuario } from '../usuario/usuario.entity';

export interface EnrichedLogAcceso {
  id_log: number;
  id_usuario: number | null;
  usuario_nombre: string | null;
  usuario_rol: string | null;
  correo_intentado: string | null;
  evento: LogAcceso['evento'];
  direccion_ip: string | null;
  navegador: string | null;
  fecha_evento: Date;
}

@Injectable()
export class LogAccesoService {
  constructor(
    @InjectRepository(LogAcceso)
    private readonly logRepo: Repository<LogAcceso>,
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
  ) {}

  async findAll(
    limit: number = 100,
    evento?: LogAcceso['evento'],
  ): Promise<EnrichedLogAcceso[]> {
    const safeLimit = Math.min(Math.max(Number.isFinite(limit) ? limit : 100, 1), 500);
    const logs = await this.logRepo.find({
      where: evento ? { evento } : undefined,
      order: { fecha_evento: 'DESC', id_log: 'DESC' },
      take: safeLimit,
    });

    const userIds = Array.from(
      new Set(logs.map((item) => item.id_usuario).filter((id): id is number => Boolean(id))),
    );
    const userMap = new Map<number, Usuario>();

    if (userIds.length > 0) {
      const usuarios = await this.usuarioRepo.find({
        where: { id_usuario: In(userIds) },
        relations: ['rol'],
      });
      usuarios.forEach((u) => userMap.set(u.id_usuario, u));
    }

    return logs.map((item) => {
      const usuario = item.id_usuario ? userMap.get(item.id_usuario) : undefined;
      return {
        id_log: item.id_log,
        id_usuario: item.id_usuario ?? null,
        usuario_nombre: usuario ? `${usuario.nombres} ${usuario.apellidos}`.trim() : null,
        usuario_rol: usuario?.rol?.nombre ?? null,
        correo_intentado: item.correo_intentado ?? usuario?.correo ?? null,
        evento: item.evento,
        direccion_ip: item.direccion_ip ?? null,
        navegador: item.navegador ?? null,
        fecha_evento: item.fecha_evento,
      };
    });
  }

  async registrar(
    evento: LogAcceso['evento'],
    correoIntentado?: string,
    idUsuario?: number,
    ip?: string,
    navegador?: string,
  ): Promise<LogAcceso> {
    const cleanIp = ip ? ip.replace(/^::ffff:/, '').slice(0, 45) : undefined;
    const cleanBrowser = navegador ? navegador.trim().slice(0, 500) : undefined;
    const log = this.logRepo.create({
      evento,
      correo_intentado: correoIntentado?.slice(0, 150),
      id_usuario: idUsuario,
      direccion_ip: cleanIp,
      navegador: cleanBrowser,
    });
    return this.logRepo.save(log);
  }
}
