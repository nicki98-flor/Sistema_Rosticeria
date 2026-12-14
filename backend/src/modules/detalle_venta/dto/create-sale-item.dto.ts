import { IsNotEmpty, IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateSaleItemDto {
  @ApiProperty({ example: 1, description: 'ID del producto a vender' })
  @IsNumber()
  @IsNotEmpty()
  id_producto: number;

  @ApiProperty({ example: 2, description: 'Cantidad solicitada' })
  @IsNumber()
  @Min(1)
  cantidad: number;
}
