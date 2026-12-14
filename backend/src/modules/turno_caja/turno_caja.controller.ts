import { Controller, Get, Post, Body, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { TurnoCajaService } from './turno_caja.service';
import { OpenShiftDto, CloseShiftDto } from './dto/open-shift.dto';

@ApiTags('Control de Caja y Turnos')
@Controller('caja')
export class TurnoCajaController {
  constructor(private readonly turnoService: TurnoCajaService) {}

  @Get('turno-activo')
  @ApiOperation({ summary: 'Obtener el turno de caja actualmente abierto' })
  @ApiResponse({ status: 200, description: 'Turno activo o null' })
  async getActiveShift() {
    return this.turnoService.getActiveShift();
  }

  @Post('abrir')
  @ApiOperation({ summary: 'Abrir un nuevo turno de caja' })
  @ApiResponse({ status: 201, description: 'Turno abierto exitosamente' })
  async openShift(@Body() dto: OpenShiftDto, @Req() request: Request & { user: { sub: number } }) {
    return this.turnoService.openShift(dto, request.user.sub);
  }

  @Post('cerrar')
  @ApiOperation({ summary: 'Cerrar el turno de caja activo con arqueo de dinero' })
  @ApiResponse({ status: 200, description: 'Turno cerrado con cálculo de diferencia' })
  async closeShift(@Body() dto: CloseShiftDto, @Req() request: Request & { user: { sub: number } }) {
    return this.turnoService.closeShift(dto, request.user.sub);
  }

  @Get('resumen')
  @ApiOperation({ summary: 'Consultar el arqueo y balance actual de la caja' })
  @ApiResponse({ status: 200, description: 'Balance de efectivo y movimientos del turno' })
  async getShiftSummary(@Query('id_turno') idTurno?: string) {
    const shiftId = idTurno ? parseInt(idTurno, 10) : undefined;
    return this.turnoService.getShiftSummary(shiftId);
  }

  @Get('historial')
  @ApiOperation({ summary: 'Consultar sesiones de caja anteriores' })
  async getHistory() {
    return this.turnoService.findHistory();
  }

  @Get('cobros')
  @ApiOperation({ summary: 'Consultar cobros recientes con fecha, turno y usuario responsable' })
  async getCashSales(@Query('limit') limit?: string) {
    const take = limit ? parseInt(limit, 10) : 100;
    return this.turnoService.findRecentSales(Number.isFinite(take) ? take : 100);
  }
}
