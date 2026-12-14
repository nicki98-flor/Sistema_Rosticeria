import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

type EventoAcceso = 'LOGIN' | 'LOGOUT' | 'LOGIN_FALLIDO' | 'CUENTA_BLOQUEADA';

@Entity('log_acceso')
export class LogAcceso {
  @PrimaryGeneratedColumn({ name: 'id_log' })
  id_log: number;

  @Column({ name: 'id_usuario', type: 'integer', nullable: true })
  id_usuario: number;

  @Column({ type: 'varchar', length: 150, nullable: true })
  correo_intentado: string;

  @Column({ type: 'varchar', length: 50 })
  evento: EventoAcceso;

  @Column({ type: 'varchar', length: 45, nullable: true })
  direccion_ip: string;

  @Column({ type: 'text', nullable: true })
  navegador: string;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha_evento: Date;
}
