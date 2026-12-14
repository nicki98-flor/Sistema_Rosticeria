import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Producto } from './producto.entity';
import { Categoria } from '../categoria/categoria.entity';
import { CreateProductoDto, UpdateProductoDto } from './dto/create-producto.dto';

@Injectable()
export class ProductoService {
  constructor(
    @InjectRepository(Producto)
    private readonly productoRepo: Repository<Producto>,
    @InjectRepository(Categoria)
    private readonly categoriaRepo: Repository<Categoria>,
  ) {}

  async findAll(onlyActive: boolean = false): Promise<Producto[]> {
    const query = this.productoRepo.createQueryBuilder('producto').leftJoinAndSelect('producto.categoria', 'categoria').orderBy('producto.id_producto', 'ASC');
    if (onlyActive) query.where('producto.activo = :active', { active: true });
    if (await this.hasStockExtension()) query.addSelect(['producto.unidad_medida', 'producto.stock_configurado', 'producto.tipo_producto']);
    return query.getMany();
  }

  async findOne(id: number): Promise<Producto> {
    const producto = await this.productoRepo.findOne({
      where: { id_producto: id },
      relations: ['categoria'],
    });
    if (!producto) {
      throw new NotFoundException(`Producto con ID ${id} no encontrado.`);
    }
    return producto;
  }

  async findByCategory(idCategoria: number): Promise<Producto[]> {
    return this.productoRepo.find({
      where: { id_categoria: idCategoria, activo: true },
      order: { id_producto: 'ASC' },
    });
  }

  async create(dto: CreateProductoDto): Promise<Producto> {
    const categoria = await this.categoriaRepo.findOne({ where: { id_categoria: dto.id_categoria } });
    if (!categoria) {
      throw new BadRequestException(`La categoría con ID ${dto.id_categoria} no existe.`);
    }

    const nuevo = this.productoRepo.create({
      ...dto,
      categoria,
    });
    return this.productoRepo.save(nuevo);
  }

  async update(id: number, dto: UpdateProductoDto): Promise<Producto> {
    const producto = await this.findOne(id);

    if (dto.id_categoria && dto.id_categoria !== producto.id_categoria) {
      const categoria = await this.categoriaRepo.findOne({ where: { id_categoria: dto.id_categoria } });
      if (!categoria) {
        throw new BadRequestException(`La categoría con ID ${dto.id_categoria} no existe.`);
      }
      producto.id_categoria = dto.id_categoria;
      producto.categoria = categoria;
    }

    if (dto.nombre !== undefined) producto.nombre = dto.nombre;
    if (dto.descripcion !== undefined) producto.descripcion = dto.descripcion;
    if (dto.precio_venta !== undefined) producto.precio_venta = dto.precio_venta;
    if (dto.costo_referencia !== undefined) producto.costo_referencia = dto.costo_referencia;
    if (dto.stock_actual !== undefined) producto.stock_actual = dto.stock_actual;
    if (dto.stock_minimo !== undefined) producto.stock_minimo = dto.stock_minimo;
    if (dto.unidad_medida !== undefined) producto.unidad_medida = dto.unidad_medida;
    if (dto.stock_configurado !== undefined) producto.stock_configurado = dto.stock_configurado;
    if (dto.tipo_producto !== undefined) producto.tipo_producto = dto.tipo_producto;
    if (dto.controla_stock !== undefined) producto.controla_stock = dto.controla_stock;
    if (dto.activo !== undefined) producto.activo = dto.activo;

    return this.productoRepo.save(producto);
  }

  async toggleStatus(id: number): Promise<Producto> {
    const producto = await this.findOne(id);
    producto.activo = !producto.activo;
    return this.productoRepo.save(producto);
  }

  /**
   * Mantiene compatibilidad con el endpoint que espera el frontend
   */
  async findAllCategoriesWithProducts() {
    const query = this.categoriaRepo.createQueryBuilder('categoria')
      .leftJoinAndSelect('categoria.productos', 'producto')
      .where('categoria.activo = :active', { active: true })
      .orderBy('categoria.id_categoria', 'ASC');
    if (await this.hasStockExtension()) query.addSelect(['producto.unidad_medida', 'producto.stock_configurado', 'producto.tipo_producto']);
    return query.getMany();
  }

  private async hasStockExtension(): Promise<boolean> {
    const rows = await this.productoRepo.query(`SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'producto' AND column_name = 'stock_configurado'`);
    return rows.length > 0;
  }
}
