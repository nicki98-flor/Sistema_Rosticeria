import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('recuperacion_password')
export class RecuperacionPassword {
  @PrimaryGeneratedColumn({ name: 'id_recuperacion' })
  id_recuperacion: number;

  @Column({ name: 'id_usuario', type: 'integer' })
  id_usuario: number;

  @Column({ type: 'varchar', length: 255 })
  token_hash: string;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha_creacion: Date;

  @Column({ type: 'timestamptz' })
  fecha_expiracion: Date;

  @Column({ type: 'timestamptz', nullable: true })
  fecha_uso: Date;
}
