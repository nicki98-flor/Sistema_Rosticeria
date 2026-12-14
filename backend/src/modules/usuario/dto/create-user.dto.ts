import {
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
  STRONG_PASSWORD_MESSAGE,
  STRONG_PASSWORD_REGEX,
} from '../../../common/utils/password-strength.util';

export class CreateUserDto {
  @ApiProperty({ example: 'Carlos', description: 'Nombres del colaborador' })
  @IsString()
  @IsNotEmpty()
  nombres: string;

  @ApiProperty({ example: 'Mamani Flores', description: 'Apellidos del colaborador' })
  @IsString()
  @IsNotEmpty()
  apellidos: string;

  @ApiProperty({ example: 'carlos@broasterexpress.com', description: 'Correo electrónico corporativo único' })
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

  @ApiProperty({ example: 2, description: 'ID del rol asignado (1: ADMINISTRADOR, 2: CAJERO)' })
  @IsNumber()
  id_rol: number;
}
