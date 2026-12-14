import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditoriaOperacion } from './auditoria_operacion.entity';
import { AuditoriaOperacionService } from './auditoria_operacion.service';
import { AuditoriaOperacionController } from './auditoria_operacion.controller';

@Module({
  imports: [TypeOrmModule.forFeature([AuditoriaOperacion])],
  controllers: [AuditoriaOperacionController],
  providers: [AuditoriaOperacionService],
  exports: [AuditoriaOperacionService, TypeOrmModule],
})
export class AuditoriaOperacionModule {}
