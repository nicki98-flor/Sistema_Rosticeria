import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  IsIn,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductoDto {
  @ApiProperty({ example: 1, description: 'ID de la categoría a la que pertenece' })
  @IsNumber()
  @IsNotEmpty()
  id_categoria: number;

  @ApiProperty({ example: 'Pierna con arroz y papas', description: 'Nombre del producto o plato' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre: string;

  @ApiPropertyOptional({ example: 'Pierna broaster acompañada de arroz y papas fritas' })
  @IsString()
  @IsOptional()
  @MaxLength(250)
  descripcion?: string;

  @ApiProperty({ example: 17.0, description: 'Precio de venta al público en Bs' })
  @IsNumber()
  @Min(0)
  precio_venta: number;

  @ApiPropertyOptional({ example: 11.5, description: 'Costo estimado de insumos' })
  @IsNumber()
  @IsOptional()
  @Min(0)
  costo_referencia?: number;

  @ApiPropertyOptional({ example: 50, description: 'Stock inicial' })
  @IsNumber()
  @IsOptional()
  @Min(0)
  stock_actual?: number;

  @ApiPropertyOptional({ example: 10, description: 'Stock de alerta mínima' })
  @IsNumber()
  @IsOptional()
  @Min(0)
  stock_minimo?: number;

  @ApiPropertyOptional({ example: true, description: 'Indica si se descuenta stock en ventas' })
  @IsBoolean()
  @IsOptional()
  controla_stock?: boolean;

  @ApiPropertyOptional({ example: 'kg' })
  @IsString()
  @IsOptional()
  @MaxLength(32)
  unidad_medida?: string;

  @ApiPropertyOptional({ enum: ['PRODUCTO', 'INSUMO'] })
  @IsIn(['PRODUCTO', 'INSUMO'])
  @IsOptional()
  tipo_producto?: 'PRODUCTO' | 'INSUMO';

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  stock_configurado?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  activo?: boolean;
}

export class UpdateProductoDto {
  @ApiPropertyOptional({ example: 1 })
  @IsNumber()
  @IsOptional()
  id_categoria?: number;

  @ApiPropertyOptional({ example: 'Pierna con arroz y papas' })
  @IsString()
  @IsOptional()
  @MaxLength(120)
  nombre?: string;

  @ApiPropertyOptional({ example: 'Descripción' })
  @IsString()
  @IsOptional()
  @MaxLength(250)
  descripcion?: string;

  @ApiPropertyOptional({ example: 17.0 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  precio_venta?: number;

  @ApiPropertyOptional({ example: 11.5 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  costo_referencia?: number;

  @ApiPropertyOptional({ example: 50 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  stock_actual?: number;

  @ApiPropertyOptional({ example: 10 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  stock_minimo?: number;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  controla_stock?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  activo?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  stock_configurado?: boolean;

  @ApiPropertyOptional({ example: 'kg' })
  @IsString()
  @IsOptional()
  @MaxLength(32)
  unidad_medida?: string;

  @ApiPropertyOptional({ enum: ['PRODUCTO', 'INSUMO'] })
  @IsIn(['PRODUCTO', 'INSUMO'])
  @IsOptional()
  tipo_producto?: 'PRODUCTO' | 'INSUMO';
}
