import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { DetalleCompraService } from './detalle_compra.service';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Detalle de Compras')
@Controller('detalle-compras')
@Roles('ADMINISTRADOR')
export class DetalleCompraController {
  constructor(private readonly detalleService: DetalleCompraService) {}

  @Get('compra/:idCompra')
  @ApiOperation({ summary: 'Listar detalles de una compra por ID de compra' })
  async findByCompra(@Param('idCompra', ParseIntPipe) idCompra: number) {
    return this.detalleService.findByCompra(idCompra);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un detalle de compra por ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.detalleService.findOne(id);
  }
}
