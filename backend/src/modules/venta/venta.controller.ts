import { Controller, Get, Post, Body, Param, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { VentaService } from './venta.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Punto de Venta (POS) y Ventas')
@Controller('ventas')
export class VentaController {
  constructor(private readonly ventaService: VentaService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar una nueva venta en Punto de Venta (POS)' })
  @ApiResponse({ status: 201, description: 'Venta registrada con comprobante y asiente en caja' })
  @ApiHeader({ name: 'x-user-id', required: false, description: 'ID del cajero o usuario autenticado' })
  async createSale(@Body() dto: CreateSaleDto, @Req() request: Request & { user: { sub: number } }) {
    return this.ventaService.createSale(dto, request.user.sub);
  }

  @Get()
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Listar las ventas más recientes' })
  @ApiResponse({ status: 200, description: 'Listado de ventas con detalles' })
  async findAllSales(@Query('limit') limit?: string) {
    const take = limit ? parseInt(limit, 10) : 20;
    return this.ventaService.findAllSales(take);
  }

  @Get('reporte')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Reporte real de ventas y productos por rango de fecha' })
  async getReport(@Query('desde') desde?: string, @Query('hasta') hasta?: string) {
    return this.ventaService.getSalesReport(desde, hasta);
  }

  @Get(':id')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Obtener detalle de una venta por ID' })
  @ApiResponse({ status: 200, description: 'Información completa del comprobante' })
  async findOneSale(@Param('id') id: string) {
    return this.ventaService.findOneSale(parseInt(id, 10));
  }
}
