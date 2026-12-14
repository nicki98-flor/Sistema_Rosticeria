import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMovimientoInventarioDto {
  @ApiProperty({ example: 1, description: 'ID del producto' })
  @IsNumber()
  @IsNotEmpty()
  id_producto: number;

  @ApiProperty({
    example: 'AJUSTE_ENTRADA',
    description: 'Tipo de movimiento kardex',
    enum: [
      'ENTRADA_COMPRA',
      'SALIDA_VENTA',
      'AJUSTE_ENTRADA',
      'AJUSTE_SALIDA',
      'REVERSA_VENTA',
      'REVERSA_COMPRA',
    ],
  })
  @IsString()
  @IsIn([
    'ENTRADA_COMPRA',
    'SALIDA_VENTA',
    'AJUSTE_ENTRADA',
    'AJUSTE_SALIDA',
    'REVERSA_VENTA',
    'REVERSA_COMPRA',
  ])
  tipo_movimiento: string;

  @ApiProperty({ example: 10, description: 'Cantidad a mover' })
  @IsNumber()
  @IsPositive()
  cantidad: number;

  @ApiPropertyOptional({ example: 'kg' })
  @IsString()
  @IsOptional()
  @MaxLength(32)
  unidad_medida?: string;

  @ApiPropertyOptional({ example: 'Inventario físico semanal', description: 'Motivo o detalle' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  motivo?: string;

  @ApiPropertyOptional({ example: 1, description: 'ID de venta asociada (si aplica)' })
  @IsNumber()
  @IsOptional()
  id_venta?: number;

  @ApiPropertyOptional({ example: 1, description: 'ID de compra asociada (si aplica)' })
  @IsNumber()
  @IsOptional()
  id_compra?: number;
}
