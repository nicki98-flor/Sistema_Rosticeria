import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TurnoCaja } from './turno_caja.entity';
import { TurnoCajaService } from './turno_caja.service';
import { TurnoCajaController } from './turno_caja.controller';
import { MovimientoCaja } from '../movimiento_caja/movimiento_caja.entity';
import { Venta } from '../venta/venta.entity';

@Module({
  imports: [TypeOrmModule.forFeature([TurnoCaja, MovimientoCaja, Venta])],
  controllers: [TurnoCajaController],
  providers: [TurnoCajaService],
  exports: [TurnoCajaService, TypeOrmModule],
})
export class TurnoCajaModule {}
