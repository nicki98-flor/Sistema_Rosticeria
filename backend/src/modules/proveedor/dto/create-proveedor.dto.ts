import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProveedorDto {
  @ApiProperty({ example: 'Avícola Sofía S.A.', description: 'Nombre o razón social' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nombre: string;

  @ApiPropertyOptional({ example: '+591 71234567' })
  @IsString()
  @IsOptional()
  @MaxLength(30)
  telefono?: string;

  @ApiPropertyOptional({ example: 'ventas@sofia.bo' })
  @IsEmail()
  @IsOptional()
  @MaxLength(150)
  correo?: string;

  @ApiPropertyOptional({ example: 'Av. Blanco Galindo Km 5' })
  @IsString()
  @IsOptional()
  @MaxLength(250)
  direccion?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  activo?: boolean;

  @ApiPropertyOptional({ example: '123456789' })
  @IsString()
  @IsOptional()
  @MaxLength(30)
  nit?: string;

  @ApiPropertyOptional({ example: 'María' })
  @IsString()
  @IsOptional()
  @MaxLength(150)
  contacto?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(255)
  observacion?: string;
}

export class UpdateProveedorDto {
  @ApiPropertyOptional({ example: 'Avícola Sofía S.A.' })
  @IsString()
  @IsOptional()
  @MaxLength(150)
  nombre?: string;

  @ApiPropertyOptional({ example: '+591 71234567' })
  @IsString()
  @IsOptional()
  @MaxLength(30)
  telefono?: string;

  @ApiPropertyOptional({ example: 'ventas@sofia.bo' })
  @IsEmail()
  @IsOptional()
  @MaxLength(150)
  correo?: string;

  @ApiPropertyOptional({ example: 'Av. Blanco Galindo Km 5' })
  @IsString()
  @IsOptional()
  @MaxLength(250)
  direccion?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  activo?: boolean;

  @ApiPropertyOptional({ example: '123456789' })
  @IsString()
  @IsOptional()
  @MaxLength(30)
  nit?: string;

  @ApiPropertyOptional({ example: 'María' })
  @IsString()
  @IsOptional()
  @MaxLength(150)
  contacto?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(255)
  observacion?: string;
}
