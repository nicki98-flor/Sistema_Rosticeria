import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Compra } from './compra.entity';
import { DetalleCompra } from '../detalle_compra/detalle_compra.entity';
import { Proveedor } from '../proveedor/proveedor.entity';
import { Usuario } from '../usuario/usuario.entity';
import { Producto } from '../producto/producto.entity';
import { MovimientoInventario } from '../movimiento_inventario/movimiento_inventario.entity';
import { CreateCompraDto } from './dto/create-compra.dto';

@Injectable()
export class CompraService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Compra)
    private readonly compraRepo: Repository<Compra>,
    @InjectRepository(Proveedor)
    private readonly proveedorRepo: Repository<Proveedor>,
  ) {}

  async findAll(limit: number = 30): Promise<Compra[]> {
    const query = this.compraRepo.createQueryBuilder('purchase')
      .leftJoinAndSelect('purchase.proveedor', 'supplier')
      .leftJoinAndSelect('purchase.usuario', 'user')
      .leftJoinAndSelect('purchase.detalles', 'detail')
      .leftJoinAndSelect('detail.producto', 'product')
      .orderBy('purchase.fecha_compra', 'DESC').take(limit);
    if (await this.hasReceivingSchema()) query.addSelect(['purchase.numero_documento', 'purchase.fecha_recepcion', 'detail.cantidad_recibida', 'detail.unidad_medida']);
    return query.getMany();
  }

  async findOne(id: number): Promise<Compra> {
    const query = this.compraRepo.createQueryBuilder('purchase')
      .leftJoinAndSelect('purchase.proveedor', 'supplier')
      .leftJoinAndSelect('purchase.usuario', 'user')
      .leftJoinAndSelect('purchase.detalles', 'detail')
      .leftJoinAndSelect('detail.producto', 'product')
      .where('purchase.id_compra = :id', { id });
    if (await this.hasReceivingSchema()) query.addSelect(['purchase.numero_documento', 'purchase.fecha_recepcion', 'detail.cantidad_recibida', 'detail.unidad_medida']);
    const compra = await query.getOne();
    if (!compra) {
      throw new NotFoundException(`Compra con ID ${id} no encontrada.`);
    }
    return compra;
  }

  async create(dto: CreateCompraDto, userId: number = 1) {
    if (!(await this.hasReceivingSchema())) throw new BadRequestException('Para registrar compras con recepción, primero aplique la migración aditiva de inventario.');
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('La compra debe incluir al menos un producto.');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const proveedor = await queryRunner.manager.findOne(Proveedor, {
        where: { id_proveedor: dto.id_proveedor },
      });
      if (!proveedor) {
        throw new NotFoundException(`Proveedor con ID ${dto.id_proveedor} no encontrado.`);
      }

      const usuario = await queryRunner.manager.findOne(Usuario, {
        where: { id_usuario: userId },
      });
      if (!usuario) {
        throw new NotFoundException(`Usuario con ID ${userId} no encontrado.`);
      }

      let totalCalculado = 0;
      for (const item of dto.items) {
        const subtotal = Number((item.cantidad * item.costo_unitario).toFixed(2));
        totalCalculado = Number((totalCalculado + subtotal).toFixed(2));
      }

      const nuevaCompra = queryRunner.manager.create(Compra, {
        id_proveedor: dto.id_proveedor,
        proveedor,
        id_usuario: userId,
        usuario,
        total: totalCalculado,
        estado_compra: 'BORRADOR',
        numero_documento: dto.numero_documento || null,
        observacion: dto.observacion,
      });

      const compraGuardada = await queryRunner.manager.save(Compra, nuevaCompra);

      for (const item of dto.items) {
        const prod = await queryRunner.manager.createQueryBuilder(Producto, 'product')
          .addSelect(['product.unidad_medida', 'product.tipo_producto'])
          .where('product.id_producto = :id', { id: item.id_producto })
          .getOne();
        if (!prod) {
          throw new BadRequestException(`Producto con ID ${item.id_producto} no encontrado.`);
        }
        if (prod.tipo_producto !== 'INSUMO') throw new BadRequestException(`Las compras deben referenciar un insumo, no el producto vendible "${prod.nombre}".`);
        const unit = item.unidad_medida || prod.unidad_medida;
        if (!unit || (prod.unidad_medida && unit.trim().toLowerCase() !== prod.unidad_medida.trim().toLowerCase())) throw new BadRequestException(`La unidad indicada para "${prod.nombre}" debe coincidir con la unidad configurada.`);

        const subtotal = Number((item.cantidad * item.costo_unitario).toFixed(2));
        const detalle = queryRunner.manager.create(DetalleCompra, {
          id_compra: compraGuardada.id_compra,
          compra: compraGuardada,
          id_producto: item.id_producto,
          producto: prod,
          cantidad: item.cantidad,
          cantidad_recibida: 0,
          unidad_medida: unit,
          costo_unitario: item.costo_unitario,
          subtotal,
        });
        await queryRunner.manager.save(DetalleCompra, detalle);

        // Una compra pendiente no modifica existencias; el stock se actualiza al recibir.
      }

      await queryRunner.commitTransaction();
      return this.findOne(compraGuardada.id_compra);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async cancel(id: number, userId: number = 1, motivo: string = 'Anulación de compra') {
    const compra = await this.findOne(id);
    if (compra.estado_compra === 'CANCELADA') {
      throw new BadRequestException('Esta compra ya ha sido anulada previamente.');
    }

    if (compra.detalles.some((detail) => Number(detail.cantidad_recibida || 0) > 0)) {
      throw new BadRequestException('La compra tiene recepciones parciales. Revierta las recepciones mediante un ajuste auditado antes de cancelarla.');
    }
    compra.estado_compra = 'CANCELADA';
    compra.fecha_cancelacion = new Date();
    compra.usuario_cancelacion = userId;
    compra.motivo_cancelacion = motivo;

    return this.compraRepo.save(compra);
  }

  private async hasReceivingSchema(): Promise<boolean> {
    const rows = await this.dataSource.query(`SELECT count(*)::int AS count FROM information_schema.columns WHERE table_schema = current_schema() AND (table_name, column_name) IN (('compra', 'numero_documento'), ('compra', 'fecha_recepcion'), ('detalle_compra', 'cantidad_recibida'), ('detalle_compra', 'unidad_medida'))`);
    return Number(rows[0]?.count) === 4;
  }
}
