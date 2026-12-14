import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateSaleItemDto } from '../../detalle_venta/dto/create-sale-item.dto';

export class CreateSaleDto {
  @ApiProperty({
    example: 'EFECTIVO',
    description: 'Método de pago registrado para la venta',
    enum: ['EFECTIVO', 'QR'],
  })
  @IsString()
  @IsIn(['EFECTIVO', 'QR'], {
    message: 'Método de pago no válido',
  })
  metodo_pago: string;

  @ApiPropertyOptional({ example: 50.0, description: 'Monto en efectivo recibido del cliente para calcular cambio' })
  @IsNumber()
  @IsOptional()
  @Min(0)
  monto_recibido?: number;

  @ApiPropertyOptional({ example: 'Sin ensalada de remolacha, extra salsa golf' })
  @IsString()
  @IsOptional()
  observacion?: string;

  @ApiPropertyOptional({ example: 1, description: 'ID del turno de caja activo' })
  @IsNumber()
  @IsOptional()
  id_turno_caja?: number;

  @ApiProperty({ type: [CreateSaleItemDto], description: 'Listado de productos y cantidades' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSaleItemDto)
  items: CreateSaleItemDto[];
}
