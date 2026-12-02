import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup } from '@angular/forms';
import { applyServerErrors } from '../forms/form-errors';
import { OFFLINE_MESSAGE, errorCode, errorMessage, fieldErrors, isServerUnavailable } from './api-error';

const httpError = (status: number, body: unknown = null) => new HttpErrorResponse({ status, error: body });

describe('api-error', () => {
  it('lee el código del cuerpo común de error', () => {
    expect(errorCode(httpError(409, { code: 'INSUFFICIENT_STOCK' }))).toBe('INSUFFICIENT_STOCK');
    expect(errorCode(httpError(500, 'texto plano'))).toBeNull();
    expect(errorCode(new Error('otra cosa'))).toBeNull();
  });

  it('muestra el mensaje del servidor en los 4xx', () => {
    expect(errorMessage(httpError(400, { message: 'El precio debe ser mayor que cero.' }), 'respaldo'))
      .toBe('El precio debe ser mayor que cero.');
  });

  it('usa el texto de respaldo en los 5xx aunque traigan mensaje', () => {
    expect(errorMessage(httpError(500, { message: 'NullPointerException' }), 'respaldo')).toBe('respaldo');
  });

  it('usa el texto de respaldo cuando la respuesta no es JSON', () => {
    const parseError = new SyntaxError('Unexpected token \'I\', "Invalid CORS request" is not valid JSON');
    expect(errorMessage(httpError(403, parseError), 'respaldo')).toBe('respaldo');
    expect(errorMessage(httpError(403, 'Invalid CORS request'), 'respaldo')).toBe('respaldo');
  });

  it('explica la falta de conexión con status 0', () => {
    expect(errorMessage(httpError(0), 'respaldo')).toBe(OFFLINE_MESSAGE);
  });

  it('considera caído el servidor con status 0 o 5xx', () => {
    expect(isServerUnavailable(httpError(0))).toBeTrue();
    expect(isServerUnavailable(httpError(503))).toBeTrue();
    expect(isServerUnavailable(httpError(400))).toBeFalse();
  });

  it('devuelve los errores por campo', () => {
    const error = httpError(400, { fieldErrors: [{ field: 'price', message: 'Obligatorio' }] });
    expect(fieldErrors(error)).toEqual([{ field: 'price', message: 'Obligatorio' }]);
  });
});

describe('applyServerErrors', () => {
  it('lleva cada error al campo con el mismo nombre', () => {
    const form = new FormGroup({ price: new FormControl('') });
    const applied = applyServerErrors(form, httpError(400, { fieldErrors: [{ field: 'price', message: 'Obligatorio' }] }));

    expect(applied).toBeTrue();
    expect(form.controls.price.errors).toEqual({ server: 'Obligatorio' });
    expect(form.controls.price.touched).toBeTrue();
  });

  it('con prefijo ubica los campos anidados (customer.email → email)', () => {
    const form = new FormGroup({ email: new FormControl('') });
    const error = httpError(400, {
      fieldErrors: [
        { field: 'customer.email', message: 'Correo inválido' },
        { field: 'items[0].quantity', message: 'Debe ser positivo' },
      ],
    });

    expect(applyServerErrors(form, error, 'customer.')).toBeTrue();
    expect(form.controls.email.errors).toEqual({ server: 'Correo inválido' });
  });

  it('avisa cuando no pudo ubicar ningún error', () => {
    const form = new FormGroup({ name: new FormControl('') });
    expect(applyServerErrors(form, httpError(400, { fieldErrors: [{ field: 'otro', message: 'x' }] }))).toBeFalse();
  });
});
