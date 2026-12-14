import { IsNotEmpty, IsOptional, IsString, MaxLength, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCategoriaDto {
  @ApiProperty({ example: 'Porción Simple', description: 'Nombre de la categoría' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  nombre: string;

  @ApiPropertyOptional({ example: 'Porciones individuales de pollo broaster con guarnición' })
  @IsString()
  @IsOptional()
  @MaxLength(250)
  descripcion?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  activo?: boolean;
}

export class UpdateCategoriaDto {
  @ApiPropertyOptional({ example: 'Porción Simple' })
  @IsString()
  @IsOptional()
  @MaxLength(60)
  nombre?: string;

  @ApiPropertyOptional({ example: 'Descripción actualizada' })
  @IsString()
  @IsOptional()
  @MaxLength(250)
  descripcion?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  activo?: boolean;
}
