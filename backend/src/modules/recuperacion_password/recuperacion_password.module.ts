import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RecuperacionPassword } from './recuperacion_password.entity';
import { Usuario } from '../usuario/usuario.entity';
import { RecuperacionPasswordService } from './recuperacion_password.service';
import { RecuperacionPasswordController } from './recuperacion_password.controller';
import { MailerService } from './mailer.service';
import { UsuarioModule } from '../usuario/usuario.module';

@Module({
  imports: [TypeOrmModule.forFeature([RecuperacionPassword, Usuario]), UsuarioModule],
  controllers: [RecuperacionPasswordController],
  providers: [RecuperacionPasswordService, MailerService],
  exports: [RecuperacionPasswordService, MailerService, TypeOrmModule],
})
export class RecuperacionPasswordModule {}
