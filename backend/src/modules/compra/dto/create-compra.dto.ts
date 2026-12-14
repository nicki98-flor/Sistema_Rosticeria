import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateDetalleCompraItemDto } from '../../detalle_compra/dto/create-detalle_compra.dto';

export class CreateCompraDto {
  @ApiProperty({ example: 1, description: 'ID del proveedor' })
  @IsNumber()
  @IsNotEmpty()
  id_proveedor: number;

  @ApiPropertyOptional({ example: 'Abastecimiento de pollo y verduras fin de semana' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  observacion?: string;

  @ApiPropertyOptional({ example: 'FAC-001' })
  @IsString()
  @IsOptional()
  @MaxLength(60)
  numero_documento?: string;

  @ApiProperty({ type: [CreateDetalleCompraItemDto], description: 'Líneas de detalle de la compra' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDetalleCompraItemDto)
  items: CreateDetalleCompraItemDto[];
}
