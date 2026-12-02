import { product } from '../../core/models/product.testing';
import { inventoryStats, matchesProductQuery, matchesStockFilter, parseStockFilter, suggestedPrice } from './inventory-filter';

describe('inventory-filter', () => {
  const items = [
    product({ id: 1, name: 'Cámara', price: 100_000, stock: 2, minStock: 5, category: 'Video' }),
    product({ id: 2, name: 'Cable', price: 5_000, stock: 0, minStock: 5, provider: 'Acmé' }),
    product({ id: 3, name: 'Monitor', price: 500_000, stock: 10, minStock: 2 }),
  ];

  it('resume el inventario', () => {
    expect(inventoryStats(items)).toEqual({ products: 3, value: 2 * 100_000 + 10 * 500_000, low: 1, out: 1 });
  });

  it('filtra por estado de stock', () => {
    expect(items.filter((p) => matchesStockFilter(p, 'bajo')).map((p) => p.id)).toEqual([1]);
    expect(items.filter((p) => matchesStockFilter(p, 'agotados')).map((p) => p.id)).toEqual([2]);
    expect(items.filter((p) => matchesStockFilter(p, 'todos')).length).toBe(3);
  });

  it('busca por nombre, categoría o proveedor sin tildes', () => {
    expect(matchesProductQuery(items[0], 'camara')).toBeTrue();
    expect(matchesProductQuery(items[0], 'video')).toBeTrue();
    expect(matchesProductQuery(items[1], 'acme')).toBeTrue();
    expect(matchesProductQuery(items[2], 'cable')).toBeFalse();
  });

  it('lee el filtro de la URL con un valor por defecto seguro', () => {
    expect(parseStockFilter('bajo')).toBe('bajo');
    expect(parseStockFilter('cualquier-cosa')).toBe('todos');
    expect(parseStockFilter(null)).toBe('todos');
  });
});

describe('suggestedPrice', () => {
  it('aplica el margen sobre el precio de venta', () => {
    expect(suggestedPrice(60_000, 40)).toBe(100_000);
    expect(suggestedPrice(10_000, 0)).toBe(10_000);
  });

  it('rechaza costos o márgenes fuera de rango', () => {
    expect(suggestedPrice(0, 30)).toBeNull();
    expect(suggestedPrice(10_000, 96)).toBeNull();
    expect(suggestedPrice(10_000, -1)).toBeNull();
  });
});
