import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Proveedor } from '../proveedor/proveedor.entity';
import { Usuario } from '../usuario/usuario.entity';
import { DetalleCompra } from '../detalle_compra/detalle_compra.entity';

@Entity('compra')
export class Compra {
  @PrimaryGeneratedColumn({ name: 'id_compra' })
  id_compra: number;

  @Column({ name: 'id_proveedor', type: 'integer' })
  id_proveedor: number;

  @ManyToOne(() => Proveedor)
  @JoinColumn({ name: 'id_proveedor' })
  proveedor: Proveedor;

  @Column({ name: 'id_usuario', type: 'integer' })
  id_usuario: number;

  @ManyToOne(() => Usuario)
  @JoinColumn({ name: 'id_usuario' })
  usuario: Usuario;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha_compra: Date;

  @Column({ type: 'varchar', length: 30, default: 'BORRADOR' })
  estado_compra: 'BORRADOR' | 'CONFIRMADA' | 'CANCELADA';

  @Column({ type: 'varchar', length: 60, nullable: true, select: false })
  numero_documento: string | null;

  @Column({ type: 'timestamptz', nullable: true, select: false })
  fecha_recepcion: Date | null;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  total: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  observacion: string;

  @Column({ type: 'timestamptz', nullable: true })
  fecha_cancelacion: Date;

  @Column({ type: 'integer', nullable: true })
  usuario_cancelacion: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  motivo_cancelacion: string;

  @OneToMany(() => DetalleCompra, (detalle) => detalle.compra)
  detalles: DetalleCompra[];
}
