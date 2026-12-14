import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRolDto {
  @ApiProperty({ example: 'CAJERO', description: 'Nombre único del rol' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  nombre: string;

  @ApiPropertyOptional({ example: 'Atención de ventas y caja', description: 'Descripción de permisos' })
  @IsString()
  @IsOptional()
  @MaxLength(150)
  descripcion?: string;
}
