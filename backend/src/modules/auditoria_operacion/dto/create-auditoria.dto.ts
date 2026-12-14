import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class RecordAuditoriaDto {
  @IsNumber()
  @IsNotEmpty()
  id_usuario: number;

  @IsString()
  @IsNotEmpty()
  entidad: string;

  @IsString()
  @IsOptional()
  id_registro?: string;

  @IsString()
  @IsNotEmpty()
  operacion: string;

  @IsOptional()
  datos_anteriores?: Record<string, any>;

  @IsOptional()
  datos_nuevos?: Record<string, any>;

  @IsString()
  @IsOptional()
  descripcion?: string;

  @IsString()
  @IsOptional()
  direccion_ip?: string;
}
