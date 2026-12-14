import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Venta } from './venta.entity';
import { VentaService } from './venta.service';
import { VentaController } from './venta.controller';
import { DetalleVenta } from '../detalle_venta/detalle_venta.entity';
import { Producto } from '../producto/producto.entity';
import { MovimientoCaja } from '../movimiento_caja/movimiento_caja.entity';
import { MovimientoInventario } from '../movimiento_inventario/movimiento_inventario.entity';
import { TurnoCajaModule } from '../turno_caja/turno_caja.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Venta,
      DetalleVenta,
      Producto,
      MovimientoCaja,
      MovimientoInventario,
    ]),
    TurnoCajaModule,
  ],
  controllers: [VentaController],
  providers: [VentaService],
  exports: [VentaService, TypeOrmModule],
})
export class VentaModule {}
