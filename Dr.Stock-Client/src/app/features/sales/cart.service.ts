import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ErrorCode, errorBody, errorCode, errorMessage, errorStatus } from '../../core/api/api-error';
import { SalesApi } from '../../core/api/sales.api';
import { SessionService } from '../../core/auth/session.service';
import { applyServerErrors } from '../../core/forms/form-errors';
import { optionalText } from '../../core/forms/validators';
import { Product } from '../../core/models/product';
import { Customer, NewSaleRequest, Sale } from '../../core/models/sale';
import { randomId } from '../../core/util/uuid';
import {
  CartLine,
  addProduct,
  canAdd,
  cartTotal,
  cartUnits,
  hasStockProblems,
  refreshProducts,
  removeLine,
  setKnownStock,
  setQuantity,
  toSaleItems,
} from './cart';

/** Detalle del 409 `INSUFFICIENT_STOCK`. */
interface StockConflictDetails {
  productId: number;
  productName: string;
  available: number;
  requested: number;
}

/**
 * Venta en curso. Vive fuera de la pantalla para que salir a revisar el
 * inventario y volver no borre el carrito; se vacía al cerrar sesión.
 *
 * Idempotencia: cada intento de registrar la venta viaja con la misma clave
 * mientras el carrito no cambie. Si la red se corta después de enviar, el
 * reintento devuelve la venta ya creada en vez de duplicarla. La clave se
 * renueva al cambiar el carrito o tras registrar con éxito.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly api = inject(SalesApi);
  private readonly session = inject(SessionService);

  private readonly state = signal<CartLine[]>([]);
  private idempotencyKey = randomId();

  readonly lines = this.state.asReadonly();
  readonly total = computed(() => cartTotal(this.lines()));
  readonly units = computed(() => cartUnits(this.lines()));
  readonly isEmpty = computed(() => this.lines().length === 0);
  readonly hasStockProblems = computed(() => hasStockProblems(this.lines()));

  /** Datos del cliente: opcionales. Sin ellos el recibo dice "Consumidor final". */
  readonly customer = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(120)] }),
    phone: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(20), Validators.pattern(/^[\d\s+()-]*$/)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.email, Validators.maxLength(120)] }),
    city: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(80)] }),
  });

  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  /** Venta recién registrada: se muestra la confirmación hasta que empiece otra. */
  readonly lastSale = signal<Sale | null>(null);

  readonly canSubmit = computed(() => !this.isEmpty() && !this.hasStockProblems() && !this.saving());

  constructor() {
    this.customer.valueChanges.subscribe(() => this.onCartChanged());

    // Otra persona puede ingresar en el mismo equipo: el carrito no se hereda.
    effect(
      () => {
        if (!this.session.isLoggedIn()) { untracked(() => this.startNewSale()); }
      },
      { allowSignalWrites: true }
    );
  }

  /** Suma una unidad. Devuelve `false` si ya no queda stock para agregar. */
  add(product: Product): boolean {
    if (this.lastSale()) { this.startNewSale(); }
    if (!canAdd(this.lines(), product)) { return false; }

    this.state.update((lines) => addProduct(lines, product));
    this.onCartChanged();
    return true;
  }

  setQuantity(productId: number, quantity: number): void {
    this.state.update((lines) => setQuantity(lines, productId, quantity));
    this.onCartChanged();
  }

  remove(productId: number): void {
    this.state.update((lines) => removeLine(lines, productId));
    this.onCartChanged();
  }

  /** Precio y stock al día tras recargar el catálogo. No cambia lo que se va a vender. */
  refresh(catalog: Product[]): void {
    this.state.update((lines) => refreshProducts(lines, catalog));
  }

  startNewSale(): void {
    this.state.set([]);
    this.customer.reset({ name: '', phone: '', email: '', city: '' }, { emitEvent: false });
    this.lastSale.set(null);
    this.error.set(null);
    this.idempotencyKey = randomId();
  }

  /**
   * Registra la venta: una sola petición aunque se pulse dos veces.
   * `onSettled` corre al terminar (bien o mal), para recargar el catálogo.
   */
  checkout(onSettled?: () => void): void {
    if (!this.canSubmit()) { return; }
    if (this.customer.invalid) {
      this.customer.markAllAsTouched();
      this.error.set('Revisa los datos del cliente.');
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    this.api.create(this.buildRequest(), this.idempotencyKey).subscribe({
      next: (sale) => {
        this.saving.set(false);
        this.lastSale.set(sale);
        this.idempotencyKey = randomId();
        onSettled?.();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.handleError(error);
        onSettled?.();
      },
    });
  }

  private handleError(error: unknown): void {
    if (errorStatus(error) === 409 && errorCode(error) === ErrorCode.insufficientStock) {
      const details = errorBody(error)?.details as Partial<StockConflictDetails> | undefined;
      if (details?.productId !== undefined && details.available !== undefined) {
        this.state.update((lines) => setKnownStock(lines, Number(details.productId), Number(details.available)));
        const name = details.productName ?? 'un producto';
        this.error.set(
          details.available > 0
            ? `No hay stock suficiente de «${name}»: quedan ${details.available}. Ajusta la cantidad para continuar.`
            : `«${name}» se agotó mientras armabas la venta. Quítalo del carrito para continuar.`
        );
        return;
      }
    }

    // 400 con `customer.email` y similares: el error va junto al campo del cliente.
    if (applyServerErrors(this.customer, error, 'customer.')) {
      this.error.set('Revisa los datos del cliente.');
      return;
    }

    this.error.set(
      errorMessage(error, 'No pudimos registrar la venta. Inténtalo de nuevo: no se registrará dos veces.')
    );
  }

  private buildRequest(): NewSaleRequest {
    const value = this.customer.getRawValue();
    const customer: Partial<Customer> = {
      name: optionalText(value.name),
      phone: optionalText(value.phone),
      email: optionalText(value.email),
      city: optionalText(value.city),
    };
    const hasCustomer = Object.values(customer).some((field) => field !== null);
    return { customer: hasCustomer ? customer : null, items: toSaleItems(this.lines()) };
  }

  private onCartChanged(): void {
    this.idempotencyKey = randomId();
    this.error.set(null);
  }
}
