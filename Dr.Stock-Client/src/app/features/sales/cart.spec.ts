import { product } from '../../core/models/product.testing';
import {
  CartLine,
  addProduct,
  canAdd,
  cartTotal,
  cartUnits,
  exceedsStock,
  hasStockProblems,
  refreshProducts,
  removeLine,
  setKnownStock,
  setQuantity,
  toSaleItems,
} from './cart';

describe('cart', () => {
  const keyboard = product();
  const mouse = product({ id: 2, name: 'Mouse', price: 20_000, stock: 10 });

  it('agrega de a una unidad y suma la misma línea', () => {
    let lines: CartLine[] = [];
    lines = addProduct(lines, keyboard);
    lines = addProduct(lines, keyboard);

    expect(lines.length).toBe(1);
    expect(lines[0].quantity).toBe(2);
  });

  it('nunca pasa del stock disponible', () => {
    let lines: CartLine[] = [];
    for (let i = 0; i < 5; i++) { lines = addProduct(lines, keyboard); }

    expect(lines[0].quantity).toBe(3);
    expect(canAdd(lines, keyboard)).toBeFalse();
  });

  it('no agrega un producto agotado', () => {
    expect(addProduct([], product({ stock: 0 }))).toEqual([]);
    expect(canAdd([], product({ stock: 0 }))).toBeFalse();
  });

  it('setQuantity recorta al stock y en 0 quita la línea', () => {
    const lines = addProduct([], keyboard);

    expect(setQuantity(lines, 1, 99)[0].quantity).toBe(3);
    expect(setQuantity(lines, 1, 0)).toEqual([]);
    expect(setQuantity(lines, 1, -4)).toEqual([]);
  });

  it('calcula total y unidades', () => {
    let lines = addProduct([], keyboard, 2);
    lines = addProduct(lines, mouse, 3);

    expect(cartTotal(lines)).toBe(2 * 50_000 + 3 * 20_000);
    expect(cartUnits(lines)).toBe(5);
    expect(cartTotal(removeLine(lines, 1))).toBe(60_000);
  });

  it('al servidor solo viajan producto y cantidad', () => {
    const lines = addProduct(addProduct([], keyboard, 2), mouse);
    expect(toSaleItems(lines)).toEqual([
      { productId: 1, quantity: 2 },
      { productId: 2, quantity: 1 },
    ]);
  });

  it('refreshProducts actualiza precio y stock sin cambiar cantidades', () => {
    const lines = addProduct([], keyboard, 3);
    const refreshed = refreshProducts(lines, [product({ price: 55_000, stock: 1 })]);

    expect(refreshed[0].product.price).toBe(55_000);
    expect(refreshed[0].quantity).toBe(3);
    expect(exceedsStock(refreshed[0])).toBeTrue();
    expect(hasStockProblems(refreshed)).toBeTrue();
  });

  it('un producto que desapareció del catálogo queda sin stock', () => {
    const refreshed = refreshProducts(addProduct([], keyboard), []);
    expect(refreshed[0].product.stock).toBe(0);
    expect(hasStockProblems(refreshed)).toBeTrue();
  });

  it('setKnownStock marca la línea que pide más de lo que hay', () => {
    const lines = setKnownStock(addProduct([], keyboard, 3), 1, 2);
    expect(lines[0].quantity).toBe(3);
    expect(exceedsStock(lines[0])).toBeTrue();
    expect(hasStockProblems(setQuantity(lines, 1, 2))).toBeFalse();
  });
});
