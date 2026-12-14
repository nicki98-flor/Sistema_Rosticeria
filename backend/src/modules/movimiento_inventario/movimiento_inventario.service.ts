import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { MovimientoInventario } from './movimiento_inventario.entity';
import { Producto } from '../producto/producto.entity';
import { Usuario } from '../usuario/usuario.entity';
import { CreateMovimientoInventarioDto } from './dto/create-movimiento_inventario.dto';

@Injectable()
export class MovimientoInventarioService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(MovimientoInventario)
    private readonly movimientoRepo: Repository<MovimientoInventario>,
    @InjectRepository(Producto)
    private readonly productoRepo: Repository<Producto>,
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
  ) {}

  async findAll(limit: number = 50): Promise<MovimientoInventario[]> {
    return this.movimientoRepo.find({
      relations: ['producto', 'usuario'],
      order: { fecha_movimiento: 'DESC' },
      take: limit,
    });
  }

  async findOne(id: number): Promise<MovimientoInventario> {
    const mov = await this.movimientoRepo.findOne({
      where: { id_movimiento: id },
      relations: ['producto', 'usuario'],
    });
    if (!mov) {
      throw new NotFoundException(`Movimiento de inventario con ID ${id} no encontrado.`);
    }
    return mov;
  }

  async findByProducto(idProducto: number): Promise<MovimientoInventario[]> {
    return this.movimientoRepo.find({
      where: { id_producto: idProducto },
      relations: ['producto', 'usuario'],
      order: { fecha_movimiento: 'DESC' },
    });
  }

  async create(dto: CreateMovimientoInventarioDto, userId: number = 1): Promise<MovimientoInventario> {
    if (dto.id_venta || dto.id_compra || !['AJUSTE_ENTRADA', 'AJUSTE_SALIDA'].includes(dto.tipo_movimiento)) {
      throw new BadRequestException('Las entradas por compra y salidas por venta se generan desde su operación de origen. Use un ajuste justificado para correcciones manuales.');
    }
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const stockSchema = await queryRunner.manager.query(`SELECT count(*)::int AS count FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'producto' AND column_name IN ('stock_configurado', 'unidad_medida', 'tipo_producto')`);
      const extended = Number(stockSchema[0]?.count) === 3;
      const productQuery = queryRunner.manager.createQueryBuilder(Producto, 'product').where('product.id_producto = :id', { id: dto.id_producto }).setLock('pessimistic_write');
      if (extended) productQuery.addSelect(['product.stock_configurado', 'product.unidad_medida', 'product.tipo_producto']);
      const producto = await productQuery.getOne();
      if (!producto) {
        throw new NotFoundException(`Producto con ID ${dto.id_producto} no encontrado.`);
      }

      const usuario = await queryRunner.manager.findOne(Usuario, {
        where: { id_usuario: userId },
      });
      if (!usuario) {
        throw new NotFoundException(`Usuario con ID ${userId} no encontrado.`);
      }

      // Validar y ajustar stock físico si el producto controla stock
      if (producto.controla_stock) {
        const esIncremento = dto.tipo_movimiento === 'AJUSTE_ENTRADA';

        const currentStock = Number(producto.stock_actual);
        const qty = Number(dto.cantidad);

        if (esIncremento) {
          producto.stock_actual = Number((currentStock + qty).toFixed(3));
        } else {
          if (extended && !producto.stock_configurado) throw new BadRequestException(`Configure el conteo inicial de "${producto.nombre}" antes de registrar una salida.`);
          if (currentStock < qty) {
            throw new BadRequestException(
              `Stock insuficiente para "${producto.nombre}". Stock disponible: ${currentStock}, solicitado: ${qty}.`,
            );
          }
          producto.stock_actual = Number((currentStock - qty).toFixed(3));
        }

        if (extended) producto.stock_configurado = true;

        await queryRunner.manager.save(Producto, producto);
      } else {
        throw new BadRequestException('El producto no tiene habilitado el control de existencias.');
      }

      const movimiento = queryRunner.manager.create(MovimientoInventario, {
        id_producto: dto.id_producto,
        producto,
        id_usuario: userId,
        usuario,
        id_venta: dto.id_venta,
        id_compra: dto.id_compra,
        tipo_movimiento: dto.tipo_movimiento,
        cantidad: dto.cantidad,
        unidad_medida: dto.unidad_medida || producto.unidad_medida || null,
        motivo: dto.motivo,
      });

      const guardado = await queryRunner.manager.save(MovimientoInventario, movimiento);

      await queryRunner.commitTransaction();
      return guardado;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
