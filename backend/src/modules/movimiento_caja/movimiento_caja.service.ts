import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MovimientoCaja } from './movimiento_caja.entity';
import { CreateMovimientoCajaDto } from './dto/create-movimiento_caja.dto';
import { TurnoCaja } from '../turno_caja/turno_caja.entity';

@Injectable()
export class MovimientoCajaService {
  constructor(
    @InjectRepository(MovimientoCaja)
    private readonly movimientoRepo: Repository<MovimientoCaja>,
    @InjectRepository(TurnoCaja)
    private readonly turnoRepo: Repository<TurnoCaja>,
  ) {}

  async findAll(limit: number = 50): Promise<MovimientoCaja[]> {
    return this.movimientoRepo.find({
      relations: ['turno_caja', 'usuario'],
      order: { fecha_movimiento: 'DESC' },
      take: limit,
    });
  }

  async findByShift(idTurno: number): Promise<MovimientoCaja[]> {
    return this.movimientoRepo.find({
      where: { id_turno_caja: idTurno },
      relations: ['usuario'],
      order: { fecha_movimiento: 'ASC' },
    });
  }

  async create(dto: CreateMovimientoCajaDto, userId: number = 1): Promise<MovimientoCaja> {
    if (!Number.isFinite(dto.monto) || dto.monto <= 0) throw new BadRequestException('El monto debe ser mayor a cero.');
    return this.movimientoRepo.manager.transaction(async (manager) => {
      const turno = await manager.findOne(TurnoCaja, { where: { id_turno_caja: dto.id_turno_caja }, lock: { mode: 'pessimistic_write' } });
      if (!turno || turno.estado !== 'ABIERTA') throw new BadRequestException('Solo se pueden registrar movimientos en una caja abierta.');
      const mov = manager.create(MovimientoCaja, {
        id_turno_caja: dto.id_turno_caja,
        id_usuario: userId,
        tipo_movimiento: dto.tipo_movimiento,
        metodo_pago: dto.metodo_pago,
        concepto: dto.concepto,
        monto: dto.monto,
        observacion: dto.observacion,
      });
      return manager.save(MovimientoCaja, mov);
    });
  }
}
