import { Controller, Get, Post, Patch, Body, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ProveedorService } from './proveedor.service';
import { CreateProveedorDto, UpdateProveedorDto } from './dto/create-proveedor.dto';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Proveedores de Insumos')
@Controller('proveedores')
@Roles('ADMINISTRADOR')
export class ProveedorController {
  constructor(private readonly proveedorService: ProveedorService) {}

  @Get()
  @ApiOperation({ summary: 'Listar proveedores' })
  @ApiResponse({ status: 200, description: 'Listado de proveedores' })
  async findAll(@Query('activos') activos?: string) {
    const onlyActive = activos === 'true';
    return this.proveedorService.findAll(onlyActive);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un proveedor por ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.proveedorService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar un nuevo proveedor' })
  async create(@Body() dto: CreateProveedorDto) {
    return this.proveedorService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un proveedor' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProveedorDto) {
    return this.proveedorService.update(id, dto);
  }

  @Patch(':id/toggle')
  @ApiOperation({ summary: 'Activar o suspender un proveedor' })
  async toggle(@Param('id', ParseIntPipe) id: number) {
    return this.proveedorService.toggleStatus(id);
  }
}
