import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from './common/decorators/public.decorator';

@ApiTags('Información')
@Controller()
export class AppController {
  @Get()
  @Public()
  @ApiOperation({ summary: 'Ruta principal con información de la API' })
  getRoot() {
    return {
      system: 'Broaster Express - API REST',
      version: '1.0.0',
      description: 'Sistema Web de Gestión Comercial, POS e Inventario',
      endpoints: {
        health: '/api/v1/health',
        docs: '/api/docs',
      },
    };
  }
}
