import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { TurnoCaja } from '../turno_caja/turno_caja.entity';
import { Usuario } from '../usuario/usuario.entity';

@Entity('movimiento_caja')
export class MovimientoCaja {
  @PrimaryGeneratedColumn({ name: 'id_movimiento_caja' })
  id_movimiento_caja: number;

  @Column({ name: 'id_turno_caja', type: 'integer' })
  id_turno_caja: number;

  @ManyToOne(() => TurnoCaja, (turno) => turno.movimientos)
  @JoinColumn({ name: 'id_turno_caja' })
  turno_caja: TurnoCaja;

  @Column({ name: 'id_usuario', type: 'integer' })
  id_usuario: number;

  @ManyToOne(() => Usuario)
  @JoinColumn({ name: 'id_usuario' })
  usuario: Usuario;

  @Column({ name: 'id_venta', type: 'integer', nullable: true })
  id_venta: number;

  @Column({ type: 'varchar', length: 30 })
  tipo_movimiento: string;

  @Column({ type: 'varchar', length: 16, default: 'EFECTIVO' })
  metodo_pago: 'EFECTIVO' | 'QR';

  @Column({ type: 'varchar', length: 255 })
  concepto: string;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  monto: number;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha_movimiento: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  observacion: string;
}
