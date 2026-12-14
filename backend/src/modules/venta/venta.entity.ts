import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Usuario } from '../usuario/usuario.entity';
import { TurnoCaja } from '../turno_caja/turno_caja.entity';
import { DetalleVenta } from '../detalle_venta/detalle_venta.entity';

@Entity('venta')
export class Venta {
  @PrimaryGeneratedColumn({ name: 'id_venta' })
  id_venta: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  numero_comprobante: string;

  @Column({ name: 'id_usuario', type: 'integer' })
  id_usuario: number;

  @ManyToOne(() => Usuario)
  @JoinColumn({ name: 'id_usuario' })
  usuario: Usuario;

  @Column({ name: 'id_turno_caja', type: 'integer' })
  id_turno_caja: number;

  @ManyToOne(() => TurnoCaja)
  @JoinColumn({ name: 'id_turno_caja' })
  turno_caja: TurnoCaja;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha_venta: Date;

  @Column({ type: 'varchar', length: 30 })
  metodo_pago: string;

  @Column({ type: 'varchar', length: 30, default: 'PAGADO' })
  estado_pago: string;

  @Column({ type: 'varchar', length: 30, default: 'REGISTRADA' })
  estado_venta: string;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  subtotal: number;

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

  @OneToMany(() => DetalleVenta, (detalle) => detalle.venta)
  detalles: DetalleVenta[];
}
