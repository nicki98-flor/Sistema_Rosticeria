import { MigrationInterface, QueryRunner } from 'typeorm';

export class CashMovementPaymentMethod1795090000000 implements MigrationInterface {
  name = 'CashMovementPaymentMethod1795090000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "movimiento_caja"
      ADD COLUMN IF NOT EXISTS "metodo_pago" varchar(16) NOT NULL DEFAULT 'EFECTIVO'
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_movimiento_caja_metodo_pago') THEN
          ALTER TABLE "movimiento_caja"
          ADD CONSTRAINT "ck_movimiento_caja_metodo_pago" CHECK ("metodo_pago" IN ('EFECTIVO', 'QR'));
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "movimiento_caja" DROP CONSTRAINT IF EXISTS "ck_movimiento_caja_metodo_pago"`);
    await queryRunner.query(`ALTER TABLE "movimiento_caja" DROP COLUMN IF EXISTS "metodo_pago"`);
  }
}
