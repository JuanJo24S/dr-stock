/**
 * Formato único de dinero: pesos colombianos sin decimales ("$ 142.000").
 * Lo usan la pantalla (pipe `money`) y el recibo en PDF, así que una cifra se
 * lee igual en los dos.
 */
const moneyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const integerFormatter = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });

function isMissing(value: number | null | undefined): value is null | undefined {
  return value === null || value === undefined || Number.isNaN(value);
}

export function formatMoney(value: number | null | undefined): string {
  return isMissing(value) ? '—' : moneyFormatter.format(value);
}

export function formatInteger(value: number | null | undefined): string {
  return isMissing(value) ? '—' : integerFormatter.format(value);
}
