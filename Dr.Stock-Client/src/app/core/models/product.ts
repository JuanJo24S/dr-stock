/** Producto del inventario. Los precios son pesos colombianos enteros. */
export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  /** Punto de reposición: con este stock o menos, el producto aparece en Reposición. */
  minStock: number;
  category: string | null;
  provider: string | null;
  /** Lo envía el servidor; no viaja al crear o editar. */
  stockLevel?: StockLevel;
}

/**
 * Estado que calcula el servidor con la misma regla que `stockState`
 * (OUT: stock ≤ 0 · LOW: stock ≤ minStock · OK). La interfaz recalcula con
 * `stockState` porque el stock de una línea del carrito puede cambiar sin
 * volver a pedir el producto.
 */
export type StockLevel = 'OUT' | 'LOW' | 'OK';

export type ProductInput = Omit<Product, 'id' | 'stockLevel'>;
