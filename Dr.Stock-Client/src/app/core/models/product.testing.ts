import { Product } from './product';

/** Producto de prueba: teclado de $ 50.000 con 3 unidades y mínimo 1. */
export function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    name: 'Teclado',
    description: null,
    price: 50_000,
    stock: 3,
    minStock: 1,
    category: null,
    provider: null,
    ...overrides,
  };
}
