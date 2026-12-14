import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Usuario } from '../usuario/usuario.entity';
import { Rol } from '../rol/rol.entity';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { LogAccesoModule } from '../log_acceso/log_acceso.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Usuario, Rol]),
    LogAccesoModule,
    JwtModule.registerAsync({
      global: true,
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (!secret || secret.length < 32) {
          throw new Error('JWT_SECRET debe configurarse con al menos 32 caracteres.');
        }
        return { secret, signOptions: { expiresIn: '8h' } };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
