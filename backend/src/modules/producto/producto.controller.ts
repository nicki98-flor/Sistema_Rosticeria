import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ProductoService } from './producto.service';
import { CreateProductoDto, UpdateProductoDto } from './dto/create-producto.dto';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Catálogo de Productos')
@Controller('productos')
export class ProductoController {
  constructor(private readonly productoService: ProductoService) {}

  @Get()
  @ApiOperation({ summary: 'Listar todos los productos del catálogo' })
  @ApiResponse({ status: 200, description: 'Listado completo de productos' })
  async findAll(@Query('activos') activos?: string) {
    const onlyActive = activos === 'true';
    return this.productoService.findAll(onlyActive);
  }

  @Get('categorias')
  @ApiOperation({ summary: 'Listar categorías activas con sus productos' })
  @ApiResponse({ status: 200, description: 'Categorías y menú clasificado' })
  async getCategories() {
    return this.productoService.findAllCategoriesWithProducts();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un producto por su ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productoService.findOne(id);
  }

  @Post()
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Crear un nuevo producto' })
  @ApiResponse({ status: 201, description: 'Producto creado' })
  async create(@Body() dto: CreateProductoDto) {
    return this.productoService.create(dto);
  }

  @Patch(':id')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Actualizar producto' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductoDto,
  ) {
    return this.productoService.update(id, dto);
  }

  @Patch(':id/toggle')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Activar o suspender producto' })
  async toggle(@Param('id', ParseIntPipe) id: number) {
    return this.productoService.toggleStatus(id);
  }
}
