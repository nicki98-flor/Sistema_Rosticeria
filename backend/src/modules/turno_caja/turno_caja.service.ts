import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TurnoCaja } from './turno_caja.entity';
import { MovimientoCaja } from '../movimiento_caja/movimiento_caja.entity';
import { Venta } from '../venta/venta.entity';
import { calculateCashTotals } from './cash-calculations';
import { OpenShiftDto, CloseShiftDto } from './dto/open-shift.dto';

@Injectable()
export class TurnoCajaService {
  constructor(
    @InjectRepository(TurnoCaja)
    private readonly turnoRepo: Repository<TurnoCaja>,
    @InjectRepository(MovimientoCaja)
    private readonly movimientoRepo: Repository<MovimientoCaja>,
    @InjectRepository(Venta)
    private readonly ventaRepo: Repository<Venta>,
  ) {}

  async getActiveShift(): Promise<TurnoCaja | null> {
    return this.turnoRepo.findOne({
      where: { estado: 'ABIERTA' },
      relations: ['usuario_apertura', 'usuario_cierre'],
      order: { id_turno_caja: 'DESC' },
    });
  }

  async openShift(dto: OpenShiftDto, userId: number = 1): Promise<TurnoCaja> {
    if (!Number.isFinite(dto.monto_inicial) || dto.monto_inicial < 0) {
      throw new BadRequestException('El monto inicial debe ser un número igual o mayor a cero.');
    }
    const runner = this.turnoRepo.manager.connection.createQueryRunner();
    await runner.connect();
    await runner.startTransaction();
    try {
      await runner.query("SELECT pg_advisory_xact_lock(hashtext('rosticeria_turno_caja_abierto'))");
      const existing = await runner.manager.findOne(TurnoCaja, { where: { estado: 'ABIERTA' } });
      if (existing) throw new BadRequestException(`Ya existe un turno de caja abierto (#${existing.id_turno_caja}).`);
      const turno = runner.manager.create(TurnoCaja, {
        id_usuario_apertura: userId, monto_inicial: dto.monto_inicial,
        // El arqueo esperado se completa al cerrar. La restricción ck_caja_datos_cierre
        // exige que los campos de cierre permanezcan vacíos mientras el turno está abierto.
        estado: 'ABIERTA', observacion_apertura: dto.observacion_apertura,
      });
      const saved = await runner.manager.save(TurnoCaja, turno);
      await runner.commitTransaction();
      return saved;
    } catch (error) {
      await runner.rollbackTransaction();
      throw error;
    } finally {
      await runner.release();
    }
  }

  async closeShift(dto: CloseShiftDto, userId: number = 1): Promise<TurnoCaja> {
    if (!Number.isFinite(dto.monto_contado) || dto.monto_contado < 0) throw new BadRequestException('El efectivo contado debe ser igual o mayor a cero.');
    return this.turnoRepo.manager.transaction(async (manager) => {
      const turno = await manager.findOne(TurnoCaja, { where: { estado: 'ABIERTA' }, lock: { mode: 'pessimistic_write' } });
      if (!turno) throw new NotFoundException('No existe ningún turno de caja abierto para cerrar.');
      const summary = await this.calculateSummary(turno, manager);
      turno.estado = 'CERRADA';
      turno.fecha_cierre = new Date();
      turno.id_usuario_cierre = userId;
      turno.monto_esperado = summary.efectivo_esperado;
      turno.monto_contado = Number(dto.monto_contado);
      turno.diferencia = Number((dto.monto_contado - summary.efectivo_esperado).toFixed(2));
      turno.observacion_cierre = dto.observacion_cierre ?? '';
      return manager.save(TurnoCaja, turno);
    });
  }

  async getShiftSummary(shiftId?: number) {
    const turno = shiftId
      ? await this.turnoRepo.findOne({
          where: { id_turno_caja: shiftId },
          relations: ['usuario_apertura', 'usuario_cierre'],
        })
      : await this.getActiveShift();

    if (!turno) {
      return {
        activo: false,
        turno: null,
        resumen: null,
      };
    }

    const movimientos = await this.movimientoRepo.find({
      where: { id_turno_caja: turno.id_turno_caja },
      order: { fecha_movimiento: 'ASC' },
    });

    const financials = await this.calculateSummary(turno, this.turnoRepo.manager);

    return {
      activo: turno.estado === 'ABIERTA',
      turno,
      resumen: {
        ...financials,
        total_movimientos: movimientos.length,
      },
      movimientos,
    };
  }

  async findHistory() {
    return this.turnoRepo.find({ relations: ['usuario_apertura', 'usuario_cierre'], order: { fecha_apertura: 'DESC' }, take: 200 });
  }

  async findRecentSales(limit: number = 100) {
    const sales = await this.ventaRepo.find({
      relations: ['usuario', 'detalles', 'detalles.producto'],
      order: { fecha_venta: 'DESC' },
      take: Math.min(Math.max(limit, 1), 200),
    });
    return sales.map((sale) => ({
      ...sale,
      usuario: sale.usuario ? {
        id_usuario: sale.usuario.id_usuario,
        nombres: sale.usuario.nombres,
        apellidos: sale.usuario.apellidos,
        nombre_completo: `${sale.usuario.nombres} ${sale.usuario.apellidos}`.trim(),
        rol: sale.usuario.rol?.nombre || 'PERSONAL',
      } : null,
    }));
  }

  private async calculateSummary(turno: TurnoCaja, manager: EntityManager) {
    const sales = await manager.find(Venta, { where: { id_turno_caja: turno.id_turno_caja, estado_venta: 'REGISTRADA' } });
    const movements = await manager.find(MovimientoCaja, { where: { id_turno_caja: turno.id_turno_caja } });
    return calculateCashTotals(turno.monto_inicial, sales, movements);
  }
}
