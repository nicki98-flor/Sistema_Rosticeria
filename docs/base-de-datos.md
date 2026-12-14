# Modelo y Diseño de Base de Datos - Broaster Express

## 1. Lineamientos Generales

- **Motor:** PostgreSQL (versión 16+ / 18). Base de datos objetivo: `rosticeria_db`.
- **Estrategia de Migraciones:** TypeORM Migrations en `backend/src/database/migrations/`. La opción `synchronize: false` es obligatoria y permanente en todos los entornos.
- **Tipos Monetarios:** Todo valor económico se define como `numeric(10,2)`. Queda prohibido el uso de punto flotante (`float`, `real`, `double precision`).
- **Tiempos y Zonas Horarias:** Todas las columnas de fecha y hora se almacenan con `timestamptz` (Timestamp with time zone) en formato UTC.
- **Identificadores Únicos:** Claves primarias generadas mediante UUID v4 (`uuid_generate_v4()`) o enteros autonuméricos (`bigserial`) con índices primarios `B-tree`.

---

## 2. Diagrama Entidad-Relación y Tablas

```mermaid
erDiagram
    ROL ||--o{ USUARIO : asigna
    USUARIO ||--o{ LOG_ACCESO : registra
    USUARIO ||--o{ RECUPERACION_PASSWORD : solicita
    USUARIO ||--o{ TURNO_CAJA : abre_o_cierra
    USUARIO ||--o{ VENTA : atiende
    USUARIO ||--o{ COMPRA : registra
    USUARIO ||--o{ AUDITORIA_OPERACION : ejecuta

    CATEGORIA ||--o{ PRODUCTO : clasifica
    PROVEEDOR ||--o{ COMPRA : suministra
    COMPRA ||--|{ DETALLE_COMPRA : contiene
    PRODUCTO ||--o{ DETALLE_COMPRA : adquirido_en

    TURNO_CAJA ||--o{ VENTA : engloba
    TURNO_CAJA ||--o{ MOVIMIENTO_CAJA : registra
    VENTA ||--o{ MOVIMIENTO_CAJA : genera_efectivo
    VENTA ||--|{ DETALLE_VENTA : contiene
    PRODUCTO ||--o{ DETALLE_VENTA : vendido_en

    PRODUCTO ||--o{ MOVIMIENTO_INVENTARIO : registra_kardex
```

---

## 3. Diccionario Detallado de Tablas

### 3.1. Dominio de Seguridad y Usuarios

#### `rol`
Almacena los perfiles del sistema (`ADMINISTRADOR`, `CAJERO`).
- `id`: `uuid` / `serial` (PK)
- `nombre`: `varchar(50)` (NOT NULL, UNIQUE)
- `descripcion`: `varchar(200)` (NULL)
- `created_at`: `timestamptz` (DEFAULT now())
- `updated_at`: `timestamptz` (DEFAULT now())

#### `usuario`
Personal del local con acceso al sistema.
- `id`: `uuid` (PK)
- `rol_id`: FK -> `rol.id` (NOT NULL)
- `nombre_completo`: `varchar(150)` (NOT NULL)
- `username`: `varchar(50)` (NOT NULL, UNIQUE)
- `email`: `varchar(150)` (NULL, UNIQUE)
- `password_hash`: `varchar(255)` (NOT NULL, hash Argon2id o bcrypt)
- `activo`: `boolean` (DEFAULT true)
- `intentos_fallidos`: `integer` (DEFAULT 0)
- `bloqueado_hasta`: `timestamptz` (NULL)
- `created_at`: `timestamptz` (DEFAULT now())
- `updated_at`: `timestamptz` (DEFAULT now())
- `deleted_at`: `timestamptz` (NULL, para eliminación lógica)
- **Índices:** `idx_usuario_username`, `idx_usuario_rol_id`.
- **Restricción:** `CHECK (intentos_fallidos >= 0)`.

#### `recuperacion_password`
Tokens de un solo uso para reestablecimiento de contraseña.
- `id`: `uuid` (PK)
- `usuario_id`: FK -> `usuario.id` (NOT NULL, ON DELETE CASCADE)
- `token_hash`: `varchar(255)` (NOT NULL, hash SHA-256 del token aleatorio)
- `expira_en`: `timestamptz` (NOT NULL)
- `usado`: `boolean` (DEFAULT false)
- `created_at`: `timestamptz` (DEFAULT now())
- **Índice:** `idx_recuperacion_token_hash`.

