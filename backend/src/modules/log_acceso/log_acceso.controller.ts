import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { LogAccesoService } from './log_acceso.service';
import { LogAcceso } from './log_acceso.entity';
import { Roles } from '../../common/decorators/roles.decorator';

const ALLOWED_EVENTS: ReadonlyArray<LogAcceso['evento']> = [
  'LOGIN',
  'LOGOUT',
  'LOGIN_FALLIDO',
  'CUENTA_BLOQUEADA',
];

@ApiTags('Auditoría - Logs de Acceso')
@Controller('logs-acceso')
@Roles('ADMINISTRADOR')
export class LogAccesoController {
  constructor(private readonly logAccesoService: LogAccesoService) {}

  @Get()
  @ApiOperation({
    summary: 'Consultar los registros de acceso (usuario, IP, evento, navegador, fecha y hora)',
  })
  @ApiQuery({ name: 'limit', required: false, example: 100 })
  @ApiQuery({
    name: 'evento',
    required: false,
    enum: ['LOGIN', 'LOGOUT', 'LOGIN_FALLIDO', 'CUENTA_BLOQUEADA'],
  })
  @ApiResponse({ status: 200, description: 'Historial ordenado del más reciente al más antiguo' })
  async findAll(@Query('limit') limit?: string, @Query('evento') evento?: string) {
    const parsedLimit = limit ? parseInt(limit, 10) : 100;
    const validEvent = ALLOWED_EVENTS.includes(evento as LogAcceso['evento'])
      ? (evento as LogAcceso['evento'])
      : undefined;
    return this.logAccesoService.findAll(parsedLimit, validEvent);
  }
}
