import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Compra } from '../compra/compra.entity';
import { Producto } from '../producto/producto.entity';

@Entity('detalle_compra')
export class DetalleCompra {
  @PrimaryGeneratedColumn({ name: 'id_detalle_compra' })
  id_detalle_compra: number;

  @Column({ name: 'id_compra', type: 'integer' })
  id_compra: number;

  @ManyToOne(() => Compra, (compra) => compra.detalles)
  @JoinColumn({ name: 'id_compra' })
  compra: Compra;

  @Column({ name: 'id_producto', type: 'integer' })
  id_producto: number;

  @ManyToOne(() => Producto)
  @JoinColumn({ name: 'id_producto' })
  producto: Producto;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  cantidad: number;

  @Column({ type: 'numeric', precision: 10, scale: 3, default: 0, select: false })
  cantidad_recibida: number;

  @Column({ type: 'varchar', length: 32, nullable: true, select: false })
  unidad_medida: string | null;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  costo_unitario: number;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  subtotal: number;
}