#### `log_acceso`
Registro de intentos de autenticación exitosos y fallidos.
- `id`: `bigserial` (PK)
- `usuario_id`: FK -> `usuario.id` (NULL si el username no existía)
- `username_intentado`: `varchar(50)` (NOT NULL)
- `exito`: `boolean` (NOT NULL)
- `motivo_fallo`: `varchar(100)` (NULL)
- `ip_origen`: `varchar(45)` (NULL)
- `user_agent`: `varchar(255)` (NULL)
- `created_at`: `timestamptz` (DEFAULT now())
- **Índices:** `idx_log_acceso_fecha` (`created_at`), `idx_log_acceso_usuario`.

---

### 3.2. Dominio de Catálogo e Inventario

#### `categoria`
Clasificación de productos (Pollos, Hamburguesas, Refrescos, Extras, etc.).
- `id`: `uuid` (PK)
- `nombre`: `varchar(100)` (NOT NULL, UNIQUE)
- `descripcion`: `varchar(255)` (NULL)
- `activo`: `boolean` (DEFAULT true)
- `created_at`: `timestamptz` (DEFAULT now())
- `updated_at`: `timestamptz` (DEFAULT now())
- `deleted_at`: `timestamptz` (NULL)

#### `producto`
Ítems del catálogo comercial.
- `id`: `uuid` (PK)
- `categoria_id`: FK -> `categoria.id` (NOT NULL)
- `nombre`: `varchar(150)` (NOT NULL)
- `descripcion`: `varchar(255)` (NULL)
- `precio_venta`: `numeric(10,2)` (NOT NULL)
- `activo`: `boolean` (DEFAULT true)
- `controla_stock`: `boolean` (DEFAULT false, true para gaseosas/insumos empacados)
- `stock_actual`: `numeric(10,2)` (DEFAULT 0.00)
- `stock_minimo`: `numeric(10,2)` (DEFAULT 0.00)
- `created_at`: `timestamptz` (DEFAULT now())
- `updated_at`: `timestamptz` (DEFAULT now())
- `deleted_at`: `timestamptz` (NULL)
- **Restricciones:** `CHECK (precio_venta >= 0)`, `CHECK (stock_minimo >= 0)`.
- **Índices:** `idx_producto_categoria`, `idx_producto_activo`, `idx_producto_nombre`.

#### `proveedor`
Empresas o personas que abastecen insumos a la rosticería.
- `id`: `uuid` (PK)
- `nombre_razon_social`: `varchar(150)` (NOT NULL)
- `nit_ci`: `varchar(30)` (NULL)
- `telefono`: `varchar(30)` (NULL)
- `direccion`: `varchar(200)` (NULL)
- `activo`: `boolean` (DEFAULT true)
- `created_at`: `timestamptz` (DEFAULT now())
- `updated_at`: `timestamptz` (DEFAULT now())
- `deleted_at`: `timestamptz` (NULL)

#### `compra`
Registro de compras de mercadería e insumos.
- `id`: `uuid` (PK)
- `proveedor_id`: FK -> `proveedor.id` (NOT NULL)
- `usuario_id`: FK -> `usuario.id` (NOT NULL)
- `numero_comprobante`: `varchar(50)` (NULL)
- `fecha_compra`: `timestamptz` (DEFAULT now())
- `total`: `numeric(10,2)` (NOT NULL)
- `estado`: `varchar(20)` (DEFAULT 'REGISTRADA', CHECK estado IN ('REGISTRADA', 'ANULADA')))
- `observaciones`: `text` (NULL)
- `created_at`: `timestamptz` (DEFAULT now())
- `updated_at`: `timestamptz` (DEFAULT now())

#### `detalle_compra`
Líneas de la compra de mercadería.
- `id`: `uuid` (PK)
- `compra_id`: FK -> `compra.id` (NOT NULL, ON DELETE CASCADE)
- `producto_id`: FK -> `producto.id` (NOT NULL)
- `cantidad`: `numeric(10,2)` (NOT NULL)
- `precio_unitario`: `numeric(10,2)` (NOT NULL)
- `subtotal`: `numeric(10,2)` (NOT NULL)
- **Restricciones:** `CHECK (cantidad > 0)`, `CHECK (precio_unitario >= 0)`.

