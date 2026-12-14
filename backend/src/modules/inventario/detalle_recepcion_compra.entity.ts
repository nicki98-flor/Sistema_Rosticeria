import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { DetalleCompra } from '../detalle_compra/detalle_compra.entity';
import { RecepcionCompra } from './recepcion_compra.entity';

@Entity('detalle_recepcion_compra')
export class DetalleRecepcionCompra {
  @PrimaryGeneratedColumn({ name: 'id_detalle_recepcion' })
  id_detalle_recepcion: number;

  @Column({ name: 'id_recepcion', type: 'integer' })
  id_recepcion: number;

  @ManyToOne(() => RecepcionCompra, (receipt) => receipt.detalles, { nullable: false })
  @JoinColumn({ name: 'id_recepcion' })
  recepcion: RecepcionCompra;

  @Column({ name: 'id_detalle_compra', type: 'integer' })
  id_detalle_compra: number;

  @ManyToOne(() => DetalleCompra, { nullable: false })
  @JoinColumn({ name: 'id_detalle_compra' })
  detalle_compra: DetalleCompra;

  @Column({ type: 'numeric', precision: 10, scale: 3 })
  cantidad: number;

  @Column({ type: 'varchar', length: 32 })
  unidad_medida: string;
}
