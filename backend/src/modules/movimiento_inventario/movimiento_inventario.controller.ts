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
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { MovimientoInventarioService } from './movimiento_inventario.service';
import { CreateMovimientoInventarioDto } from './dto/create-movimiento_inventario.dto';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Inventario y Kardex (Movimientos)')
@Controller('movimiento-inventario')
@Roles('ADMINISTRADOR')
export class MovimientoInventarioController {
  constructor(
    private readonly movimientoService: MovimientoInventarioService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Consultar el historial de movimientos de inventario' })
  @ApiResponse({ status: 200, description: 'Listado de movimientos kardex' })
  async findAll(@Query('limit') limit?: string) {
    const take = limit ? parseInt(limit, 10) : 50;
    return this.movimientoService.findAll(take);
  }

  @Get('producto/:idProducto')
  @ApiOperation({ summary: 'Consultar el kardex específico de un producto' })
  async findByProducto(@Param('idProducto', ParseIntPipe) idProducto: number) {
    return this.movimientoService.findByProducto(idProducto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un movimiento de inventario por su ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.movimientoService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar un ajuste manual o movimiento de inventario' })
  @ApiResponse({ status: 201, description: 'Movimiento registrado y stock actualizado' })
  @ApiHeader({ name: 'x-user-id', required: false, description: 'ID del usuario operador' })
  async create(
    @Body() dto: CreateMovimientoInventarioDto,
    @Req() req: { user?: { sub?: number } },
  ) {
    if (!req.user?.sub) throw new Error('Usuario autenticado no disponible.');
    return this.movimientoService.create(dto, Number(req.user.sub));
  }
}