#### `movimiento_inventario`
Kardex de existencias de productos e insumos controlados.
- `id`: `bigserial` (PK)
- `producto_id`: FK -> `producto.id` (NOT NULL)
- `usuario_id`: FK -> `usuario.id` (NOT NULL)
- `tipo`: `varchar(30)` (NOT NULL, CHECK tipo IN ('ENTRADA_COMPRA', 'SALIDA_VENTA', 'AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO', 'REVERSION_VENTA', 'REVERSION_COMPRA'))
- `cantidad`: `numeric(10,2)` (NOT NULL)
- `stock_anterior`: `numeric(10,2)` (NOT NULL)
- `stock_posterior`: `numeric(10,2)` (NOT NULL)
- `referencia_tipo`: `varchar(30)` (NULL)
- `referencia_id`: `varchar(60)` (NULL)
- `motivo`: `varchar(255)` (NULL)
- `created_at`: `timestamptz` (DEFAULT now())
- **Índice:** `idx_kardex_producto_fecha` (`producto_id`, `created_at`).

---

### 3.3. Dominio de Ventas y Comprobantes

#### `venta`
Registro de ventas de mostrador.
- `id`: `uuid` (PK)
- `turno_caja_id`: FK -> `turno_caja.id` (NOT NULL)
- `usuario_id`: FK -> `usuario.id` (NOT NULL)
- `codigo_comprobante`: `varchar(30)` (NOT NULL, UNIQUE)
- `fecha_venta`: `timestamptz` (DEFAULT now())
- `metodo_pago`: `varchar(30)` (NOT NULL, CHECK metodo_pago IN ('EFECTIVO', 'QR', 'TRANSFERENCIA', 'TARJETA'))
- `subtotal`: `numeric(10,2)` (NOT NULL)
- `descuento`: `numeric(10,2)` (DEFAULT 0.00)
- `total`: `numeric(10,2)` (NOT NULL)
- `estado`: `varchar(20)` (DEFAULT 'COMPLETADA', CHECK estado IN ('COMPLETADA', 'ANULADA')))
- `motivo_anulacion`: `varchar(255)` (NULL)
- `idempotency_key`: `varchar(64)` (NULL, UNIQUE)
- `created_at`: `timestamptz` (DEFAULT now())
- `updated_at`: `timestamptz` (DEFAULT now())
- **Restricciones:** `CHECK (total >= 0)`, `CHECK (descuento >= 0)`.
- **Índices:** `idx_venta_fecha` (`fecha_venta`), `idx_venta_turno` (`turno_caja_id`), `idx_venta_idempotency` (`idempotency_key`).

#### `detalle_venta`
Productos incluidos en cada venta.
- `id`: `uuid` (PK)
- `venta_id`: FK -> `venta.id` (NOT NULL, ON DELETE CASCADE)
- `producto_id`: FK -> `producto.id` (NOT NULL)
- `nombre_historico`: `varchar(150)` (NOT NULL)
- `cantidad`: `integer` (NOT NULL)
- `precio_unitario`: `numeric(10,2)` (NOT NULL)
- `subtotal`: `numeric(10,2)` (NOT NULL)
- **Restricciones:** `CHECK (cantidad > 0)`, `CHECK (precio_unitario >= 0)`.

---

### 3.4. Dominio de Caja

#### `turno_caja`
Control del turno de apertura y cierre de caja.
- `id`: `uuid` (PK)
- `usuario_apertura_id`: FK -> `usuario.id` (NOT NULL)
- `usuario_cierre_id`: FK -> `usuario.id` (NULL)
- `fecha_apertura`: `timestamptz` (DEFAULT now())
- `fecha_cierre`: `timestamptz` (NULL)
- `monto_inicial`: `numeric(10,2)` (NOT NULL)
- `monto_esperado_efectivo`: `numeric(10,2)` (DEFAULT 0.00)
- `monto_contado_efectivo`: `numeric(10,2)` (NULL)
- `diferencia`: `numeric(10,2)` (NULL)
- `total_ventas_qr`: `numeric(10,2)` (DEFAULT 0.00)
- `total_ventas_transferencia`: `numeric(10,2)` (DEFAULT 0.00)
- `total_ventas_tarjeta`: `numeric(10,2)` (DEFAULT 0.00)
- `estado`: `varchar(20)` (DEFAULT 'ABIERTA', CHECK estado IN ('ABIERTA', 'CERRADA')))
- `observaciones`: `text` (NULL)
- `created_at`: `timestamptz` (DEFAULT now())
- `updated_at`: `timestamptz` (DEFAULT now())
- **Restricción de Negocio:** Solo un turno de caja en estado `ABIERTA` al mismo tiempo en el sistema.
- **Índice:** `idx_turno_caja_estado` (`estado`).

