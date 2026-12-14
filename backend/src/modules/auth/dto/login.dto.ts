import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ description: 'Correo electrónico corporativo', example: 'admin@broasterexpress.com' })
  @IsEmail({}, { message: 'El formato de correo electrónico no es válido' })
  correo: string;

  @ApiProperty({ description: 'Contraseña de acceso', example: 'Admin123*Seguro' })
  @IsString()
  @IsNotEmpty({ message: 'La contraseña es obligatoria' })
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password: string;

  @ApiProperty({ description: 'Token devuelto por el widget Cloudflare Turnstile' })
  @IsString()
  @IsNotEmpty({ message: 'Completa la verificación de seguridad.' })
  @MaxLength(2048)
  turnstile_token: string;
}
