import { matchesQuery, normalizeText } from './normalize';

describe('normalizeText', () => {
  it('quita tildes y mayúsculas', () => {
    expect(normalizeText('Cámara ÚNICA')).toBe('camara unica');
  });

  it('trata null y números', () => {
    expect(normalizeText(null)).toBe('');
    expect(normalizeText(42)).toBe('42');
  });
});

describe('matchesQuery', () => {
  it('encuentra sin importar tildes en ninguno de los dos lados', () => {
    expect(matchesQuery('camara', ['Cámara web'])).toBeTrue();
    expect(matchesQuery('cámara', ['Camara web'])).toBeTrue();
  });

  it('busca en cualquiera de los campos', () => {
    expect(matchesQuery('acme', ['Teclado', null, 'ACME S.A.S.'])).toBeTrue();
    expect(matchesQuery('mouse', ['Teclado', null])).toBeFalse();
  });

  it('una búsqueda vacía coincide con todo', () => {
    expect(matchesQuery('   ', ['Teclado'])).toBeTrue();
  });
});
