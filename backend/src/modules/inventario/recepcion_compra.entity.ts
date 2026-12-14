import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Compra } from '../compra/compra.entity';
import { Usuario } from '../usuario/usuario.entity';
import { DetalleRecepcionCompra } from './detalle_recepcion_compra.entity';

@Entity('recepcion_compra')
export class RecepcionCompra {
  @PrimaryGeneratedColumn({ name: 'id_recepcion' })
  id_recepcion: number;

  @Column({ name: 'id_compra', type: 'integer' })
  id_compra: number;

  @ManyToOne(() => Compra, { nullable: false })
  @JoinColumn({ name: 'id_compra' })
  compra: Compra;

  @Column({ name: 'id_usuario', type: 'integer' })
  id_usuario: number;

  @ManyToOne(() => Usuario, { nullable: false })
  @JoinColumn({ name: 'id_usuario' })
  usuario: Usuario;

  @Column({ name: 'clave_idempotencia', type: 'varchar', length: 80, unique: true })
  clave_idempotencia: string;

  @CreateDateColumn({ name: 'fecha_recepcion', type: 'timestamptz' })
  fecha_recepcion: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  observacion: string | null;

  @OneToMany(() => DetalleRecepcionCompra, (detail) => detail.recepcion)
  detalles: DetalleRecepcionCompra[];
}
