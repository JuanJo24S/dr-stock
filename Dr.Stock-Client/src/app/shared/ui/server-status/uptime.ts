/** Debajo de esto se considera que el servidor acaba de despertar. */
export const JUST_STARTED_MS = 2 * 60_000;

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/**
 * Tiempo encendido en palabras.
 *
 * A partir de la hora se redondea hacia abajo y se antepone "más de": el dato
 * exacto no aporta nada y "1 hora y 47 minutos" se lee peor que "más de 1
 * hora". Por debajo de la hora sí interesa el minuto, porque es lo que
 * distingue un servidor recién despierto de uno que ya estaba en marcha.
 */
export function formatUptime(uptimeMs: number | null): string | null {
  if (uptimeMs === null || uptimeMs < 0) { return null; }

  if (uptimeMs < MINUTE_MS) { return 'menos de un minuto'; }

  if (uptimeMs < HOUR_MS) {
    const minutes = Math.floor(uptimeMs / MINUTE_MS);
    return minutes === 1 ? '1 minuto' : `${minutes} minutos`;
  }

  if (uptimeMs < DAY_MS) {
    const hours = Math.floor(uptimeMs / HOUR_MS);
    return hours === 1 ? 'más de 1 hora' : `más de ${hours} horas`;
  }

  const days = Math.floor(uptimeMs / DAY_MS);
  return days === 1 ? 'más de 1 día' : `más de ${days} días`;
}

/** Versión corta, para el distintivo de estado. */
export function formatUptimeShort(uptimeMs: number | null): string | null {
  if (uptimeMs === null || uptimeMs < 0) { return null; }

  if (uptimeMs < MINUTE_MS) { return '<1 min'; }
  if (uptimeMs < HOUR_MS) { return `${Math.floor(uptimeMs / MINUTE_MS)} min`; }
  if (uptimeMs < DAY_MS) { return `+${Math.floor(uptimeMs / HOUR_MS)} h`; }

  return `+${Math.floor(uptimeMs / DAY_MS)} d`;
}

/** Recién levantado: lo más probable es que lo haya despertado esta visita. */
export function justStarted(uptimeMs: number | null): boolean {
  return uptimeMs !== null && uptimeMs >= 0 && uptimeMs < JUST_STARTED_MS;
}
