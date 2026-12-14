import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Categoria } from '../categoria/categoria.entity';

@Entity('producto')
export class Producto {
  @PrimaryGeneratedColumn({ name: 'id_producto' })
  id_producto: number;

  @Column({ name: 'id_categoria', type: 'integer' })
  id_categoria: number;

  @ManyToOne(() => Categoria, (categoria) => categoria.productos, { eager: true })
  @JoinColumn({ name: 'id_categoria' })
  categoria: Categoria;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column({ type: 'varchar', length: 250, nullable: true })
  descripcion: string;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0 })
  precio_venta: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0 })
  costo_referencia: number;

  @Column({ type: 'numeric', precision: 10, scale: 3, default: 0 })
  stock_actual: number;

  @Column({ type: 'numeric', precision: 10, scale: 3, default: 0 })
  stock_minimo: number;

  @Column({ type: 'varchar', length: 32, nullable: true, select: false })
  unidad_medida: string | null;

  @Column({ type: 'boolean', default: false, select: false })
  stock_configurado: boolean;

  @Column({ type: 'varchar', length: 16, default: 'PRODUCTO', select: false })
  tipo_producto: 'PRODUCTO' | 'INSUMO';

  @Column({ type: 'boolean', default: true })
  controla_stock: boolean;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'fecha_creacion', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha_creacion: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha_actualizacion: Date;
}
