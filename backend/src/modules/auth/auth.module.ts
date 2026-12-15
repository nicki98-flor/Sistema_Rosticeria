import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Usuario } from '../usuario/usuario.entity';
import { Rol } from '../rol/rol.entity';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { CaptchaService } from './captcha.service';
import { LogAccesoModule } from '../log_acceso/log_acceso.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Usuario, Rol]),
    LogAccesoModule,
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const rawSecret = configService.get<string>('JWT_SECRET') ?? process.env.JWT_SECRET;
        const secret = rawSecret?.trim();
        if (!secret || secret.length < 32) {
          throw new Error(
            `JWT_SECRET debe configurarse con al menos 32 caracteres (presente=${Boolean(secret)}, longitud=${secret?.length ?? 0}).`,
          );
        }
        return { secret, signOptions: { expiresIn: '8h' } };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, CaptchaService],
  exports: [AuthService],
})
export class AuthModule {}
