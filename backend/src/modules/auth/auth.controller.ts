import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterUserDto } from './dto/register-user.dto';
import { CreateUserDto } from '../usuario/dto/create-user.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Seguridad, Autenticación y Usuarios')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private extractAccessDetails(request: Request) {
    const forwarded = request.headers['x-forwarded-for'];
    const forwardedIp = Array.isArray(forwarded)
      ? forwarded[0]
      : typeof forwarded === 'string'
        ? forwarded.split(',')[0]?.trim()
        : undefined;
    const rawIp = forwardedIp || request.ip || request.socket.remoteAddress || '';
    const ip = rawIp.replace(/^::ffff:/, '') || 'Desconocida';
    const navegador = request.get('user-agent') || 'Desconocido';
    return { ip, navegador };
  }

  @Post('login')
  @Public()
  @ApiOperation({ summary: 'Iniciar sesión y obtener token JWT' })
  @ApiResponse({ status: 200, description: 'Sesión iniciada con éxito' })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas o cuenta bloqueada' })
  @ApiResponse({ status: 400, description: 'Token Turnstile inválido o vencido' })
  @ApiResponse({ status: 503, description: 'No se pudo verificar el CAPTCHA con Cloudflare' })
  async login(@Body() dto: LoginDto, @Req() request: Request) {
    return this.authService.login(dto, this.extractAccessDetails(request));
  }

  @Post('logout')
  @ApiOperation({ summary: 'Registrar la salida del usuario autenticado' })
  @ApiResponse({ status: 200, description: 'Salida registrada con usuario, IP, navegador y fecha/hora' })
  async logout(@Req() request: Request & { user: { sub: number; correo: string } }) {
    return this.authService.logout(
      request.user.sub,
      request.user.correo,
      this.extractAccessDetails(request),
    );
  }

  @Post('register')
  @Public()
  @ApiOperation({ summary: 'Registrar un nuevo usuario con credenciales seguras (nivel Fuerte)' })
  @ApiResponse({ status: 201, description: 'Usuario registrado exitosamente con contraseña encriptada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos, contraseña débil/intermedia o correo ya registrado' })
  async register(@Body() dto: RegisterUserDto) {
    return this.authService.register(dto);
  }

  @Get('usuarios')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Listar todos los colaboradores y usuarios del sistema' })
  @ApiResponse({ status: 200, description: 'Lista de usuarios con roles y estados' })
  async getUsers() {
    return this.authService.findAllUsers();
  }

  @Post('usuarios')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Registrar un nuevo colaborador (Cajero / Administrador)' })
  @ApiResponse({ status: 201, description: 'Usuario creado exitosamente' })
  async createUser(@Body() dto: CreateUserDto) {
    return this.authService.createUser(dto);
  }

  @Patch('usuarios/:id/toggle')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Activar o suspender un usuario' })
  @ApiResponse({ status: 200, description: 'Estado actualizado' })
  async toggleUser(@Param('id') id: string) {
    return this.authService.toggleUserStatus(parseInt(id, 10));
  }

  @Get('roles')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Obtener los roles disponibles en el sistema' })
  @ApiResponse({ status: 200, description: 'Listado de roles' })
  async getRoles() {
    return this.authService.findAllRoles();
  }
}
