import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { SessionService } from '../../core/auth/session.service';
import { authResponse } from '../../core/auth/session.testing';
import { Sale } from '../../core/models/sale';
import { CartService } from './cart.service';
import { product } from '../../core/models/product.testing';

const SALES_URL = `${environment.apiUrl}/sales`;

function sale(overrides: Partial<Sale> = {}): Sale {
  return {
    id: 42,
    createdAt: '2026-12-02T15:00:00Z',
    seller: 'ana',
    customer: null,
    items: [{ productId: 1, productName: 'Teclado', unitPrice: 50_000, quantity: 1, subtotal: 50_000 }],
    total: 50_000,
    ...overrides,
  };
}

describe('CartService', () => {
  let cart: CartService;
  let backend: HttpTestingController;
  let session: SessionService;

  const keyboard = product();
  const pending = (): TestRequest => backend.expectOne((req) => req.url === SALES_URL && req.method === 'POST');
  const keyOf = (request: TestRequest) => request.request.headers.get('Idempotency-Key');
  const networkError = (request: TestRequest) => request.error(new ProgressEvent('error'), { status: 0 });

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    session = TestBed.inject(SessionService);
    session.start(authResponse());
    cart = TestBed.inject(CartService);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
    localStorage.clear();
  });

  it('envía cantidades y cliente null cuando no se llenaron datos', () => {
    cart.add(keyboard);
    cart.checkout();

    const request = pending();
    expect(request.request.body).toEqual({ customer: null, items: [{ productId: 1, quantity: 1 }] });
    request.flush(sale());
  });

  it('manda solo los datos del cliente que se llenaron', () => {
    cart.add(keyboard);
    cart.customer.patchValue({ name: '  Luis  ', email: 'luis@correo.com' });
    cart.checkout();

    const request = pending();
    expect(request.request.body.customer).toEqual({ name: 'Luis', phone: null, email: 'luis@correo.com', city: null });
    request.flush(sale());
  });

  it('un doble clic no envía dos ventas', () => {
    cart.add(keyboard);
    cart.checkout();
    cart.checkout();

    const requests = backend.match((req) => req.url === SALES_URL);
    expect(requests.length).toBe(1);
    requests[0].flush(sale());
  });

  it('reintentar sin cambios reutiliza la clave de idempotencia', () => {
    cart.add(keyboard);
    cart.checkout();
    const first = pending();
    const key = keyOf(first);
    networkError(first);

    cart.checkout();
    const retry = pending();
    expect(keyOf(retry)).toBe(key);
    retry.flush(sale());
  });

  it('cambiar el carrito genera una clave nueva', () => {
    cart.add(keyboard);
    cart.checkout();
    const first = pending();
    const key = keyOf(first);
    networkError(first);

    cart.setQuantity(1, 2);
    cart.checkout();
    const next = pending();
    expect(keyOf(next)).not.toBe(key);
    next.flush(sale());
  });

  it('tras registrar con éxito la siguiente venta usa otra clave', () => {
    cart.add(keyboard);
    cart.checkout();
    const first = pending();
    const key = keyOf(first);
    first.flush(sale());

    expect(cart.lastSale()?.id).toBe(42);
    // El carrito no se vacía hasta pulsar "Nueva venta".
    expect(cart.isEmpty()).toBeFalse();

    cart.startNewSale();
    cart.add(keyboard);
    cart.checkout();
    const second = pending();
    expect(keyOf(second)).not.toBe(key);
    second.flush(sale({ id: 43 }));
  });

  it('409 de stock: conserva el carrito y marca la línea con lo disponible', () => {
    cart.add(keyboard);
    cart.setQuantity(1, 3);
    cart.checkout();
    pending().flush(
      { code: 'INSUFFICIENT_STOCK', message: 'Stock insuficiente', details: { productId: 1, productName: 'Teclado', available: 1, requested: 3 } },
      { status: 409, statusText: 'Conflict' }
    );

    expect(cart.lines()[0].quantity).toBe(3);
    expect(cart.lines()[0].product.stock).toBe(1);
    expect(cart.hasStockProblems()).toBeTrue();
    expect(cart.canSubmit()).toBeFalse();
    expect(cart.error()).toContain('quedan 1');

    cart.setQuantity(1, 1);
    expect(cart.canSubmit()).toBeTrue();
    expect(cart.error()).toBeNull();
  });

  it('400 con errores del cliente los lleva a los campos', () => {
    cart.add(keyboard);
    cart.checkout();
    pending().flush(
      { code: 'VALIDATION_ERROR', message: 'Datos inválidos', fieldErrors: [{ field: 'customer.email', message: 'Correo inválido' }] },
      { status: 400, statusText: 'Bad Request' }
    );

    expect(cart.customer.controls.email.errors).toEqual({ server: 'Correo inválido' });
    expect(cart.error()).toBe('Revisa los datos del cliente.');
  });

  it('no envía la venta con un correo mal escrito', () => {
    cart.add(keyboard);
    cart.customer.patchValue({ email: 'no-es-correo' });
    cart.checkout();

    backend.expectNone(SALES_URL);
    expect(cart.error()).toBe('Revisa los datos del cliente.');
  });

  it('agregar después de una venta registrada empieza otra', () => {
    cart.add(keyboard);
    cart.checkout();
    pending().flush(sale());

    cart.add(product({ id: 2, name: 'Mouse' }));
    expect(cart.lastSale()).toBeNull();
    expect(cart.lines().map((line) => line.product.name)).toEqual(['Mouse']);
  });

  it('se vacía al cerrar sesión', () => {
    cart.add(keyboard);
    session.clear();
    TestBed.flushEffects();

    expect(cart.isEmpty()).toBeTrue();
  });
});
