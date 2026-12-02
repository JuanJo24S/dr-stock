import { byUrgency, needsRestock, stockState, suggestedOrder } from './stock';

describe('stockState', () => {
  it('es agotado con stock 0 o negativo', () => {
    expect(stockState({ stock: 0, minStock: 5 })).toBe('out');
    expect(stockState({ stock: -2, minStock: 5 })).toBe('out');
  });

  it('es bajo cuando el stock llega al mínimo (incluido)', () => {
    expect(stockState({ stock: 5, minStock: 5 })).toBe('low');
    expect(stockState({ stock: 1, minStock: 5 })).toBe('low');
  });

  it('es disponible por encima del mínimo', () => {
    expect(stockState({ stock: 6, minStock: 5 })).toBe('ok');
  });

  it('con mínimo 0 solo avisa al agotarse', () => {
    expect(stockState({ stock: 1, minStock: 0 })).toBe('ok');
    expect(stockState({ stock: 0, minStock: 0 })).toBe('out');
  });
});

describe('needsRestock', () => {
  it('incluye bajos y agotados', () => {
    expect(needsRestock({ stock: 0, minStock: 3 })).toBeTrue();
    expect(needsRestock({ stock: 3, minStock: 3 })).toBeTrue();
    expect(needsRestock({ stock: 4, minStock: 3 })).toBeFalse();
  });
});

describe('suggestedOrder', () => {
  it('completa el doble del mínimo', () => {
    expect(suggestedOrder({ stock: 2, minStock: 10 })).toBe(18);
    expect(suggestedOrder({ stock: 0, minStock: 5 })).toBe(10);
  });

  it('nunca sugiere cantidades negativas', () => {
    expect(suggestedOrder({ stock: 50, minStock: 10 })).toBe(0);
  });
});

describe('byUrgency', () => {
  it('pone primero los agotados y luego el que está más lejos de su mínimo', () => {
    const items = [
      { id: 'casi', stock: 9, minStock: 10 },
      { id: 'agotado', stock: 0, minStock: 10 },
      { id: 'critico', stock: 1, minStock: 10 },
    ];
    expect([...items].sort(byUrgency).map((item) => item.id)).toEqual(['agotado', 'critico', 'casi']);
  });
});
