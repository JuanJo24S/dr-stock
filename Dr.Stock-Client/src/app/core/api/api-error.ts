import { HttpErrorResponse } from '@angular/common/http';

export interface FieldError {
  field: string;
  message: string;
}

/** Cuerpo de error común de la API. Los mensajes vienen en español y se pueden mostrar. */
export interface ApiErrorBody {
  status?: number;
  code?: string;
  message?: string;
  fieldErrors?: FieldError[];
  details?: Record<string, unknown>;
}

/** Códigos de error que el cliente distingue. El texto para mostrar viene en `message`. */
export const ErrorCode = {
  validation: 'VALIDATION_ERROR',
  invalidCredentials: 'INVALID_CREDENTIALS',
  tooManyAttempts: 'TOO_MANY_ATTEMPTS',
  unauthenticated: 'UNAUTHENTICATED',
  passwordChangeRequired: 'PASSWORD_CHANGE_REQUIRED',
  wrongPassword: 'WRONG_PASSWORD',
  weakPassword: 'WEAK_PASSWORD',
  samePassword: 'SAME_PASSWORD',
  usernameTaken: 'USERNAME_TAKEN',
  lastAdmin: 'LAST_ADMIN',
  selfDelete: 'SELF_DELETE',
  insufficientStock: 'INSUFFICIENT_STOCK',
} as const;

export const OFFLINE_MESSAGE =
  'No hay conexión con el servidor. Puede estar iniciándose: inténtalo de nuevo en un momento.';

/**
 * Cuerpo de error de la API, o null si la respuesta no lo trae. Con `withFetch()`,
 * una respuesta que no es JSON (por ejemplo, texto de un proxy) llega con el
 * `SyntaxError` del parseo como cuerpo: su mensaje es técnico y no se muestra.
 */
export function errorBody(error: unknown): ApiErrorBody | null {
  if (!(error instanceof HttpErrorResponse)) { return null; }
  const body: unknown = error.error;
  if (body === null || typeof body !== 'object' || body instanceof Error) { return null; }
  return body as ApiErrorBody;
}

export function errorCode(error: unknown): string | null {
  return errorBody(error)?.code ?? null;
}

export function errorStatus(error: unknown): number | null {
  return error instanceof HttpErrorResponse ? error.status : null;
}

/** La petición no llegó o el servidor no pudo atenderla: no es culpa del usuario. */
export function isServerUnavailable(error: unknown): boolean {
  const status = errorStatus(error);
  return status === 0 || (status !== null && status >= 500);
}

/**
 * Mensaje para mostrar. Los 4xx traen un motivo pensado para el usuario; los
 * 5xx no (el detalle se queda en los logs del servidor), así que ahí se usa el
 * texto de respaldo de cada pantalla.
 */
export function errorMessage(error: unknown, fallback: string): string {
  const status = errorStatus(error);
  if (status === 0) { return OFFLINE_MESSAGE; }

  const message = errorBody(error)?.message;
  return message && status !== null && status < 500 ? message : fallback;
}

export function fieldErrors(error: unknown): FieldError[] {
  return errorBody(error)?.fieldErrors ?? [];
}
