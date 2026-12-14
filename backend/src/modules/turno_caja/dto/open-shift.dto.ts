import { IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class OpenShiftDto {
  @ApiProperty({ example: 100.0, description: 'Monto inicial en caja en Bs (cambio / sencillo)' })
  @IsNumber()
  @Min(0)
  monto_inicial: number;

  @ApiPropertyOptional({ example: 'Apertura de turno matutino', description: 'Observación de apertura' })
  @IsString()
  @IsOptional()
  observacion_apertura?: string;
}

export class CloseShiftDto {
  @ApiProperty({ example: 540.0, description: 'Monto de dinero físico contado en caja en Bs' })
  @IsNumber()
  @Min(0)
  monto_contado: number;

  @ApiPropertyOptional({ example: 'Cierre conforme sin faltantes', description: 'Observación de cierre' })
  @IsString()
  @IsOptional()
  observacion_cierre?: string;
}
