import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MovimientoCaja } from './movimiento_caja.entity';
import { MovimientoCajaService } from './movimiento_caja.service';
import { MovimientoCajaController } from './movimiento_caja.controller';
import { TurnoCaja } from '../turno_caja/turno_caja.entity';

@Module({
  imports: [TypeOrmModule.forFeature([MovimientoCaja, TurnoCaja])],
  controllers: [MovimientoCajaController],
  providers: [MovimientoCajaService],
  exports: [MovimientoCajaService, TypeOrmModule],
})
export class MovimientoCajaModule {}
