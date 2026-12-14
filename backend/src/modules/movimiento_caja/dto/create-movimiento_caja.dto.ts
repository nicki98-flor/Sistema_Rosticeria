import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMovimientoCajaDto {
  @ApiProperty({ example: 1, description: 'ID del turno de caja' })
  @IsNumber()
  @IsNotEmpty()
  id_turno_caja: number;

  @ApiProperty({ example: 'INGRESO', description: 'Tipo de movimiento', enum: ['INGRESO', 'EGRESO'] })
  @IsString()
  @IsIn(['INGRESO', 'EGRESO'])
  tipo_movimiento: string;

  @ApiProperty({ example: 'EFECTIVO', enum: ['EFECTIVO', 'QR'], description: 'Método usado para el ingreso o pago' })
  @IsString()
  @IsIn(['EFECTIVO', 'QR'])
  metodo_pago: 'EFECTIVO' | 'QR';

  @ApiProperty({ example: 'Pago a proveedor de pan', description: 'Concepto del movimiento' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  concepto: string;

  @ApiProperty({ example: 50.0, description: 'Monto en Bs' })
  @IsNumber()
  @IsPositive()
  monto: number;

  @ApiPropertyOptional({ example: 'Recibo #102' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  observacion?: string;
}
