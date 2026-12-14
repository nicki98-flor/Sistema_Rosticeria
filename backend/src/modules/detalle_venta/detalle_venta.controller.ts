import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { DetalleVentaService } from './detalle_venta.service';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Detalle de Ventas')
@Controller('detalle-ventas')
@Roles('ADMINISTRADOR')
export class DetalleVentaController {
  constructor(private readonly detalleService: DetalleVentaService) {}

  @Get('venta/:idVenta')
  @ApiOperation({ summary: 'Listar detalles de una venta por ID de venta' })
  async findByVenta(@Param('idVenta', ParseIntPipe) idVenta: number) {
    return this.detalleService.findByVenta(idVenta);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un detalle de venta por ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.detalleService.findOne(id);
  }
}
