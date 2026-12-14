import { Controller, Post, Get, Body, Param, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { RecuperacionPasswordService } from './recuperacion_password.service';
import {
  SolicitarRecuperacionDto,
  AutorizarRecuperacionDto,
  RestablecerPasswordDto,
} from './dto/solicitar-recuperacion.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Seguridad - Recuperación de Contraseña')
@Controller('recuperacion-password')
export class RecuperacionPasswordController {
  constructor(private readonly recService: RecuperacionPasswordService) {}

  @Post('solicitar')
  @Public()
  @ApiOperation({
    summary: 'Paso 1: Solicitar recuperación de contraseña (notifica al administrador)',
  })
  async solicitar(@Body() dto: SolicitarRecuperacionDto) {
    return this.recService.solicitarRecuperacion(dto);
  }

  @Get('verificar-admin/:token')
  @Public()
  @ApiOperation({
    summary: 'Paso 2A: Verificar token de autorización recibido por el administrador',
  })
  @ApiParam({ name: 'token', description: 'Token hexadecimal recibido por el admin en su correo' })
  async verificarTokenAdmin(@Param('token') token: string) {
    return this.recService.verificarTokenAdmin(token);
  }

  @Post('autorizar')
  @Public()
  @ApiOperation({
    summary: 'Paso 2B: El administrador autoriza el restablecimiento para el usuario',
  })
  async autorizar(@Body() dto: AutorizarRecuperacionDto) {
    return this.recService.autorizarRecuperacion(dto);
  }

  @Post('solicitudes/:id/autorizar')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Autorizar una solicitud desde el panel autenticado del administrador' })
  async autorizarDesdePanel(@Param('id', ParseIntPipe) id: number) {
    return this.recService.autorizarSolicitudAdministrador(id);
  }

  @Post('restablecer')
  @Public()
  @ApiOperation({
    summary: 'Paso 3: El usuario establece su nueva contraseña usando el token autorizado',
  })
  async restablecer(@Body() dto: RestablecerPasswordDto) {
    return this.recService.restablecerPassword(dto);
  }

  @Get('solicitudes')
  @Roles('ADMINISTRADOR')
  @ApiOperation({
    summary: 'Listar solicitudes de recuperación para auditoría de administradores',
  })
  async listarSolicitudes() {
    return this.recService.listarSolicitudes();
  }
}
