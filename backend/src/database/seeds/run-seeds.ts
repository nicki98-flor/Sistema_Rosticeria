import AppDataSource from '../data-source';
import { seedRoles } from './01-roles.seed';
import { seedCategoriesAndProducts } from './02-categories-and-products.seed';
import { seedAdminUser } from './03-admin-user.seed';

async function runSeeds() {
  console.log('--- [SEEDS] Iniciando ejecución de semillas para Broaster Express ---');
  try {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
      console.log('Conexión con PostgreSQL establecida correctamente.');
    }

    // Si la base de datos es nueva y está vacía (por ejemplo en Render/Docker/K8s),
    // inicializamos el esquema de tablas exacto a partir de las entidades TypeORM.
    const tableCheck = await AppDataSource.query(
      `SELECT to_regclass('public.usuario') AS usuario_table`,
    );
    if (!tableCheck[0]?.usuario_table) {
      console.log('Base de datos vacía detectada: creando tablas iniciales desde entidades...');
      await AppDataSource.synchronize();
      console.log('Tablas iniciales creadas correctamente.');
    }

    // 1. Roles del sistema
    await seedRoles(AppDataSource);

    // 2. Catálogo oficial de Broaster Express
    await seedCategoriesAndProducts(AppDataSource);

    // 3. Usuario Administrador inicial
    await seedAdminUser(AppDataSource);

    console.log('--- [SEEDS] Todas las semillas se ejecutaron con éxito (idempotencia verificada) ---');
  } catch (error) {
    console.error('Error durante la ejecución de los seeds:', error);
    process.exit(1);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

runSeeds();