#### `movimiento_caja`
Entradas y salidas de efectivo físico en el turno.
- `id`: `bigserial` (PK)
- `turno_caja_id`: FK -> `turno_caja.id` (NOT NULL)
- `usuario_id`: FK -> `usuario.id` (NOT NULL)
- `tipo`: `varchar(20)` (NOT NULL, CHECK tipo IN ('INGRESO', 'EGRESO', 'VENTA_EFECTIVO', 'ANULACION_VENTA'))
- `monto`: `numeric(10,2)` (NOT NULL)
- `concepto`: `varchar(255)` (NOT NULL)
- `venta_id`: FK -> `venta.id` (NULL)
- `created_at`: `timestamptz` (DEFAULT now())
- **Restricción:** `CHECK (monto > 0)`.

---

### 3.5. Dominio de Auditoría

#### `auditoria_operacion`
Bitácora de seguridad y trazabilidad operacional.
- `id`: `bigserial` (PK)
- `usuario_id`: FK -> `usuario.id` (NULL si fue del sistema)
- `accion`: `varchar(50)` (NOT NULL, p. ej. 'CREAR_PRODUCTO', 'ANULAR_VENTA', 'CERRAR_CAJA')
- `entidad`: `varchar(50)` (NOT NULL)
- `entidad_id`: `varchar(60)` (NOT NULL)
- `datos_anteriores`: `jsonb` (NULL)
- `datos_nuevos`: `jsonb` (NULL)
- `ip_origen`: `varchar(45)` (NULL)
- `user_agent`: `varchar(255)` (NULL)
- `created_at`: `timestamptz` (DEFAULT now())
- **Regla de oro:** Nunca registrar contraseñas, hashes ni tokens.
- **Índices:** `idx_auditoria_entidad` (`entidad`, `entidad_id`), `idx_auditoria_fecha` (`created_at`).

---

## 4. Catálogo Comercial Broaster Express (Datos Oficiales de Semilla)

### Categoría: Porción Simple (Precio fijo: Bs 17.00 cada una)
12 productos independientes por combinación de presa y acompañamiento:
1. Pierna con arroz y papas (Bs 17.00)
2. Pierna con fideo y papas (Bs 17.00)
3. Pierna mixto (arroz y fideo) con papas (Bs 17.00)
4. Pecho con arroz y papas (Bs 17.00)
5. Pecho con fideo y papas (Bs 17.00)
6. Pecho mixto (arroz y fideo) con papas (Bs 17.00)
7. Ala con arroz y papas (Bs 17.00)
8. Ala con fideo y papas (Bs 17.00)
9. Ala mixto (arroz y fideo) con papas (Bs 17.00)
10. Entrepierna con arroz y papas (Bs 17.00)
11. Entrepierna con fideo y papas (Bs 17.00)
12. Entrepierna mixto (arroz y fideo) con papas (Bs 17.00)

### Categoría: Porción Doble
13. Porción Doble (Ala o Pecho + Pierna o Entrepierna con papas y guarnición) (Bs 30.00)
14. Porción Doble (Pierna y Entrepierna con arroz, fideo o mixto y papas) (Bs 28.00)

### Categoría: Platos y Comidas Rápidas
15. Hamburguesa simple (Bs 10.00)
16. Hamburguesa con papas (Bs 15.00)
17. Salchicha con arroz (Bs 15.00)
18. Porción de papa (Bs 7.00)
19. Porción de salchicha (Bs 7.00)
20. Milanesa de pollo (Bs 15.00)
21. Pancho (Bs 14.00)

### Categoría: Refrescos y Bebidas
22. Coca-Cola personal (Bs 3.00)
23. Cascada personal (Bs 2.50)
24. Coca-Cola popular (Bs 7.00)
25. Cascada popular (Bs 6.00)

---

## 5. Supuestos Pendientes de Confirmación con el Propietario

1. **Selección interactiva de presas en Porción Doble (Bs 30):** En esta etapa se registra como un ítem de catálogo con precio exacto; a futuro, se evaluará si el POS requiere un selector dinámico de combinaciones de presas.
2. **Descarga de Insumos Crudos (Recetas):** No se descuentan pollos enteros, papas crudas ni arroz por porción vendida para evitar descuadres de inventario, dado que aún no existen fichas técnicas ni mermas estandarizadas.
3. **Control de Stock en Bebidas:** Las bebidas y refrescos sí cuentan con `controla_stock = true` para llevar conteo exacto de botellas físicas.
