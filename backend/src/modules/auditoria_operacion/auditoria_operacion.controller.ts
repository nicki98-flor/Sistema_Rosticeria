import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuditoriaOperacionService } from './auditoria_operacion.service';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Auditoría de Operaciones')
@Controller('auditoria')
@Roles('ADMINISTRADOR')
export class AuditoriaOperacionController {
  constructor(private readonly auditService: AuditoriaOperacionService) {}

  @Get()
  @ApiOperation({ summary: 'Consultar el registro de auditoría de transacciones' })
  @ApiResponse({ status: 200, description: 'Historial de operaciones de auditoría' })
  async findAll(@Query('limit') limit?: string) {
    const take = limit ? parseInt(limit, 10) : 50;
    return this.auditService.findAll(take);
  }
}
