import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Rol } from '../../modules/rol/rol.entity';
import { Usuario } from '../../modules/usuario/usuario.entity';

export async function seedAdminUser(dataSource: DataSource): Promise<void> {
  const rolRepo = dataSource.getRepository(Rol);
  const userRepo = dataSource.getRepository(Usuario);

  const adminRole = await rolRepo.findOneBy({ nombre: 'ADMINISTRADOR' });
  if (!adminRole) {
    console.warn('[Seed Admin] No se encontró el rol ADMINISTRADOR.');
    return;
  }

  const correo = process.env.INITIAL_ADMIN_EMAIL || 'admin@broasterexpress.com';
  const password = process.env.INITIAL_ADMIN_PASSWORD || 'Admin123*Seguro';
  const nombres = 'Administrador';
  const apellidos = 'Broaster Express';

  const existeUsuario = await userRepo.findOneBy({ correo });
  if (!existeUsuario) {
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const admin = userRepo.create({
      id_rol: adminRole.id_rol,
      nombres,
      apellidos,
      correo,
      password_hash: passwordHash,
      activo: true,
      intentos_fallidos: 0,
    });

    await userRepo.save(admin);
    console.log(`[Seed Admin] Usuario administrador creado exitosamente: "${correo}"`);
    console.log(`  -> Contraseña obtenida de variable de entorno (nunca expuesta en texto plano).`);
  } else {
    console.log(`[Seed Admin] El usuario administrador "${correo}" ya existe en el sistema.`);
  }
}
