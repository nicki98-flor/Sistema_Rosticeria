import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from '../../modules/usuario/usuario.entity';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class JwtAccessGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
    @InjectRepository(Usuario) private readonly usuarioRepo: Repository<Usuario>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const authorization = request.headers.authorization as string | undefined;
    const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!token) throw new UnauthorizedException('Debe iniciar sesión para continuar.');

    try {
      const claims = await this.jwtService.verifyAsync(token);
      const usuario = await this.usuarioRepo.findOne({
        where: { id_usuario: Number(claims.sub) },
        relations: ['rol'],
      });
      if (!usuario?.activo) {
        throw new UnauthorizedException('La cuenta no está activa. Inicie sesión nuevamente.');
      }
      request.user = { ...claims, rol: usuario.rol?.nombre };
    } catch {
      throw new UnauthorizedException('La sesión expiró o no es válida. Inicie sesión nuevamente.');
    }

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredRoles?.length && !requiredRoles.includes(request.user.rol)) {
      throw new ForbiddenException('No tiene permisos para realizar esta operación.');
    }
    return true;
  }
}
