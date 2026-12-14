import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Usuario } from '../usuario/usuario.entity';
import { MovimientoCaja } from '../movimiento_caja/movimiento_caja.entity';

@Entity('turno_caja')
export class TurnoCaja {
  @PrimaryGeneratedColumn({ name: 'id_turno_caja' })
  id_turno_caja: number;

  @Column({ name: 'id_usuario_apertura', type: 'integer' })
  id_usuario_apertura: number;

  @ManyToOne(() => Usuario)
  @JoinColumn({ name: 'id_usuario_apertura' })
  usuario_apertura: Usuario;

  @Column({ name: 'id_usuario_cierre', type: 'integer', nullable: true })
  id_usuario_cierre: number;

  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: 'id_usuario_cierre' })
  usuario_cierre: Usuario;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha_apertura: Date;

  @Column({ type: 'timestamptz', nullable: true })
  fecha_cierre: Date;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  monto_inicial: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  monto_esperado: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  monto_contado: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  diferencia: number;

  @Column({ type: 'varchar', length: 20, default: 'ABIERTA' })
  estado: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  observacion_apertura: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  observacion_cierre: string;

  @OneToMany(() => MovimientoCaja, (mov) => mov.turno_caja)
  movimientos: MovimientoCaja[];
}
