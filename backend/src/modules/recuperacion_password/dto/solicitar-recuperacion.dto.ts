import { IsNotEmpty, IsString, MinLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SolicitarRecuperacionDto {
  @ApiProperty({
    example: 'usuario@broasterexpress.com',
    description: 'Correo electrónico registrado del usuario que solicita recuperación',
  })
  @IsString({ message: 'El identificador debe ser texto' })
  @IsNotEmpty({ message: 'Debe ingresar su correo electrónico registrado' })
  correo: string;
}

export class AutorizarRecuperacionDto {
  @ApiProperty({
    example: 'adm_tok_a1b2c3d4e5...',
    description: 'Token único de autorización recibido por el administrador',
  })
  @IsString()
  @IsNotEmpty({ message: 'El token de autorización del administrador es obligatorio' })
  token_admin: string;
}

export class RestablecerPasswordDto {
  @ApiProperty({
    example: 'usr_tok_f6g7h8i9j0...',
    description: 'Token seguro de restablecimiento otorgado al usuario tras autorización',
  })
  @IsString()
  @IsNotEmpty({ message: 'El token de restablecimiento es obligatorio' })
  token: string;

  @ApiProperty({
    example: 'ClaveSegura2026*',
    description: 'Nueva contraseña segura (mínimo 8 caracteres, mayúscula, minúscula, número y símbolo)',
  })
  @IsString()
  @MinLength(8, { message: 'La nueva contraseña debe tener como mínimo 8 caracteres' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/, {
    message:
      'La nueva contraseña debe contener al menos una mayúscula, una minúscula, un número y un carácter especial (@$!%*?&#._-)',
  })
  nueva_password: string;
}
