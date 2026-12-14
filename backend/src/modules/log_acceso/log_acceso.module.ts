import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogAcceso } from './log_acceso.entity';
import { LogAccesoService } from './log_acceso.service';
import { LogAccesoController } from './log_acceso.controller';
import { Usuario } from '../usuario/usuario.entity';

@Module({
  imports: [TypeOrmModule.forFeature([LogAcceso, Usuario])],
  controllers: [LogAccesoController],
  providers: [LogAccesoService],
  exports: [LogAccesoService, TypeOrmModule],
})
export class LogAccesoModule {}
