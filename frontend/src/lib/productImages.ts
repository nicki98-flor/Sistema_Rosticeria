/**
 * Mapeo gastronómico inteligente de imágenes reales para el catálogo de Broaster Express.
 * Asigna la fotografía gastronómica representativa según el nombre y categoría del producto.
 */
export function getProductImage(productName: string, categoryName?: string): string {
  const normName = (productName || '').toLowerCase().trim();
  const normCat = (categoryName || '').toLowerCase().trim();

  // 1. Bebidas y Refrescos
  if (
    normCat.includes('bebida') ||
    normCat.includes('refresco') ||
    normName.includes('coca-cola') ||
    normName.includes('coca cola') ||
    normName.includes('cascada') ||
    normName.includes('gaseosa') ||
    normName.includes('agua')
  ) {
    return '/images/products/bebidas-refresco.jpg';
  }

  // 2. Hamburguesas
  if (normName.includes('hamburguesa')) {
    return '/images/products/hamburguesa.jpg';
  }

  // 3. Salchipapas y Salchichas
  if (normName.includes('salchicha') || normName.includes('salchipapa')) {
    return '/images/products/salchipapa.jpg';
  }

  // 4. Milanesa de pollo
  if (normName.includes('milanesa')) {
    return '/images/products/milanesa-pollo.jpg';
  }

  // 5. Pancho / Hot Dog
  if (normName.includes('pancho') || normName.includes('hot dog')) {
    return '/images/products/pancho.jpg';
  }

  // 6. Porción de papas
  if (
    normName.includes('porción de papa') ||
    normName.includes('porcion de papa') ||
    normName === 'papas fritas'
  ) {
    return '/images/products/papas-fritas.jpg';
  }

  // 7. Porción Doble
  if (normName.includes('doble') || normCat.includes('doble')) {
    return '/images/products/porcion-doble.jpg';
  }

  // 8. Pollo broaster en porciones individuales o fallback gastronómico
  return '/images/products/pollo-broaster.jpg';
}
