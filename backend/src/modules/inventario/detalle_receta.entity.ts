import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Producto } from '../producto/producto.entity';
import { RecetaProducto } from './receta_producto.entity';

@Entity('detalle_receta')
export class DetalleReceta {
  @PrimaryGeneratedColumn({ name: 'id_detalle_receta' })
  id_detalle_receta: number;

  @Column({ name: 'id_receta', type: 'integer' })
  id_receta: number;

  @ManyToOne(() => RecetaProducto, (recipe) => recipe.detalles, { nullable: false })
  @JoinColumn({ name: 'id_receta' })
  receta: RecetaProducto;

  @Column({ name: 'id_insumo', type: 'integer' })
  id_insumo: number;

  @ManyToOne(() => Producto, { nullable: false })
  @JoinColumn({ name: 'id_insumo' })
  insumo: Producto;

  @Column({ type: 'numeric', precision: 10, scale: 3 })
  cantidad: number;

  @Column({ type: 'varchar', length: 32 })
  unidad_medida: string;
}
