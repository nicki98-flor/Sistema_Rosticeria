import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  Query,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { CompraService } from './compra.service';
import { CreateCompraDto } from './dto/create-compra.dto';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Compras y Abastecimiento de Insumos')
@Controller('compras')
@Roles('ADMINISTRADOR')
export class CompraController {
  constructor(private readonly compraService: CompraService) {}

  @Get()
  @ApiOperation({ summary: 'Listar compras registradas' })
  @ApiResponse({ status: 200, description: 'Listado de compras con proveedor y detalle' })
  async findAll(@Query('limit') limit?: string) {
    const take = limit ? parseInt(limit, 10) : 30;
    return this.compraService.findAll(take);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener información de una compra por ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.compraService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar una nueva compra e ingresar stock' })
  @ApiResponse({ status: 201, description: 'Compra registrada con kardex actualizado' })
  @ApiHeader({ name: 'x-user-id', required: false, description: 'ID del usuario operador' })
  async create(
    @Body() dto: CreateCompraDto,
    @Req() req: { user?: { sub?: number } },
  ) {
    if (!req.user?.sub) throw new Error('Usuario autenticado no disponible.');
    return this.compraService.create(dto, Number(req.user.sub));
  }

  @Patch(':id/cancelar')
  @ApiOperation({ summary: 'Anular una compra registrada' })
  async cancel(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: { user?: { sub?: number } },
    @Body('motivo') motivo?: string,
  ) {
    if (!req.user?.sub) throw new Error('Usuario autenticado no disponible.');
    return this.compraService.cancel(id, Number(req.user.sub), motivo);
  }
}
