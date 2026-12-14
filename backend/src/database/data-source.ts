import { DataSource, DataSourceOptions } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

import { Rol } from '../modules/rol/rol.entity';
import { Usuario } from '../modules/usuario/usuario.entity';
import { LogAcceso } from '../modules/log_acceso/log_acceso.entity';
import { RecuperacionPassword } from '../modules/recuperacion_password/recuperacion_password.entity';
import { Categoria } from '../modules/categoria/categoria.entity';
import { Producto } from '../modules/producto/producto.entity';
import { Proveedor } from '../modules/proveedor/proveedor.entity';
import { Compra } from '../modules/compra/compra.entity';
import { DetalleCompra } from '../modules/detalle_compra/detalle_compra.entity';
import { MovimientoInventario } from '../modules/movimiento_inventario/movimiento_inventario.entity';
import { TurnoCaja } from '../modules/turno_caja/turno_caja.entity';
import { MovimientoCaja } from '../modules/movimiento_caja/movimiento_caja.entity';
import { Venta } from '../modules/venta/venta.entity';
import { DetalleVenta } from '../modules/detalle_venta/detalle_venta.entity';
import { AuditoriaOperacion } from '../modules/auditoria_operacion/auditoria_operacion.entity';
import { RecetaProducto } from '../modules/inventario/receta_producto.entity';
import { DetalleReceta } from '../modules/inventario/detalle_receta.entity';
import { RecepcionCompra } from '../modules/inventario/recepcion_compra.entity';
import { DetalleRecepcionCompra } from '../modules/inventario/detalle_recepcion_compra.entity';

// Cargar variables de entorno desde la raíz del proyecto o desde la carpeta backend
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config(); // Fallback si existe .env en backend

const databaseUrl = process.env.DATABASE_URL?.trim();
const useSsl =
  process.env.DB_SSL === 'true' ||
  (Boolean(databaseUrl) && process.env.DB_SSL !== 'false');

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  ...(databaseUrl
    ? { url: databaseUrl }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        username: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        database: process.env.DB_NAME || 'rosticeria_db',
      }),
  ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  synchronize: false, // OBLIGATORIO: siempre en false según requerimientos
  logging: process.env.NODE_ENV === 'development',
  entities: [
    Rol,
    Usuario,
    LogAcceso,
    RecuperacionPassword,
    Categoria,
    Producto,
    Proveedor,
    Compra,
    DetalleCompra,
    MovimientoInventario,
    TurnoCaja,
    MovimientoCaja,
    Venta,
    DetalleVenta,
    AuditoriaOperacion,
    RecetaProducto,
    DetalleReceta,
    RecepcionCompra,
    DetalleRecepcionCompra,
  ],
  migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
};

const AppDataSource = new DataSource(dataSourceOptions);
export default AppDataSource;
