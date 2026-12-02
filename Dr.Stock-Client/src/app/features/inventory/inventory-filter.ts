import { stockState } from '../../core/inventory/stock';
import { Product } from '../../core/models/product';
import { matchesQuery } from '../../core/text/normalize';

/** Filtro por estado de stock. El valor es el que viaja en `?estado=`. */
export type StockFilter = 'todos' | 'bajo' | 'agotados';

export const STOCK_FILTERS: { value: StockFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'bajo', label: 'Stock bajo' },
  { value: 'agotados', label: 'Agotados' },
];

export function parseStockFilter(value: string | null | undefined): StockFilter {
  return value === 'bajo' || value === 'agotados' ? value : 'todos';
}

export function matchesStockFilter(product: Product, filter: StockFilter): boolean {
  const state = stockState(product);
  if (filter === 'bajo') { return state === 'low'; }
  if (filter === 'agotados') { return state === 'out'; }
  return true;
}

/** Búsqueda sin tildes ni mayúsculas por nombre, categoría o proveedor. */
export function matchesProductQuery(product: Product, query: string): boolean {
  return matchesQuery(query, [product.name, product.category, product.provider]);
}

export interface InventoryStats {
  products: number;
  /** Valor a precio de venta de todo lo que hay en bodega. */
  value: number;
  low: number;
  out: number;
}

export function inventoryStats(products: Product[]): InventoryStats {
  return products.reduce<InventoryStats>(
    (stats, product) => {
      const state = stockState(product);
      return {
        products: stats.products + 1,
        value: stats.value + product.price * Math.max(product.stock, 0),
        low: stats.low + (state === 'low' ? 1 : 0),
        out: stats.out + (state === 'out' ? 1 : 0),
      };
    },
    { products: 0, value: 0, low: 0, out: 0 }
  );
}

/** Orden alfabético en español ("Ñ" después de "N", sin distinguir tildes). */
export function byName(a: Pick<Product, 'name'>, b: Pick<Product, 'name'>): number {
  return a.name.localeCompare(b.name, 'es-CO', { sensitivity: 'base' });
}

/** Precio de venta para obtener `marginPercent` sobre el precio (no sobre el costo). */
export function suggestedPrice(cost: number, marginPercent: number): number | null {
  if (!Number.isFinite(cost) || cost <= 0) { return null; }
  if (!Number.isFinite(marginPercent) || marginPercent < 0 || marginPercent > 95) { return null; }
  return Math.round(cost / (1 - marginPercent / 100));
}
