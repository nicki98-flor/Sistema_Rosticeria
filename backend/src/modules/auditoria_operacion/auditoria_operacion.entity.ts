import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('auditoria_operacion')
export class AuditoriaOperacion {
  @PrimaryGeneratedColumn({ name: 'id_auditoria', type: 'bigint' })
  id_auditoria: string;

  @Column({ name: 'id_usuario', type: 'integer' })
  id_usuario: number;

  @Column({ type: 'varchar', length: 50 })
  entidad: string;

  @Column({ type: 'varchar', length: 60, nullable: true })
  id_registro: string;

  @Column({ type: 'varchar', length: 50 })
  operacion: string;

  @Column({ type: 'jsonb', nullable: true })
  datos_anteriores: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  datos_nuevos: Record<string, any>;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion: string;

  @Column({ type: 'varchar', length: 45, nullable: true })
  direccion_ip: string;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha_evento: Date;
}
