import { Product } from '../../core/models/product';
import { NewSaleRequest } from '../../core/models/sale';

/**
 * Línea del carrito. Guarda una copia del producto para mostrar nombre, precio
 * y tope de stock; el precio que vale es el que calcule el servidor al registrar.
 */
export interface CartLine {
  product: Product;
  quantity: number;
}

/** Reglas del carrito como funciones puras: fáciles de probar y sin estado oculto. */

export function quantityInCart(lines: CartLine[], productId: number): number {
  return lines.find((line) => line.product.id === productId)?.quantity ?? 0;
}

/** ¿Se puede sumar una unidad más? Nunca por encima del stock disponible. */
export function canAdd(lines: CartLine[], product: Product): boolean {
  return quantityInCart(lines, product.id) < product.stock;
}

/** Suma `amount` unidades (una por defecto), con tope en el stock. */
export function addProduct(lines: CartLine[], product: Product, amount = 1): CartLine[] {
  const current = quantityInCart(lines, product.id);
  return setQuantity(upsert(lines, product), product.id, current + amount);
}

/** Fija la cantidad de una línea, entre 0 (la quita) y el stock disponible. */
export function setQuantity(lines: CartLine[], productId: number, quantity: number): CartLine[] {
  const line = lines.find((l) => l.product.id === productId);
  if (!line) { return lines; }

  const capped = Math.min(Math.max(Math.trunc(quantity), 0), Math.max(line.product.stock, 0));
  if (capped === 0) { return removeLine(lines, productId); }
  return lines.map((l) => (l.product.id === productId ? { ...l, quantity: capped } : l));
}

export function removeLine(lines: CartLine[], productId: number): CartLine[] {
  return lines.filter((line) => line.product.id !== productId);
}

export function lineSubtotal(line: CartLine): number {
  return line.product.price * line.quantity;
}

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((total, line) => total + lineSubtotal(line), 0);
}

export function cartUnits(lines: CartLine[]): number {
  return lines.reduce((units, line) => units + line.quantity, 0);
}

/**
 * Pone al día precio y stock de cada línea con un catálogo recién cargado. Las
 * cantidades no se tocan: si una supera el stock nuevo queda marcada para que
 * la persona decida, en vez de cambiarle la venta sin avisar. Un producto que
 * ya no está en el catálogo queda con stock 0.
 */
export function refreshProducts(lines: CartLine[], catalog: Product[]): CartLine[] {
  const byId = new Map(catalog.map((product) => [product.id, product]));
  return lines.map((line) => ({ ...line, product: byId.get(line.product.id) ?? { ...line.product, stock: 0 } }));
}

/** Cambia el stock conocido de un producto (lo informa el servidor en un 409). */
export function setKnownStock(lines: CartLine[], productId: number, stock: number): CartLine[] {
  return lines.map((line) =>
    line.product.id === productId ? { ...line, product: { ...line.product, stock: Math.max(stock, 0) } } : line
  );
}

export function exceedsStock(line: CartLine): boolean {
  return line.quantity > line.product.stock;
}

/** Hay líneas que piden más de lo disponible: la venta no puede salir así. */
export function hasStockProblems(lines: CartLine[]): boolean {
  return lines.some(exceedsStock);
}

/** El servidor solo recibe qué y cuánto: precios y total los calcula él. */
export function toSaleItems(lines: CartLine[]): NewSaleRequest['items'] {
  return lines.map((line) => ({ productId: line.product.id, quantity: line.quantity }));
}

function upsert(lines: CartLine[], product: Product): CartLine[] {
  const exists = lines.some((line) => line.product.id === product.id);
  return exists
    ? lines.map((line) => (line.product.id === product.id ? { ...line, product } : line))
    : [...lines, { product, quantity: 0 }];
}
