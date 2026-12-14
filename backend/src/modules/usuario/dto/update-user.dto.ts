import {
  IsEmail,
  IsOptional,
  IsString,
  IsNumber,
  MinLength,
  IsBoolean,
  Matches,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  STRONG_PASSWORD_MESSAGE,
  STRONG_PASSWORD_REGEX,
} from '../../../common/utils/password-strength.util';

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Carlos' })
  @IsString()
  @IsOptional()
  nombres?: string;

  @ApiPropertyOptional({ example: 'Mamani Flores' })
  @IsString()
  @IsOptional()
  apellidos?: string;

  @ApiPropertyOptional({ example: 'carlos@broasterexpress.com' })
  @IsEmail({}, { message: 'El formato del correo electrónico no es válido' })
  @IsOptional()
  correo?: string;

  @ApiPropertyOptional({ example: 'NuevaClave123*' })
  @IsString()
  @IsOptional()
  @MinLength(8, { message: 'La contraseña debe tener como mínimo 8 caracteres' })
  @Matches(STRONG_PASSWORD_REGEX, {
    message: STRONG_PASSWORD_MESSAGE,
  })
  password?: string;

  @ApiPropertyOptional({ example: 2 })
  @IsNumber()
  @IsOptional()
  id_rol?: number;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  activo?: boolean;
}
