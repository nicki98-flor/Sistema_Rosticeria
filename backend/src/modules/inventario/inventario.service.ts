import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Producto } from '../producto/producto.entity';
import { RecetaProducto } from './receta_producto.entity';
import { DetalleReceta } from './detalle_receta.entity';
import { MovimientoInventario } from '../movimiento_inventario/movimiento_inventario.entity';

type RecipeLine = { id_insumo: number; cantidad: number; unidad_medida: string };

@Injectable()
export class InventarioService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Producto) private readonly products: Repository<Producto>,
    @InjectRepository(RecetaProducto) private readonly recipes: Repository<RecetaProducto>,
    @InjectRepository(MovimientoInventario)
    private readonly movements: Repository<MovimientoInventario>,
  ) {}

  async summary() {
    await this.requireInventorySchema();
    const products = await this.products
      .createQueryBuilder('product')
      .addSelect(['product.unidad_medida', 'product.stock_configurado', 'product.tipo_producto'])
      .where('product.activo = true')
      .orderBy('product.nombre', 'ASC')
      .getMany();
    const configured = products.filter((p) => p.stock_configurado && p.controla_stock);
    return {
      total: products.length,
      bajo: configured.filter(
        (p) => Number(p.stock_actual) > 0 && Number(p.stock_actual) <= Number(p.stock_minimo),
      ).length,
      agotado: configured.filter((p) => Number(p.stock_actual) === 0).length,
      sin_configuracion: products.filter((p) => p.controla_stock && !p.stock_configurado).length,
      productos: products,
      movimientos: await this.movements
        .createQueryBuilder('movement')
        .leftJoinAndSelect('movement.producto', 'product')
        .leftJoinAndSelect('movement.usuario', 'user')
        .addSelect('movement.unidad_medida')
        .orderBy('movement.fecha_movimiento', 'DESC')
        .take(20)
        .getMany(),
    };
  }

  async availability(idProducto?: number) {
    const products = await this.products.find({
      where: idProducto ? { id_producto: idProducto, activo: true } : { activo: true },
    });
    if (!(await this.hasInventorySchema())) {
      return products
        .filter((p) => p.controla_stock)
        .map((product) => ({
          id_producto: product.id_producto,
          cantidad: null,
          unidad_medida: null,
          estado: 'SIN_CONFIGURACION',
          origen: 'MIGRACION_PENDIENTE',
        }));
    }
    const inventoryProducts = await this.products
      .createQueryBuilder('product')
      .addSelect(['product.unidad_medida', 'product.stock_configurado', 'product.tipo_producto'])
      .where(
        idProducto ? 'product.id_producto = :id AND product.activo = true' : 'product.activo = true',
        idProducto ? { id: idProducto } : {},
      )
      .getMany();
    const output: Array<Record<string, unknown>> = [];
    for (const product of inventoryProducts) {
      if (product.tipo_producto === 'INSUMO' || !product.controla_stock) continue;
      if (product.stock_configurado) {
        const qty = Number(product.stock_actual);
        output.push({
          id_producto: product.id_producto,
          cantidad: qty,
          unidad_medida: product.unidad_medida,
          stock_minimo: Number(product.stock_minimo),
          estado:
            qty <= 0 ? 'AGOTADO' : qty <= Number(product.stock_minimo) ? 'BAJO' : 'DISPONIBLE',
          origen: 'STOCK_DIRECTO',
        });
        continue;
      }
      const recipe = await this.recipes.findOne({
        where: { id_producto: product.id_producto, activa: true },
        relations: ['detalles'],
      });
      const ingredients = recipe?.detalles?.length
        ? await this.products
            .createQueryBuilder('ingredient')
            .addSelect([
              'ingredient.unidad_medida',
              'ingredient.stock_configurado',
              'ingredient.tipo_producto',
            ])
            .where('ingredient.id_producto IN (:...ids)', {
              ids: recipe.detalles.map((line) => line.id_insumo),
            })
            .getMany()
        : [];
      const ingredientMap = new Map(
        ingredients.map((ingredient) => [ingredient.id_producto, ingredient]),
      );
      if (
        !recipe?.detalles?.length ||
        recipe.detalles.some((line) => !ingredientMap.get(line.id_insumo)?.stock_configurado)
      ) {
        output.push({
          id_producto: product.id_producto,
          cantidad: null,
          unidad_medida: null,
          estado: 'SIN_CONFIGURACION',
          origen: 'RECETA',
        });
        continue;
      }
      const capacity = Math.min(
        ...recipe.detalles.map((line) =>
          Math.floor(
            Number(ingredientMap.get(line.id_insumo)!.stock_actual) / Number(line.cantidad),
          ),
        ),
      );
      output.push({
        id_producto: product.id_producto,
        cantidad: Math.max(0, capacity),
        unidad_medida: 'unidades',
        stock_minimo: Number(product.stock_minimo),
        estado:
          capacity <= 0
            ? 'AGOTADO'
            : capacity <= Number(product.stock_minimo)
              ? 'BAJO'
              : 'DISPONIBLE',
        origen: 'RECETA',
        id_receta: recipe.id_receta,
        version: recipe.version,
      });
    }
    return output;
  }

  async listRecipes() {
    await this.requireInventorySchema();
    return this.recipes.find({
      where: { activa: true },
      relations: ['producto', 'detalles', 'detalles.insumo'],
      order: { id_producto: 'ASC' },
    });
  }

  async saveRecipe(idProducto: number, lines: RecipeLine[], userId: number) {
    await this.requireInventorySchema();
    if (!Array.isArray(lines) || lines.length === 0) {
      throw new BadRequestException('La receta debe incluir al menos un insumo.');
    }
    const ids = lines.map((line) => line.id_insumo);
    if (
      new Set(ids).size !== ids.length ||
      lines.some(
        (line) =>
          !Number.isFinite(Number(line.cantidad)) ||
          Number(line.cantidad) <= 0 ||
          !line.unidad_medida?.trim(),
      )
    ) {
      throw new BadRequestException('Verifique insumos, cantidades y unidades de la receta.');
    }
    return this.dataSource.transaction(async (manager) => {
      const product = await manager
        .createQueryBuilder(Producto, 'product')
        .addSelect(['product.unidad_medida', 'product.stock_configurado', 'product.tipo_producto'])
        .where('product.id_producto = :id AND product.activo = true', { id: idProducto })
        .setLock('pessimistic_write')
        .getOne();
      if (!product || product.tipo_producto === 'INSUMO') {
        throw new NotFoundException('Producto vendible no encontrado.');
      }
      const ingredients = await manager
        .createQueryBuilder(Producto, 'ingredient')
        .addSelect([
          'ingredient.unidad_medida',
          'ingredient.stock_configurado',
          'ingredient.tipo_producto',
        ])
        .where('ingredient.id_producto IN (:...ids) AND ingredient.activo = true AND ingredient.tipo_producto = :type', {
          ids,
          type: 'INSUMO',
        })
        .getMany();
      if (ingredients.length !== ids.length) {
        throw new BadRequestException('Todos los componentes de receta deben ser insumos activos.');
      }
      const byId = new Map(ingredients.map((item) => [item.id_producto, item]));
      for (const line of lines) {
        if (byId.get(line.id_insumo)?.unidad_medida !== line.unidad_medida) {
          throw new BadRequestException(
            'La unidad de cada línea debe coincidir con la unidad configurada del insumo.',
          );
        }
      }
      await manager.update(RecetaProducto, { id_producto: idProducto, activa: true }, { activa: false });
      const previous = await manager
        .createQueryBuilder(RecetaProducto, 'r')
        .where('r.id_producto = :id', { id: idProducto })
        .orderBy('r.version', 'DESC')
        .getOne();
      const recipe = await manager.save(
        RecetaProducto,
        manager.create(RecetaProducto, {
          id_producto: idProducto,
          producto: product,
          version: (previous?.version || 0) + 1,
          activa: true,
          id_usuario: userId,
        }),
      );
      await manager.save(
        DetalleReceta,
        lines.map((line) =>
          manager.create(DetalleReceta, {
            id_receta: recipe.id_receta,
            receta: recipe,
            id_insumo: line.id_insumo,
            insumo: byId.get(line.id_insumo)!,
            cantidad: line.cantidad,
            unidad_medida: line.unidad_medida,
          }),
        ),
      );
      return manager.findOneOrFail(RecetaProducto, {
        where: { id_receta: recipe.id_receta },
        relations: ['producto', 'detalles', 'detalles.insumo'],
      });
    });
  }

  private async hasInventorySchema(): Promise<boolean> {
    const [columns, tables] = await Promise.all([
      this.dataSource.query(
        `SELECT count(*)::int AS count FROM information_schema.columns WHERE table_schema = current_schema() AND (table_name, column_name) IN (('producto', 'stock_configurado'), ('producto', 'tipo_producto'), ('producto', 'unidad_medida'))`,
      ),
      this.dataSource.query(
        `SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema = current_schema() AND table_name IN ('receta_producto', 'detalle_receta')`,
      ),
    ]);
    return Number(columns[0]?.count) === 3 && Number(tables[0]?.count) === 2;
  }

  private async requireInventorySchema() {
    if (!(await this.hasInventorySchema())) {
      throw new ServiceUnavailableException(
        'Inventario necesita aplicar la migración aditiva InventoryRecipesReceipts; no se modificaron datos.',
      );
    }
  }
}
