import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Compra } from './compra.entity';
import { CompraService } from './compra.service';
import { CompraController } from './compra.controller';
import { ProveedorModule } from '../proveedor/proveedor.module';
import { DetalleCompraModule } from '../detalle_compra/detalle_compra.module';
import { ProductoModule } from '../producto/producto.module';
import { UsuarioModule } from '../usuario/usuario.module';
import { MovimientoInventarioModule } from '../movimiento_inventario/movimiento_inventario.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Compra]),
    ProveedorModule,
    DetalleCompraModule,
    ProductoModule,
    UsuarioModule,
    MovimientoInventarioModule,
  ],
  controllers: [CompraController],
  providers: [CompraService],
  exports: [CompraService, TypeOrmModule],
})
export class CompraModule {}
