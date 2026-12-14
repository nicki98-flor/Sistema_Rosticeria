import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
  STRONG_PASSWORD_MESSAGE,
  STRONG_PASSWORD_REGEX,
} from '../../../common/utils/password-strength.util';

export class RegisterUserDto {
  @ApiProperty({ example: 'Carlos', description: 'Nombres del nuevo usuario' })
  @IsString({ message: 'Los nombres deben ser texto' })
  @IsNotEmpty({ message: 'Los nombres son obligatorios' })
  nombres: string;

  @ApiProperty({ example: 'Mamani Flores', description: 'Apellidos del nuevo usuario' })
  @IsString({ message: 'Los apellidos deben ser texto' })
  @IsNotEmpty({ message: 'Los apellidos son obligatorios' })
  apellidos: string;

  @ApiProperty({ example: 'carlos@broasterexpress.com', description: 'Correo electrónico único' })
  @IsEmail({}, { message: 'El formato del correo electrónico no es válido' })
  correo: string;

  @ApiProperty({
    example: 'Cajero123*Seguro',
    description: 'Contraseña nivel Fuerte (mínimo 8 caracteres, mayúscula, minúscula, número y símbolo especial)',
  })
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener como mínimo 8 caracteres' })
  @Matches(STRONG_PASSWORD_REGEX, {
    message: STRONG_PASSWORD_MESSAGE,
  })
  password: string;
}
