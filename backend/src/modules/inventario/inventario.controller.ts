import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { InventarioService } from './inventario.service';

@ApiTags('Inventario y recetas')
@Controller('inventario')
export class InventarioController {
  constructor(private readonly inventory: InventarioService) {}

  @Get('disponibilidad')
  availability(@Query('producto') id?: string) {
    return this.inventory.availability(id ? Number(id) : undefined);
  }

  @Get('resumen')
  @Roles('ADMINISTRADOR', 'ENCARGADO_INVENTARIO')
  summary() {
    return this.inventory.summary();
  }

  @Get('recetas')
  @Roles('ADMINISTRADOR', 'ENCARGADO_INVENTARIO')
  recipes() {
    return this.inventory.listRecipes();
  }

  @Post('productos/:id/receta')
  @Roles('ADMINISTRADOR', 'ENCARGADO_INVENTARIO')
  saveRecipe(
    @Param('id', ParseIntPipe) id: number,
    @Body('items') items: Array<{ id_insumo: number; cantidad: number; unidad_medida: string }>,
    @Req() req: { user?: { sub?: number } },
  ) {
    if (!req.user?.sub) throw new Error('Usuario autenticado no disponible.');
    return this.inventory.saveRecipe(id, items, Number(req.user.sub));
  }
}
