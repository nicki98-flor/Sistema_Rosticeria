import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditoriaOperacion } from './auditoria_operacion.entity';
import { RecordAuditoriaDto } from './dto/create-auditoria.dto';

@Injectable()
export class AuditoriaOperacionService {
  constructor(
    @InjectRepository(AuditoriaOperacion)
    private readonly auditRepo: Repository<AuditoriaOperacion>,
  ) {}

  async findAll(limit: number = 50): Promise<AuditoriaOperacion[]> {
    return this.auditRepo.find({
      order: { fecha_evento: 'DESC' },
      take: limit,
    });
  }

  async record(dto: RecordAuditoriaDto): Promise<AuditoriaOperacion> {
    const entry = this.auditRepo.create({
      ...dto,
      datos_anteriores: dto.datos_anteriores ?? {},
      datos_nuevos: dto.datos_nuevos ?? {},
    });
    return this.auditRepo.save(entry);
  }
}
