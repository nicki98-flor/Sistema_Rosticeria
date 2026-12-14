import { ProductoDTO } from './api';

export const normalizeCatalogText = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();

export function catalogTextMatches(value: string, query: string) {
  const normalizedValue = normalizeCatalogText(value);
  const normalizedQuery = normalizeCatalogText(query);
  return !normalizedQuery || normalizedValue.includes(normalizedQuery) || normalizedValue.replace(/\s/g, '').includes(normalizedQuery.replace(/\s/g, ''));
}

export type CatalogProduct = ProductoDTO & { categoriaNombre: string; esComboSimple?: boolean };

export function buildCatalogDisplay(products: CatalogProduct[]): CatalogProduct[] {
  const portions = products.filter((item) => normalizeCatalogText(item.categoriaNombre) === 'porcion simple');
  if (!portions.length) return products;
  const otherProducts = products.filter((item) => normalizeCatalogText(item.categoriaNombre) !== 'porcion simple');
  const price = Math.min(...portions.map((item) => Number(item.precio_venta)));
  return [...otherProducts, {
    ...portions[0],
    id_producto: -1,
    nombre: 'Combo Simple',
    descripcion: 'Selecciona la presa y el acompañamiento al registrar el pedido.',
    precio_venta: price,
    esComboSimple: true,
  }];
}
