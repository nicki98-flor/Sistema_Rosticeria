import { ConflictException, Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Proveedor } from './proveedor.entity';
import { CreateProveedorDto, UpdateProveedorDto } from './dto/create-proveedor.dto';

@Injectable()
export class ProveedorService {
  constructor(
    @InjectRepository(Proveedor)
    private readonly proveedorRepo: Repository<Proveedor>,
  ) {}

  async findAll(onlyActive: boolean = false): Promise<Proveedor[]> {
    const query = this.proveedorRepo.createQueryBuilder('supplier').orderBy('supplier.id_proveedor', 'ASC');
    if (onlyActive) query.where('supplier.activo = true');
    if (await this.hasSupplierExtension()) query.addSelect(['supplier.nit', 'supplier.contacto', 'supplier.observacion']);
    return query.getMany();
  }

  async findOne(id: number): Promise<Proveedor> {
    const prov = await this.proveedorRepo.findOne({ where: { id_proveedor: id } });
    if (!prov) {
      throw new NotFoundException(`Proveedor con ID ${id} no encontrado.`);
    }
    return prov;
  }

  async create(dto: CreateProveedorDto): Promise<Proveedor> {
    const duplicate = await this.proveedorRepo.createQueryBuilder('supplier').where('LOWER(TRIM(supplier.nombre)) = LOWER(TRIM(:nombre))', { nombre: dto.nombre }).getOne();
    if (duplicate) throw new ConflictException('Ya existe un proveedor con ese nombre.');
    if ((dto.nit || dto.contacto || dto.observacion) && !(await this.hasSupplierExtension())) throw new BadRequestException('Aplique la migración aditiva de inventario para guardar identificación y datos extendidos del proveedor.');
    const nuevo = this.proveedorRepo.create(dto);
    return this.proveedorRepo.save(nuevo);
  }

  async update(id: number, dto: UpdateProveedorDto): Promise<Proveedor> {
    if ((dto.nit !== undefined || dto.contacto !== undefined || dto.observacion !== undefined) && !(await this.hasSupplierExtension())) throw new BadRequestException('Aplique la migración aditiva de inventario para guardar identificación y datos extendidos del proveedor.');
    const prov = await this.findOne(id);
    if (dto.nombre !== undefined) prov.nombre = dto.nombre;
    if (dto.telefono !== undefined) prov.telefono = dto.telefono;
    if (dto.correo !== undefined) prov.correo = dto.correo;
    if (dto.direccion !== undefined) prov.direccion = dto.direccion;
    if (dto.nit !== undefined) prov.nit = dto.nit;
    if (dto.contacto !== undefined) prov.contacto = dto.contacto;
    if (dto.observacion !== undefined) prov.observacion = dto.observacion;
    if (dto.activo !== undefined) prov.activo = dto.activo;

    return this.proveedorRepo.save(prov);
  }

  async toggleStatus(id: number): Promise<Proveedor> {
    const prov = await this.findOne(id);
    prov.activo = !prov.activo;
    return this.proveedorRepo.save(prov);
  }

  private async hasSupplierExtension(): Promise<boolean> {
    const rows = await this.proveedorRepo.query(`SELECT count(*)::int AS count FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'proveedor' AND column_name IN ('nit', 'contacto', 'observacion')`);
    return Number(rows[0]?.count) === 3;
  }
}
