import { MigrationInterface, QueryRunner } from 'typeorm';

export class OptionalLegacyUsername1795110000000 implements MigrationInterface {
  name = 'OptionalLegacyUsername1795110000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasColumn('usuario', 'nombre_usuario')) {
      await queryRunner.query('ALTER TABLE "usuario" ALTER COLUMN "nombre_usuario" DROP NOT NULL');
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasColumn('usuario', 'nombre_usuario')) {
      await queryRunner.query('ALTER TABLE "usuario" ALTER COLUMN "nombre_usuario" SET NOT NULL');
    }
  }
}
