import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { describeLoginError, retryAfterMinutes } from './login.page';

const httpError = (status: number, body: unknown = null, headers?: Record<string, string>) =>
  new HttpErrorResponse({ status, error: body, headers: new HttpHeaders(headers) });

describe('describeLoginError', () => {
  it('401: credenciales, sin decir cuál de las dos falló', () => {
    const problem = describeLoginError(httpError(401, { code: 'INVALID_CREDENTIALS' }));
    expect(problem).toEqual({ kind: 'credentials', message: 'Usuario o contraseña incorrectos.' });
  });

  it('429: cuántos minutos esperar según Retry-After', () => {
    const problem = describeLoginError(httpError(429, { code: 'TOO_MANY_ATTEMPTS' }, { 'Retry-After': '300' }));
    expect(problem.kind).toBe('throttled');
    expect(problem.message).toBe('Demasiados intentos. Espera 5 minutos e inténtalo de nuevo.');
  });

  it('sin conexión o con error del servidor explica que puede estar iniciándose', () => {
    expect(describeLoginError(httpError(0)).kind).toBe('server');
    expect(describeLoginError(httpError(502)).kind).toBe('server');
  });
});

describe('retryAfterMinutes', () => {
  it('redondea hacia arriba y nunca baja de 1', () => {
    expect(retryAfterMinutes(httpError(429, null, { 'Retry-After': '61' }))).toBe(2);
    expect(retryAfterMinutes(httpError(429, null, { 'Retry-After': '5' }))).toBe(1);
  });

  it('usa el cuerpo si la cabecera no llegó', () => {
    expect(retryAfterMinutes(httpError(429, { details: { retryAfterSeconds: 600 } }))).toBe(10);
  });

  it('sin dato espera 1 minuto', () => {
    expect(retryAfterMinutes(httpError(429))).toBe(1);
  });
});
