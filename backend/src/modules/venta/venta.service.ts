import {
  Injectable,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Venta } from './venta.entity';
import { DetalleVenta } from '../detalle_venta/detalle_venta.entity';
import { Producto } from '../producto/producto.entity';
import { Usuario } from '../usuario/usuario.entity';
import { MovimientoCaja } from '../movimiento_caja/movimiento_caja.entity';
import { MovimientoInventario } from '../movimiento_inventario/movimiento_inventario.entity';
import { TurnoCaja } from '../turno_caja/turno_caja.entity';
import { TurnoCajaService } from '../turno_caja/turno_caja.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { RecetaProducto } from '../inventario/receta_producto.entity';

@Injectable()
export class VentaService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly turnoCajaService: TurnoCajaService,
    @InjectRepository(Venta)
    private readonly ventaRepo: Repository<Venta>,
    @InjectRepository(DetalleVenta)
    private readonly detalleVentaRepo: Repository<DetalleVenta>,
    @InjectRepository(Producto)
    private readonly productoRepo: Repository<Producto>,
  ) {}

  /**
   * Genera un número de comprobante único correlativo tipo: V-YYYYMMDD-0001
   */
  private async generateVoucherNumber(): Promise<string> {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const prefix = `V-${yyyy}${mm}${dd}-`;

    const countToday = await this.ventaRepo
      .createQueryBuilder('venta')
      .where('venta.numero_comprobante LIKE :prefix', { prefix: `${prefix}%` })
      .getCount();

    const sequence = String(countToday + 1).padStart(4, '0');
    return `${prefix}${sequence}`;
  }

  /**
   * Registra una venta completa en Punto de Venta (POS) con transacción ACID
   */
  async createSale(dto: CreateSaleDto, userId: number = 1) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('La venta debe incluir al menos un producto.');
    }

    if (!['EFECTIVO', 'QR'].includes(dto.metodo_pago)) {
      throw new BadRequestException('El método de pago no está habilitado.');
    }

    // 1. Obtener o garantizar turno de caja activo verificado
    const turno = await this.turnoCajaService.getActiveShift();
    if (!turno) throw new BadRequestException('Debe abrir una caja antes de registrar ventas.');
    const turnoId = turno.id_turno_caja;

    // 2. Iniciar transacción en PostgreSQL
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Verificar usuario existente para evitar violación de FK
      const usuarioExiste = await queryRunner.manager.findOne(Usuario, {
        where: { id_usuario: userId },
      });
      if (!usuarioExiste) {
        throw new BadRequestException('La sesión corresponde a un usuario que ya no existe. Inicie sesión nuevamente.');
      }
      const usuarioFinalId = userId;

      const turnoBloqueado = await queryRunner.manager.findOne(TurnoCaja, {
        where: { id_turno_caja: turnoId, estado: 'ABIERTA' },
        lock: { mode: 'pessimistic_write' },
      });
      if (!turnoBloqueado) throw new BadRequestException('La caja fue cerrada. Abra una nueva sesión para vender.');

      const stockColumns = await queryRunner.manager.query(`SELECT count(*)::int AS count FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'producto' AND column_name IN ('unidad_medida', 'stock_configurado', 'tipo_producto')`);
      const recipeTables = await queryRunner.manager.query(`SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema = current_schema() AND table_name IN ('receta_producto', 'detalle_receta', 'recepcion_compra', 'detalle_recepcion_compra')`);
      const inventoryExtensionReady = Number(stockColumns[0]?.count) === 3 && Number(recipeTables[0]?.count) === 4;
      const productIds = dto.items.map((i) => i.id_producto);
      const productQuery = queryRunner.manager.createQueryBuilder(Producto, 'product')
        .where('product.id_producto IN (:...ids) AND product.activo = true', { ids: productIds })
        .orderBy('product.id_producto', 'ASC')
        .setLock('pessimistic_write');
      if (inventoryExtensionReady) productQuery.addSelect(['product.unidad_medida', 'product.stock_configurado', 'product.tipo_producto']);
      const productosDb = await productQuery.getMany();

      const prodMap = new Map<number, Producto>();
      productosDb.forEach((p) => prodMap.set(p.id_producto, p));

      let totalCalculado = 0;
      const itemsProcesados: {
        producto: Producto;
        cantidad: number;
        precio_unitario: number;
        subtotal: number;
      }[] = [];

      for (const item of dto.items) {
        const prod = prodMap.get(item.id_producto);
        if (!prod) {
          throw new BadRequestException(
            `El producto con ID ${item.id_producto} no existe o no está activo en el menú.`,
          );
        }

        const precioUnitario = Number(Number(prod.precio_venta).toFixed(2));
        const subtotal = Number((item.cantidad * precioUnitario).toFixed(2));
        totalCalculado = Number((totalCalculado + subtotal).toFixed(2));

        itemsProcesados.push({
          producto: prod,
          cantidad: item.cantidad,
          precio_unitario: precioUnitario,
          subtotal,
        });

      }

      const demandByProduct = new Map<number, number>();
      for (const item of dto.items) demandByProduct.set(item.id_producto, (demandByProduct.get(item.id_producto) || 0) + Number(item.cantidad));
      const recipeConsumption = new Map<number, { product: Producto; quantity: number; unit: string }>();
      for (const [productId, soldQuantity] of demandByProduct) {
        const soldProduct = prodMap.get(productId)!;
        const recipe = inventoryExtensionReady ? await queryRunner.manager.findOne(RecetaProducto, { where: { id_producto: productId, activa: true }, relations: ['detalles', 'detalles.insumo'] }) : null;
        if (recipe?.detalles?.length) {
          for (const line of [...recipe.detalles].sort((a, b) => a.id_insumo - b.id_insumo)) {
            const ingredientQuery = queryRunner.manager.createQueryBuilder(Producto, 'ingredient').where('ingredient.id_producto = :id AND ingredient.activo = true', { id: line.id_insumo }).setLock('pessimistic_write');
            if (inventoryExtensionReady) ingredientQuery.addSelect(['ingredient.unidad_medida', 'ingredient.stock_configurado', 'ingredient.tipo_producto']);
            const ingredient = await ingredientQuery.getOne();
            if (!ingredient || !ingredient.stock_configurado || !ingredient.controla_stock) throw new BadRequestException(`No hay inventario confirmado para el insumo de ${soldProduct.nombre}.`);
            const needed = Number(line.cantidad) * soldQuantity;
            const current = recipeConsumption.get(ingredient.id_producto);
            recipeConsumption.set(ingredient.id_producto, { product: ingredient, quantity: (current?.quantity || 0) + needed, unit: line.unidad_medida });
          }
        } else if (soldProduct.controla_stock && (!inventoryExtensionReady || soldProduct.stock_configurado === true)) {
          if (Number(soldProduct.stock_actual) < soldQuantity) throw new BadRequestException(`Stock insuficiente para "${soldProduct.nombre}". Disponible: ${soldProduct.stock_actual}, solicitado: ${soldQuantity}.`);
        }
      }
      for (const [ingredientId, consumption] of recipeConsumption) {
        if (Number(consumption.product.stock_actual) < consumption.quantity) throw new BadRequestException(`Stock insuficiente para "${consumption.product.nombre}". Disponible: ${consumption.product.stock_actual}, requerido: ${consumption.quantity}.`);
        recipeConsumption.set(ingredientId, consumption);
      }

      const voucherNumber = await this.generateVoucherNumber();

      const venta = queryRunner.manager.create(Venta, {
        numero_comprobante: voucherNumber,
        id_usuario: usuarioFinalId,
        id_turno_caja: turnoId,
        fecha_venta: new Date(),
        metodo_pago: dto.metodo_pago,
        estado_pago: 'PAGADO',
        estado_venta: 'REGISTRADA',
        subtotal: totalCalculado,
        total: totalCalculado,
        observacion: dto.observacion ?? '',
      });

      const ventaGuardada = await queryRunner.manager.save(Venta, venta);

      for (const item of itemsProcesados) {
        const detalle = queryRunner.manager.create(DetalleVenta, {
          id_venta: ventaGuardada.id_venta,
          venta: ventaGuardada,
          id_producto: item.producto.id_producto,
          producto: item.producto,
          cantidad: item.cantidad,
          precio_unitario: item.precio_unitario,
          subtotal: item.subtotal,
        });
        await queryRunner.manager.save(DetalleVenta, detalle);

      }

      for (const consumption of recipeConsumption.values()) {
        consumption.product.stock_actual = Number((Number(consumption.product.stock_actual) - consumption.quantity).toFixed(3));
        await queryRunner.manager.save(Producto, consumption.product);
        await queryRunner.manager.save(MovimientoInventario, queryRunner.manager.create(MovimientoInventario, {
          id_producto: consumption.product.id_producto, producto: consumption.product,
          id_usuario: usuarioFinalId, id_venta: ventaGuardada.id_venta,
          tipo_movimiento: 'SALIDA_VENTA', cantidad: consumption.quantity,
          unidad_medida: consumption.unit, motivo: `Consumo receta por venta ${voucherNumber}`,
        }));
      }

      const directProductDemand = new Map<number, number>();
      for (const [productId, soldQuantity] of demandByProduct) {
        const soldProduct = prodMap.get(productId)!;
        const hasRecipe = inventoryExtensionReady && await queryRunner.manager.exists(RecetaProducto, { where: { id_producto: productId, activa: true } });
        if (!hasRecipe && soldProduct.controla_stock && (!inventoryExtensionReady || soldProduct.stock_configurado === true)) directProductDemand.set(productId, soldQuantity);
      }
      for (const [productId, quantity] of directProductDemand) {
        const product = prodMap.get(productId)!;
        product.stock_actual = Number((Number(product.stock_actual) - quantity).toFixed(3));
        await queryRunner.manager.save(Producto, product);
        await queryRunner.manager.save(MovimientoInventario, queryRunner.manager.create(MovimientoInventario, {
          id_producto: productId, producto: product, id_usuario: usuarioFinalId,
          id_venta: ventaGuardada.id_venta, tipo_movimiento: 'SALIDA_VENTA', cantidad: quantity,
          unidad_medida: product.unidad_medida, motivo: `Venta Comprobante: ${voucherNumber}`,
        }));
      }

      if (dto.metodo_pago === 'EFECTIVO') {
        const movCaja = queryRunner.manager.create(MovimientoCaja, {
          id_turno_caja: turnoId,
          id_usuario: usuarioFinalId,
          id_venta: ventaGuardada.id_venta,
          tipo_movimiento: 'INGRESO',
          concepto: `Cobro en efectivo - ${voucherNumber}`,
          monto: totalCalculado,
          observacion: `Método: ${dto.metodo_pago}`,
        });
        await queryRunner.manager.save(MovimientoCaja, movCaja);
      }

      await queryRunner.commitTransaction();

      const montoRecibido = dto.monto_recibido ?? totalCalculado;
      const cambio = Number(Math.max(0, montoRecibido - totalCalculado).toFixed(2));

      return {
        success: true,
        mensaje: '¡Venta registrada exitosamente!',
        venta: await this.findOneSale(ventaGuardada.id_venta),
        calculo_pago: {
          total: totalCalculado,
          monto_recibido: montoRecibido,
          cambio,
          metodo_pago: dto.metodo_pago,
        },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException(
        `Error al procesar la venta: ${(error as Error).message}`,
      );
    } finally {
      await queryRunner.release();
    }
  }

  async findAllSales(take: number = 20): Promise<Venta[]> {
    return this.ventaRepo.find({
      relations: ['detalles', 'detalles.producto', 'usuario'],
      order: { fecha_venta: 'DESC' },
      take,
    });
  }

  async getSalesReport(from?: string, to?: string) {
    const laPazToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date());
    const start = new Date(`${from || laPazToday}T00:00:00.000-04:00`);
    const end = to ? new Date(`${to}T23:59:59.999-04:00`) : new Date();
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start > end) {
      throw new BadRequestException('El rango de fechas no es válido.');
    }
    // Use a query builder for an inclusive date range; cancelled sales are excluded from totals.
    const rows = await this.ventaRepo.createQueryBuilder('sale')
      .leftJoinAndSelect('sale.detalles', 'detail')
      .leftJoinAndSelect('detail.producto', 'product')
      .where('sale.fecha_venta >= :start AND sale.fecha_venta <= :end', { start, end })
      .andWhere("sale.estado_venta <> 'ANULADA'")
      .orderBy('sale.fecha_venta', 'DESC')
      .getMany();
    const totalsByPayment: Record<string, number> = {};
    const products = new Map<string, { producto: string; cantidad: number; ingresos: number }>();
    let total = 0;
    for (const sale of rows) {
      const saleTotal = Number(sale.total);
      total += saleTotal;
      totalsByPayment[sale.metodo_pago] = (totalsByPayment[sale.metodo_pago] || 0) + saleTotal;
      for (const detail of sale.detalles || []) {
        const name = detail.producto?.nombre || `Producto ${detail.id_producto}`;
        const product = products.get(name) || { producto: name, cantidad: 0, ingresos: 0 };
        product.cantidad += Number(detail.cantidad);
        product.ingresos += Number(detail.subtotal);
        products.set(name, product);
      }
    }
    return {
      rango: { desde: start.toISOString(), hasta: end.toISOString() },
      cantidad_ventas: rows.length,
      ingresos_totales: Number(total.toFixed(2)),
      metodos_pago: Object.entries(totalsByPayment).map(([metodo, monto]) => ({ metodo, monto: Number(monto.toFixed(2)) })),
      productos: [...products.values()].sort((a, b) => b.cantidad - a.cantidad),
      ventas: rows,
    };
  }

  async findOneSale(id: number): Promise<Venta> {
    const venta = await this.ventaRepo.findOne({
      where: { id_venta: id },
      relations: ['detalles', 'detalles.producto', 'usuario'],
    });
    if (!venta) {
      throw new NotFoundException(`La venta con ID ${id} no existe.`);
    }
    return venta;
  }
}
