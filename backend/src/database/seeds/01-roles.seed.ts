import { DataSource } from 'typeorm';
import { Rol } from '../../modules/rol/rol.entity';

export async function seedRoles(dataSource: DataSource): Promise<void> {
  const rolRepo = dataSource.getRepository(Rol);

  const roles = [
    {
      nombre: 'ADMINISTRADOR',
      descripcion: 'Acceso total a gestión, configuración, usuarios, compras y reportes',
    },
    {
      nombre: 'CAJERO',
      descripcion: 'Atención de ventas, punto de venta y operaciones de caja asignada',
    },
  ];

  for (const r of roles) {
    const existe = await rolRepo.findOneBy({ nombre: r.nombre });
    if (!existe) {
      const nuevoRol = rolRepo.create(r);
      await rolRepo.save(nuevoRol);
      console.log(`[Seed Roles] Rol creado: ${r.nombre}`);
    } else {
      console.log(`[Seed Roles] Rol ya existente: ${r.nombre}`);
    }
  }
}
