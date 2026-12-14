import { Controller, Get, Post, Patch, Body, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CategoriaService } from './categoria.service';
import { CreateCategoriaDto, UpdateCategoriaDto } from './dto/create-categoria.dto';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Categorías del Menú')
@Controller('categorias')
export class CategoriaController {
  constructor(private readonly categoriaService: CategoriaService) {}

  @Get()
  @ApiOperation({ summary: 'Listar todas las categorías' })
  @ApiResponse({ status: 200, description: 'Listado de categorías' })
  async findAll(@Query('activas') activas?: string) {
    const onlyActive = activas === 'true';
    return this.categoriaService.findAll(onlyActive);
  }

  @Get('con-productos')
  @ApiOperation({ summary: 'Listar categorías activas con sus productos incluidos' })
  async findWithProducts() {
    return this.categoriaService.findAllWithProducts();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener categoría por ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.categoriaService.findOne(id);
  }

  @Post()
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Crear una nueva categoría' })
  async create(@Body() dto: CreateCategoriaDto) {
    return this.categoriaService.create(dto);
  }

  @Patch(':id')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Actualizar una categoría' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCategoriaDto) {
    return this.categoriaService.update(id, dto);
  }

  @Patch(':id/toggle')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Activar o desactivar una categoría' })
  async toggle(@Param('id', ParseIntPipe) id: number) {
    return this.categoriaService.toggleStatus(id);
  }
}
