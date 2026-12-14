import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Rol } from './rol.entity';
import { CreateRolDto } from './dto/create-rol.dto';

@Injectable()
export class RolService {
  constructor(
    @InjectRepository(Rol)
    private readonly rolRepo: Repository<Rol>,
  ) {}

  async findAll(): Promise<Rol[]> {
    return this.rolRepo.find({ order: { id_rol: 'ASC' } });
  }

  async findOne(id: number): Promise<Rol> {
    const rol = await this.rolRepo.findOne({ where: { id_rol: id } });
    if (!rol) {
      throw new NotFoundException(`Rol con ID ${id} no encontrado.`);
    }
    return rol;
  }

  async create(dto: CreateRolDto): Promise<Rol> {
    const existe = await this.rolRepo.findOne({ where: { nombre: dto.nombre } });
    if (existe) {
      throw new ConflictException(`El rol "${dto.nombre}" ya existe.`);
    }
    const nuevo = this.rolRepo.create(dto);
    return this.rolRepo.save(nuevo);
  }
}
