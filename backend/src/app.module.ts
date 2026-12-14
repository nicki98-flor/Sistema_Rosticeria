import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as path from 'path';

import { dataSourceOptions } from './database/data-source';
import { HealthModule } from './modules/health/health.module';
import { AuthModule } from './modules/auth/auth.module';
import { RolModule } from './modules/rol/rol.module';
import { UsuarioModule } from './modules/usuario/usuario.module';
import { LogAccesoModule } from './modules/log_acceso/log_acceso.module';
import { RecuperacionPasswordModule } from './modules/recuperacion_password/recuperacion_password.module';
import { CategoriaModule } from './modules/categoria/categoria.module';
import { ProductoModule } from './modules/producto/producto.module';
import { MovimientoInventarioModule } from './modules/movimiento_inventario/movimiento_inventario.module';
import { TurnoCajaModule } from './modules/turno_caja/turno_caja.module';
import { MovimientoCajaModule } from './modules/movimiento_caja/movimiento_caja.module';
import { VentaModule } from './modules/venta/venta.module';
import { DetalleVentaModule } from './modules/detalle_venta/detalle_venta.module';
import { AuditoriaOperacionModule } from './modules/auditoria_operacion/auditoria_operacion.module';
import { InventarioModule } from './modules/inventario/inventario.module';
import { AppController } from './app.controller';
import { JwtAccessGuard } from './common/guards/jwt-access.guard';
import { Usuario } from './modules/usuario/usuario.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        '/etc/secrets/.env',
        path.resolve(process.cwd(), '../.env'),
        path.resolve(process.cwd(), '.env'),
      ],
    }),
    TypeOrmModule.forRoot({
      ...dataSourceOptions,
      retryAttempts: 2,
      retryDelay: 1000,
    }),
    TypeOrmModule.forFeature([Usuario]),
    // Módulos por entidad y servicios del sistema
    HealthModule,
    AuthModule,
    RolModule,
    UsuarioModule,
    LogAccesoModule,
    RecuperacionPasswordModule,
    CategoriaModule,
    ProductoModule,
    MovimientoInventarioModule,
    TurnoCajaModule,
    MovimientoCajaModule,
    VentaModule,
    DetalleVentaModule,
    AuditoriaOperacionModule,
    InventarioModule,
  ],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: JwtAccessGuard }],
})
export class AppModule {}
