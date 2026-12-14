import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthService } from './health.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Salud del Sistema')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Verificar estado del servidor y conexión con PostgreSQL' })
  @ApiResponse({
    status: 200,
    description: 'Estado operativo del backend y de la base de datos',
  })
  async check() {
    return this.healthService.check();
  }
}
