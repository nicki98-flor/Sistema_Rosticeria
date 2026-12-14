import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Producto } from '../producto/producto.entity';
import { Usuario } from '../usuario/usuario.entity';

@Entity('movimiento_inventario')
export class MovimientoInventario {
  @PrimaryGeneratedColumn({ name: 'id_movimiento' })
  id_movimiento: number;

  @Column({ name: 'id_producto', type: 'integer' })
  id_producto: number;

  @ManyToOne(() => Producto)
  @JoinColumn({ name: 'id_producto' })
  producto: Producto;

  @Column({ name: 'id_usuario', type: 'integer' })
  id_usuario: number;

  @ManyToOne(() => Usuario)
  @JoinColumn({ name: 'id_usuario' })
  usuario: Usuario;

  @Column({ name: 'id_venta', type: 'integer', nullable: true })
  id_venta: number;

  @Column({ name: 'id_compra', type: 'integer', nullable: true })
  id_compra: number;

  @Column({ type: 'varchar', length: 30 })
  tipo_movimiento: string;

  @Column({ type: 'numeric', precision: 10, scale: 3 })
  cantidad: number;

  @Column({ type: 'varchar', length: 32, nullable: true, select: false })
  unidad_medida: string | null;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha_movimiento: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  motivo: string;
}
