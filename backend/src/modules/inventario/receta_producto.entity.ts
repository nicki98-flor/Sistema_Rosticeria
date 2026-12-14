import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Producto } from '../producto/producto.entity';
import { Usuario } from '../usuario/usuario.entity';
import { DetalleReceta } from './detalle_receta.entity';

@Entity('receta_producto')
export class RecetaProducto {
  @PrimaryGeneratedColumn({ name: 'id_receta' })
  id_receta: number;

  @Column({ name: 'id_producto', type: 'integer' })
  id_producto: number;

  @ManyToOne(() => Producto, { nullable: false })
  @JoinColumn({ name: 'id_producto' })
  producto: Producto;

  @Column({ type: 'integer' })
  version: number;

  @Column({ type: 'boolean', default: true })
  activa: boolean;

  @Column({ name: 'id_usuario', type: 'integer' })
  id_usuario: number;

  @ManyToOne(() => Usuario, { nullable: false })
  @JoinColumn({ name: 'id_usuario' })
  usuario: Usuario;

  @CreateDateColumn({ name: 'fecha_creacion', type: 'timestamptz' })
  fecha_creacion: Date;

  @OneToMany(() => DetalleReceta, (detail) => detail.receta, { cascade: false })
  detalles: DetalleReceta[];
}
