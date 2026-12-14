import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDetalleCompraItemDto {
  @ApiProperty({ example: 1, description: 'ID del producto a comprar' })
  @IsNumber()
  @IsNotEmpty()
  id_producto: number;

  @ApiProperty({ example: 20, description: 'Cantidad comprada' })
  @IsNumber()
  @Min(0.01)
  cantidad: number;

  @ApiProperty({ example: 11.5, description: 'Costo unitario en Bs' })
  @IsNumber()
  @Min(0)
  costo_unitario: number;

  @ApiPropertyOptional({ example: 'kg' })
  @IsString()
  @IsOptional()
  unidad_medida?: string;
}
