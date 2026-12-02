import { formatUptime, formatUptimeShort, justStarted } from './uptime';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe('formatUptime', () => {

  it('no afirma nada cuando no hay dato', () => {
    expect(formatUptime(null)).toBeNull();
  });

  it('ignora valores imposibles en vez de mostrarlos', () => {
    expect(formatUptime(-1)).toBeNull();
  });

  it('agrupa el primer minuto', () => {
    expect(formatUptime(0)).toBe('menos de un minuto');
    expect(formatUptime(59_000)).toBe('menos de un minuto');
  });

  it('cuenta los minutos, que es lo que distingue un arranque reciente', () => {
    expect(formatUptime(MINUTE)).toBe('1 minuto');
    expect(formatUptime(14 * MINUTE)).toBe('14 minutos');
    expect(formatUptime(59 * MINUTE)).toBe('59 minutos');
  });

  it('a partir de la hora redondea hacia abajo', () => {
    expect(formatUptime(HOUR)).toBe('más de 1 hora');
    expect(formatUptime(HOUR + 47 * MINUTE)).toBe('más de 1 hora');
    expect(formatUptime(2 * HOUR)).toBe('más de 2 horas');
    expect(formatUptime(23 * HOUR)).toBe('más de 23 horas');
  });

  it('pasa a días cuando corresponde', () => {
    expect(formatUptime(DAY)).toBe('más de 1 día');
    expect(formatUptime(3 * DAY)).toBe('más de 3 días');
  });
});

describe('formatUptimeShort', () => {

  it('produce etiquetas breves para el distintivo', () => {
    expect(formatUptimeShort(null)).toBeNull();
    expect(formatUptimeShort(30_000)).toBe('<1 min');
    expect(formatUptimeShort(14 * MINUTE)).toBe('14 min');
    expect(formatUptimeShort(2 * HOUR)).toBe('+2 h');
    expect(formatUptimeShort(2 * DAY)).toBe('+2 d');
  });
});

describe('justStarted', () => {

  it('reconoce un servidor recién levantado', () => {
    expect(justStarted(5_000)).toBeTrue();
    expect(justStarted(MINUTE)).toBeTrue();
  });

  it('no confunde uno que ya estaba en marcha', () => {
    expect(justStarted(5 * MINUTE)).toBeFalse();
    expect(justStarted(2 * HOUR)).toBeFalse();
  });

  it('sin dato no afirma que acaba de arrancar', () => {
    expect(justStarted(null)).toBeFalse();
  });
});
