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

  @ApiProperty({ description: 'Identificador del reto CAPTCHA generado por el backend local' })
  @IsString()
  @IsNotEmpty({ message: 'Completa la verificación de seguridad.' })
  @MaxLength(64)
  captcha_id: string;

  @ApiProperty({ description: 'Texto que el usuario lee en la imagen CAPTCHA local' })
  @IsString()
  @IsNotEmpty({ message: 'Escribe el código de verificación de seguridad.' })
  @MaxLength(16)
  captcha_respuesta: string;
}
