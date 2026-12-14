import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Categoria } from './categoria.entity';
import { CreateCategoriaDto, UpdateCategoriaDto } from './dto/create-categoria.dto';

@Injectable()
export class CategoriaService {
  constructor(
    @InjectRepository(Categoria)
    private readonly catRepo: Repository<Categoria>,
  ) {}

  async findAll(onlyActive: boolean = false): Promise<Categoria[]> {
    const where = onlyActive ? { activo: true } : {};
    return this.catRepo.find({
      where,
      order: { id_categoria: 'ASC' },
    });
  }

  async findAllWithProducts(): Promise<Categoria[]> {
    return this.catRepo.find({
      where: { activo: true },
      relations: ['productos'],
      order: { id_categoria: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Categoria> {
    const categoria = await this.catRepo.findOne({
      where: { id_categoria: id },
      relations: ['productos'],
    });
    if (!categoria) {
      throw new NotFoundException(`Categoría con ID ${id} no encontrada.`);
    }
    return categoria;
  }

  async create(dto: CreateCategoriaDto): Promise<Categoria> {
    const existe = await this.catRepo.findOne({ where: { nombre: dto.nombre } });
    if (existe) {
      throw new ConflictException(`La categoría "${dto.nombre}" ya existe.`);
    }
    const nueva = this.catRepo.create(dto);
    return this.catRepo.save(nueva);
  }

  async update(id: number, dto: UpdateCategoriaDto): Promise<Categoria> {
    const categoria = await this.findOne(id);
    if (dto.nombre && dto.nombre !== categoria.nombre) {
      const existe = await this.catRepo.findOne({ where: { nombre: dto.nombre } });
      if (existe) {
        throw new ConflictException(`La categoría "${dto.nombre}" ya existe.`);
      }
      categoria.nombre = dto.nombre;
    }
    if (dto.descripcion !== undefined) categoria.descripcion = dto.descripcion;
    if (dto.activo !== undefined) categoria.activo = dto.activo;

    return this.catRepo.save(categoria);
  }

  async toggleStatus(id: number): Promise<Categoria> {
    const categoria = await this.findOne(id);
    categoria.activo = !categoria.activo;
    return this.catRepo.save(categoria);
  }
}
