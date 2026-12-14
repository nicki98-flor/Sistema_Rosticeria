import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1710000000000 implements MigrationInterface {
  name = 'InitialSchema1710000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // This historical UUID schema predates the current integer-key entities.
    // On an already provisioned integer schema, stamp this baseline without
    // replaying legacy DDL (which would reference columns such as username).
    const integerSchema = await queryRunner.query(`
      SELECT count(*)::int AS count
      FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND (table_name, column_name, data_type) IN (
          ('producto', 'id_producto', 'integer'),
          ('compra', 'id_compra', 'integer'),
          ('detalle_compra', 'id_detalle_compra', 'integer'),
          ('movimiento_inventario', 'id_movimiento', 'integer'),
          ('usuario', 'id_usuario', 'integer')
        )
    `);
    const currentKeyCount = Number(integerSchema[0]?.count ?? 0);
    if (currentKeyCount === 5) return;
    if (currentKeyCount > 0) {
      throw new Error('Refusing to apply the legacy UUID schema to a partially migrated integer-key database. No schema was changed.');
    }

    // 0. Extensión UUID
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);

    // 1. Tabla ROL
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "rol" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "nombre" varchar(50) NOT NULL,
        "descripcion" varchar(200),
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "pk_rol" PRIMARY KEY ("id"),
        CONSTRAINT "uq_rol_nombre" UNIQUE ("nombre")
      );
    `);

    // 2. Tabla USUARIO
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "usuario" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "rol_id" uuid NOT NULL,
        "nombre_completo" varchar(150) NOT NULL,
        "username" varchar(50) NOT NULL,
        "email" varchar(150),
        "password_hash" varchar(255) NOT NULL,
        "activo" boolean NOT NULL DEFAULT true,
        "intentos_fallidos" integer NOT NULL DEFAULT 0,
        "bloqueado_hasta" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "deleted_at" timestamptz,
        CONSTRAINT "pk_usuario" PRIMARY KEY ("id"),
        CONSTRAINT "uq_usuario_username" UNIQUE ("username"),
        CONSTRAINT "uq_usuario_email" UNIQUE ("email"),
        CONSTRAINT "chk_usuario_intentos" CHECK ("intentos_fallidos" >= 0),
        CONSTRAINT "fk_usuario_rol" FOREIGN KEY ("rol_id") REFERENCES "rol"("id") ON UPDATE CASCADE ON DELETE RESTRICT
      );
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_usuario_username" ON "usuario" ("username");`);

    // 3. Tabla LOG_ACCESO
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "log_acceso" (
        "id" BIGSERIAL NOT NULL,
        "usuario_id" uuid,
        "username_intentado" varchar(50) NOT NULL,
        "exito" boolean NOT NULL,
        "motivo_fallo" varchar(100),
        "ip_origen" varchar(45),
        "user_agent" varchar(255),
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "pk_log_acceso" PRIMARY KEY ("id"),
        CONSTRAINT "fk_log_acceso_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON UPDATE CASCADE ON DELETE SET NULL
      );
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_log_acceso_fecha" ON "log_acceso" ("created_at");`);

    // 4. Tabla RECUPERACION_PASSWORD
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "recuperacion_password" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "usuario_id" uuid NOT NULL,
        "token_hash" varchar(255) NOT NULL,
        "expira_en" timestamptz NOT NULL,
        "usado" boolean NOT NULL DEFAULT false,
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "pk_recuperacion_password" PRIMARY KEY ("id"),
        CONSTRAINT "fk_recuperacion_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON UPDATE CASCADE ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_recuperacion_token_hash" ON "recuperacion_password" ("token_hash");`);

    // 5. Tabla CATEGORIA
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "categoria" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "nombre" varchar(100) NOT NULL,
        "descripcion" varchar(255),
        "activo" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "deleted_at" timestamptz,
        CONSTRAINT "pk_categoria" PRIMARY KEY ("id"),
        CONSTRAINT "uq_categoria_nombre" UNIQUE ("nombre")
      );
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_categoria_nombre" ON "categoria" ("nombre");`);

    // 6. Tabla PRODUCTO
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "producto" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "categoria_id" uuid NOT NULL,
        "nombre" varchar(150) NOT NULL,
        "descripcion" varchar(255),
        "precio_venta" numeric(10,2) NOT NULL,
        "activo" boolean NOT NULL DEFAULT true,
        "controla_stock" boolean NOT NULL DEFAULT false,
        "stock_actual" numeric(10,2) NOT NULL DEFAULT 0.00,
        "stock_minimo" numeric(10,2) NOT NULL DEFAULT 0.00,
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "deleted_at" timestamptz,
        CONSTRAINT "pk_producto" PRIMARY KEY ("id"),
        CONSTRAINT "chk_producto_precio" CHECK ("precio_venta" >= 0),
        CONSTRAINT "chk_producto_stock_min" CHECK ("stock_minimo" >= 0),
        CONSTRAINT "fk_producto_categoria" FOREIGN KEY ("categoria_id") REFERENCES "categoria"("id") ON UPDATE CASCADE ON DELETE RESTRICT
      );
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_producto_nombre" ON "producto" ("nombre");`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_producto_activo" ON "producto" ("activo");`);

    // 7. Tabla PROVEEDOR
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "proveedor" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "nombre_razon_social" varchar(150) NOT NULL,
        "nit_ci" varchar(30),
        "telefono" varchar(30),
        "direccion" varchar(200),
        "activo" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "deleted_at" timestamptz,
        CONSTRAINT "pk_proveedor" PRIMARY KEY ("id")
      );
    `);

    // 8. Tabla COMPRA
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "compra" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "proveedor_id" uuid NOT NULL,
        "usuario_id" uuid NOT NULL,
        "numero_comprobante" varchar(50),
        "fecha_compra" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "total" numeric(10,2) NOT NULL,
        "estado" varchar(20) NOT NULL DEFAULT 'REGISTRADA',
        "observaciones" text,
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "pk_compra" PRIMARY KEY ("id"),
        CONSTRAINT "chk_compra_total" CHECK ("total" >= 0),
        CONSTRAINT "chk_compra_estado" CHECK ("estado" IN ('REGISTRADA', 'ANULADA')),
        CONSTRAINT "fk_compra_proveedor" FOREIGN KEY ("proveedor_id") REFERENCES "proveedor"("id") ON UPDATE CASCADE ON DELETE RESTRICT,
        CONSTRAINT "fk_compra_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON UPDATE CASCADE ON DELETE RESTRICT
      );
    `);

    // 9. Tabla DETALLE_COMPRA
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "detalle_compra" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "compra_id" uuid NOT NULL,
        "producto_id" uuid NOT NULL,
        "cantidad" numeric(10,2) NOT NULL,
        "precio_unitario" numeric(10,2) NOT NULL,
        "subtotal" numeric(10,2) NOT NULL,
        CONSTRAINT "pk_detalle_compra" PRIMARY KEY ("id"),
        CONSTRAINT "chk_detalle_compra_cantidad" CHECK ("cantidad" > 0),
        CONSTRAINT "chk_detalle_compra_precio" CHECK ("precio_unitario" >= 0),
        CONSTRAINT "chk_detalle_compra_subtotal" CHECK ("subtotal" >= 0),
        CONSTRAINT "fk_detalle_compra_compra" FOREIGN KEY ("compra_id") REFERENCES "compra"("id") ON UPDATE CASCADE ON DELETE CASCADE,
        CONSTRAINT "fk_detalle_compra_producto" FOREIGN KEY ("producto_id") REFERENCES "producto"("id") ON UPDATE CASCADE ON DELETE RESTRICT
      );
    `);

    // 10. Tabla MOVIMIENTO_INVENTARIO
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "movimiento_inventario" (
        "id" BIGSERIAL NOT NULL,
        "producto_id" uuid NOT NULL,
        "usuario_id" uuid NOT NULL,
        "tipo" varchar(30) NOT NULL,
        "cantidad" numeric(10,2) NOT NULL,
        "stock_anterior" numeric(10,2) NOT NULL,
        "stock_posterior" numeric(10,2) NOT NULL,
        "referencia_tipo" varchar(30),
        "referencia_id" varchar(60),
        "motivo" varchar(255),
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "pk_movimiento_inventario" PRIMARY KEY ("id"),
        CONSTRAINT "chk_mov_inv_tipo" CHECK ("tipo" IN ('ENTRADA_COMPRA', 'SALIDA_VENTA', 'AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO', 'REVERSION_VENTA', 'REVERSION_COMPRA')),
        CONSTRAINT "fk_mov_inv_producto" FOREIGN KEY ("producto_id") REFERENCES "producto"("id") ON UPDATE CASCADE ON DELETE RESTRICT,
        CONSTRAINT "fk_mov_inv_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON UPDATE CASCADE ON DELETE RESTRICT
      );
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_kardex_producto_fecha" ON "movimiento_inventario" ("producto_id", "created_at");`);

    // 11. Tabla TURNO_CAJA
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "turno_caja" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "usuario_apertura_id" uuid NOT NULL,
        "usuario_cierre_id" uuid,
        "fecha_apertura" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "fecha_cierre" timestamptz,
        "monto_inicial" numeric(10,2) NOT NULL,
        "monto_esperado_efectivo" numeric(10,2) NOT NULL DEFAULT 0.00,
        "monto_contado_efectivo" numeric(10,2),
        "diferencia" numeric(10,2),
        "total_ventas_qr" numeric(10,2) NOT NULL DEFAULT 0.00,
        "total_ventas_transferencia" numeric(10,2) NOT NULL DEFAULT 0.00,
        "total_ventas_tarjeta" numeric(10,2) NOT NULL DEFAULT 0.00,
        "estado" varchar(20) NOT NULL DEFAULT 'ABIERTA',
        "observaciones" text,
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "pk_turno_caja" PRIMARY KEY ("id"),
        CONSTRAINT "chk_turno_caja_monto_ini" CHECK ("monto_inicial" >= 0),
        CONSTRAINT "chk_turno_caja_estado" CHECK ("estado" IN ('ABIERTA', 'CERRADA')),
        CONSTRAINT "fk_turno_caja_apertura" FOREIGN KEY ("usuario_apertura_id") REFERENCES "usuario"("id") ON UPDATE CASCADE ON DELETE RESTRICT,
        CONSTRAINT "fk_turno_caja_cierre" FOREIGN KEY ("usuario_cierre_id") REFERENCES "usuario"("id") ON UPDATE CASCADE ON DELETE RESTRICT
      );
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_turno_caja_estado" ON "turno_caja" ("estado");`);

    // 12. Tabla VENTA
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "venta" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "turno_caja_id" uuid NOT NULL,
        "usuario_id" uuid NOT NULL,
        "codigo_comprobante" varchar(30) NOT NULL,
        "fecha_venta" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "metodo_pago" varchar(30) NOT NULL,
        "subtotal" numeric(10,2) NOT NULL,
        "descuento" numeric(10,2) NOT NULL DEFAULT 0.00,
        "total" numeric(10,2) NOT NULL,
        "estado" varchar(20) NOT NULL DEFAULT 'COMPLETADA',
        "motivo_anulacion" varchar(255),
        "idempotency_key" varchar(64),
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "pk_venta" PRIMARY KEY ("id"),
        CONSTRAINT "uq_venta_comprobante" UNIQUE ("codigo_comprobante"),
        CONSTRAINT "uq_venta_idempotency" UNIQUE ("idempotency_key"),
        CONSTRAINT "chk_venta_total" CHECK ("total" >= 0),
        CONSTRAINT "chk_venta_descuento" CHECK ("descuento" >= 0),
        CONSTRAINT "chk_venta_metodo" CHECK ("metodo_pago" IN ('EFECTIVO', 'QR', 'TRANSFERENCIA', 'TARJETA')),
        CONSTRAINT "chk_venta_estado" CHECK ("estado" IN ('COMPLETADA', 'ANULADA')),
        CONSTRAINT "fk_venta_turno" FOREIGN KEY ("turno_caja_id") REFERENCES "turno_caja"("id") ON UPDATE CASCADE ON DELETE RESTRICT,
        CONSTRAINT "fk_venta_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON UPDATE CASCADE ON DELETE RESTRICT
      );
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_venta_fecha" ON "venta" ("fecha_venta");`);

    // 13. Tabla DETALLE_VENTA
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "detalle_venta" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "venta_id" uuid NOT NULL,
        "producto_id" uuid NOT NULL,
        "nombre_historico" varchar(150) NOT NULL,
        "cantidad" integer NOT NULL,
        "precio_unitario" numeric(10,2) NOT NULL,
        "subtotal" numeric(10,2) NOT NULL,
        CONSTRAINT "pk_detalle_venta" PRIMARY KEY ("id"),
        CONSTRAINT "chk_detalle_venta_cantidad" CHECK ("cantidad" > 0),
        CONSTRAINT "chk_detalle_venta_precio" CHECK ("precio_unitario" >= 0),
        CONSTRAINT "chk_detalle_venta_subtotal" CHECK ("subtotal" >= 0),
        CONSTRAINT "fk_detalle_venta_venta" FOREIGN KEY ("venta_id") REFERENCES "venta"("id") ON UPDATE CASCADE ON DELETE CASCADE,
        CONSTRAINT "fk_detalle_venta_producto" FOREIGN KEY ("producto_id") REFERENCES "producto"("id") ON UPDATE CASCADE ON DELETE RESTRICT
      );
    `);

    // 14. Tabla MOVIMIENTO_CAJA
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "movimiento_caja" (
        "id" BIGSERIAL NOT NULL,
        "turno_caja_id" uuid NOT NULL,
        "usuario_id" uuid NOT NULL,
        "tipo" varchar(20) NOT NULL,
        "monto" numeric(10,2) NOT NULL,
        "concepto" varchar(255) NOT NULL,
        "venta_id" uuid,
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "pk_movimiento_caja" PRIMARY KEY ("id"),
        CONSTRAINT "chk_mov_caja_monto" CHECK ("monto" > 0),
        CONSTRAINT "chk_mov_caja_tipo" CHECK ("tipo" IN ('INGRESO', 'EGRESO', 'VENTA_EFECTIVO', 'ANULACION_VENTA')),
        CONSTRAINT "fk_mov_caja_turno" FOREIGN KEY ("turno_caja_id") REFERENCES "turno_caja"("id") ON UPDATE CASCADE ON DELETE CASCADE,
        CONSTRAINT "fk_mov_caja_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON UPDATE CASCADE ON DELETE RESTRICT,
        CONSTRAINT "fk_mov_caja_venta" FOREIGN KEY ("venta_id") REFERENCES "venta"("id") ON UPDATE CASCADE ON DELETE SET NULL
      );
    `);

    // 15. Tabla AUDITORIA_OPERACION
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "auditoria_operacion" (
        "id" BIGSERIAL NOT NULL,
        "usuario_id" uuid,
        "accion" varchar(50) NOT NULL,
        "entidad" varchar(50) NOT NULL,
        "entidad_id" varchar(60) NOT NULL,
        "datos_anteriores" jsonb,
        "datos_nuevos" jsonb,
        "ip_origen" varchar(45),
        "user_agent" varchar(255),
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "pk_auditoria_operacion" PRIMARY KEY ("id"),
        CONSTRAINT "fk_auditoria_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON UPDATE CASCADE ON DELETE SET NULL
      );
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_auditoria_fecha" ON "auditoria_operacion" ("created_at");`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "auditoria_operacion" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "movimiento_caja" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "detalle_venta" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "venta" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "turno_caja" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "movimiento_inventario" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "detalle_compra" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "compra" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "proveedor" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "producto" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "categoria" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "recuperacion_password" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "log_acceso" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "usuario" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rol" CASCADE;`);
  }
}
