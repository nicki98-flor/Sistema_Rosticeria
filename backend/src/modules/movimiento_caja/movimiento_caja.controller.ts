import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { MovimientoCajaService } from './movimiento_caja.service';
import { CreateMovimientoCajaDto } from './dto/create-movimiento_caja.dto';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Movimientos de Caja')
@Controller('movimientos-caja')
@Roles('ADMINISTRADOR')
export class MovimientoCajaController {
  constructor(private readonly movimientoService: MovimientoCajaService) {}

  @Get()
  @ApiOperation({ summary: 'Listar movimientos de caja recientes' })
  @ApiResponse({ status: 200, description: 'Listado de ingresos y egresos de caja' })
  async findAll(@Query('limit') limit?: string) {
    const take = limit ? parseInt(limit, 10) : 50;
    return this.movimientoService.findAll(take);
  }

  @Get('turno/:idTurno')
  @ApiOperation({ summary: 'Listar movimientos de un turno específico' })
  async findByShift(@Param('idTurno', ParseIntPipe) idTurno: number) {
    return this.movimientoService.findByShift(idTurno);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar un movimiento manual de caja (ingreso/egreso)' })
  @ApiHeader({ name: 'x-user-id', required: false, description: 'ID del usuario operador' })
  async create(
    @Body() dto: CreateMovimientoCajaDto,
    @Req() request: Request & { user: { sub: number } },
  ) {
    return this.movimientoService.create(dto, request.user.sub);
  }
}
