import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Producto } from '../producto/producto.entity';
import { Usuario } from '../usuario/usuario.entity';
import { MovimientoInventario } from '../movimiento_inventario/movimiento_inventario.entity';
import { RecetaProducto } from './receta_producto.entity';
import { DetalleReceta } from './detalle_receta.entity';
import { InventarioService } from './inventario.service';
import { InventarioController } from './inventario.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Producto,
      Usuario,
      MovimientoInventario,
      RecetaProducto,
      DetalleReceta,
    ]),
  ],
  controllers: [InventarioController],
  providers: [InventarioService],
  exports: [InventarioService],
})
export class InventarioModule {}
