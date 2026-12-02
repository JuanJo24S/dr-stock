import { formatInteger, formatMoney } from './money';

/** Intl separa "$" y la cifra con un espacio duro; en las pruebas da igual cuál. */
const plain = (text: string) => text.replace(/\s/g, ' ');

describe('formatMoney', () => {
  it('formatea pesos colombianos sin decimales y con punto de miles', () => {
    expect(plain(formatMoney(142000))).toBe('$ 142.000');
    expect(plain(formatMoney(1250000))).toBe('$ 1.250.000');
  });

  it('redondea los decimales en vez de mostrarlos', () => {
    expect(plain(formatMoney(999.6))).toBe('$ 1.000');
  });

  it('muestra un guion cuando no hay cifra', () => {
    expect(formatMoney(null)).toBe('—');
    expect(formatMoney(undefined)).toBe('—');
    expect(formatMoney(Number.NaN)).toBe('—');
  });

  it('formatea el cero como cifra, no como vacío', () => {
    expect(plain(formatMoney(0))).toBe('$ 0');
  });
});

describe('formatInteger', () => {
  it('usa punto de miles', () => {
    expect(formatInteger(12500)).toBe('12.500');
  });

  it('muestra un guion cuando no hay cifra', () => {
    expect(formatInteger(null)).toBe('—');
  });
});
