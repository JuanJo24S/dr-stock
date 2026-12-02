import { Product } from '../models/product';

/** `out`: agotado · `low`: en o por debajo del stock mínimo · `ok`: disponible. */
export type StockState = 'out' | 'low' | 'ok';

type StockLevel = Pick<Product, 'stock' | 'minStock'>;

/**
 * Única regla de estado de stock de la aplicación. Cada producto tiene su
 * propio mínimo: diez portátiles pueden sobrar y diez cables quedarse cortos.
 */
export function stockState({ stock, minStock }: StockLevel): StockState {
  if (stock <= 0) { return 'out'; }
  return stock <= minStock ? 'low' : 'ok';
}

export function needsRestock(product: StockLevel): boolean {
  return stockState(product) !== 'ok';
}

/**
 * Unidades que conviene pedir: las necesarias para llegar al doble del mínimo,
 * que deja margen hasta el siguiente pedido sin llenar la bodega.
 */
export function suggestedOrder({ stock, minStock }: StockLevel): number {
  return Math.max(minStock * 2 - stock, 0);
}

/** Orden de urgencia: agotados primero y, entre los demás, el que está más lejos de su mínimo. */
export function byUrgency(a: StockLevel, b: StockLevel): number {
  const coverage = (p: StockLevel) => (p.stock <= 0 ? -1 : p.stock / Math.max(p.minStock, 1));
  return coverage(a) - coverage(b);
}

export const STOCK_LABELS: Record<StockState, { text: string; icon: string; chip: string }> = {
  out: { text: 'Agotado', icon: 'bi-x-octagon', chip: 'chip-danger' },
  low: { text: 'Stock bajo', icon: 'bi-exclamation-triangle', chip: 'chip-warning' },
  ok: { text: 'Disponible', icon: 'bi-check-circle', chip: 'chip-success' },
};
