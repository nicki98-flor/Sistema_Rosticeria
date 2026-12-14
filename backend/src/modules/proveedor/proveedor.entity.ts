import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('proveedor')
export class Proveedor {
  @PrimaryGeneratedColumn({ name: 'id_proveedor' })
  id_proveedor: number;

  @Column({ type: 'varchar', length: 150 })
  nombre: string;

  @Column({ type: 'varchar', length: 30, nullable: true, select: false })
  telefono: string;

  @Column({ type: 'varchar', length: 150, nullable: true, select: false })
  correo: string;

  @Column({ type: 'varchar', length: 250, nullable: true })
  direccion: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  nit: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  contacto: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  observacion: string | null;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
