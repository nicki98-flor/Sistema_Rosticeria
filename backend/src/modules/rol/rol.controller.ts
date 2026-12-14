import { Controller, Get, Post, Body, Param, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { RolService } from './rol.service';
import { CreateRolDto } from './dto/create-rol.dto';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Roles del Sistema')
@Controller('roles')
@Roles('ADMINISTRADOR')
export class RolController {
  constructor(private readonly rolService: RolService) {}

  @Get()
  @ApiOperation({ summary: 'Listar todos los roles del sistema' })
  @ApiResponse({ status: 200, description: 'Listado de roles' })
  async findAll() {
    return this.rolService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un rol por su ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.rolService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo rol' })
  async create(@Body() dto: CreateRolDto) {
    return this.rolService.create(dto);
  }
}
