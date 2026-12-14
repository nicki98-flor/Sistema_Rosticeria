import { DataSource } from 'typeorm';
import { Categoria } from '../../modules/categoria/categoria.entity';
import { Producto } from '../../modules/producto/producto.entity';

interface ProductoSeedItem {
  nombre: string;
  precio_venta: number;
  descripcion: string;
  controla_stock?: boolean;
}

interface CategoriaSeedItem {
  nombre: string;
  descripcion: string;
  productos: ProductoSeedItem[];
}

export async function seedCategoriesAndProducts(dataSource: DataSource): Promise<void> {
  const catRepo = dataSource.getRepository(Categoria);
  const prodRepo = dataSource.getRepository(Producto);

  const categoriasCatalogo: CategoriaSeedItem[] = [
    {
      nombre: 'Porción Simple',
      descripcion: 'Porciones individuales de pollo broaster con diferentes combinaciones de guarnición',
      productos: [
        { nombre: 'Pierna con arroz y papas', precio_venta: 17.0, descripcion: 'Pierna broaster acompañada de arroz y papas fritas' },
        { nombre: 'Pierna con fideo y papas', precio_venta: 17.0, descripcion: 'Pierna broaster acompañada de fideo y papas fritas' },
        { nombre: 'Pierna mixto (arroz y fideo) con papas', precio_venta: 17.0, descripcion: 'Pierna broaster con arroz, fideo y papas fritas' },
        { nombre: 'Pecho con arroz y papas', precio_venta: 17.0, descripcion: 'Pecho broaster acompañado de arroz y papas fritas' },
        { nombre: 'Pecho con fideo y papas', precio_venta: 17.0, descripcion: 'Pecho broaster acompañado de fideo y papas fritas' },
        { nombre: 'Pecho mixto (arroz y fideo) con papas', precio_venta: 17.0, descripcion: 'Pecho broaster con arroz, fideo y papas fritas' },
        { nombre: 'Ala con arroz y papas', precio_venta: 17.0, descripcion: 'Ala broaster acompañada de arroz y papas fritas' },
        { nombre: 'Ala con fideo y papas', precio_venta: 17.0, descripcion: 'Ala broaster acompañada de fideo y papas fritas' },
        { nombre: 'Ala mixto (arroz y fideo) con papas', precio_venta: 17.0, descripcion: 'Ala broaster con arroz, fideo y papas fritas' },
        { nombre: 'Entrepierna con arroz y papas', precio_venta: 17.0, descripcion: 'Entrepierna broaster acompañada de arroz y papas fritas' },
        { nombre: 'Entrepierna con fideo y papas', precio_venta: 17.0, descripcion: 'Entrepierna broaster acompañada de fideo y papas fritas' },
        { nombre: 'Entrepierna mixto (arroz y fideo) con papas', precio_venta: 17.0, descripcion: 'Entrepierna broaster con arroz, fideo y papas fritas' },
      ],
    },
    {
      nombre: 'Porción Doble',
      descripcion: 'Porciones dobles de pollo broaster para mayor rendimiento',
      productos: [
        {
          nombre: 'Porción Doble (Ala o Pecho + Pierna o Entrepierna)',
          precio_venta: 30.0,
          descripcion: 'Ala o pecho acompañado de pierna o entrepierna con papas y guarnición',
        },
        {
          nombre: 'Porción Doble (Pierna y Entrepierna con guarnición)',
          precio_venta: 28.0,
          descripcion: 'Pierna y entrepierna con arroz, fideo o mixto y papas fritas',
        },
      ],
    },
    {
      nombre: 'Platos y Comidas Rápidas',
      descripcion: 'Hamburguesas, salchipapas, milanesas y porciones complementarias',
      productos: [
        { nombre: 'Hamburguesa simple', precio_venta: 10.0, descripcion: 'Hamburguesa clásica de carne' },
        { nombre: 'Hamburguesa con papas', precio_venta: 15.0, descripcion: 'Hamburguesa de carne servida con porción de papas fritas' },
        { nombre: 'Salchicha con arroz', precio_venta: 15.0, descripcion: 'Porción de salchichas servidas con arroz' },
        { nombre: 'Porción de papa', precio_venta: 7.0, descripcion: 'Porción individual de papas fritas' },
        { nombre: 'Porción de salchicha', precio_venta: 7.0, descripcion: 'Porción individual de salchichas' },
        { nombre: 'Milanesa de pollo', precio_venta: 15.0, descripcion: 'Milanesa de pollo dorada' },
        { nombre: 'Pancho', precio_venta: 14.0, descripcion: 'Pancho especial Broaster Express' },
      ],
    },
    {
      nombre: 'Refrescos y Bebidas',
      descripcion: 'Gaseosas y bebidas envasadas (con control de inventario físico)',
      productos: [
        { nombre: 'Coca-Cola personal', precio_venta: 3.0, descripcion: 'Botella personal de Coca-Cola', controla_stock: true },
        { nombre: 'Cascada personal', precio_venta: 2.5, descripcion: 'Botella personal de Cascada', controla_stock: true },
        { nombre: 'Coca-Cola popular', precio_venta: 7.0, descripcion: 'Botella popular de Coca-Cola', controla_stock: true },
        { nombre: 'Cascada popular', precio_venta: 6.0, descripcion: 'Botella popular de Cascada', controla_stock: true },
      ],
    },
  ];

  for (const catData of categoriasCatalogo) {
    let categoria = await catRepo
      .createQueryBuilder('c')
      .where('LOWER(c.nombre) = LOWER(:nombre)', { nombre: catData.nombre })
      .getOne();

    if (!categoria) {
      categoria = catRepo.create({
        nombre: catData.nombre,
        descripcion: catData.descripcion,
        activo: true,
      });
      categoria = await catRepo.save(categoria);
      console.log(`[Seed Catálogo] Categoría creada: ${catData.nombre}`);
    } else {
      console.log(`[Seed Catálogo] Categoría existente: ${catData.nombre}`);
    }

    for (const prodData of catData.productos) {
      const existeProd = await prodRepo
        .createQueryBuilder('p')
        .where('LOWER(p.nombre) = LOWER(:nombre) AND p.id_categoria = :idCat', {
          nombre: prodData.nombre,
          idCat: categoria.id_categoria,
        })
        .getOne();
      if (!existeProd) {
        const nuevoProd = prodRepo.create({
          id_categoria: categoria.id_categoria,
          nombre: prodData.nombre,
          descripcion: prodData.descripcion,
          precio_venta: prodData.precio_venta,
          costo_referencia: 0.0,
          activo: true,
          controla_stock: prodData.controla_stock ?? false,
          stock_actual: 0.0,
          stock_minimo: 0.0,
        });
        await prodRepo.save(nuevoProd);
        console.log(`  -> Producto creado: ${prodData.nombre} (Bs ${prodData.precio_venta.toFixed(2)})`);
      } else {
        console.log(`  -> Producto existente: ${prodData.nombre}`);
      }
    }
  }
}
