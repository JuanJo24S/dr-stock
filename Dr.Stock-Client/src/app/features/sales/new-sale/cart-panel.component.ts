import { Component, computed, inject, input, output, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { IntegerPipe, MoneyPipe } from '../../../core/format/format.pipes';
import { Sale } from '../../../core/models/sale';
import { ToastService } from '../../../core/ui/toast.service';
import { FieldErrorComponent, invalid } from '../../../shared/ui/field-error.component';
import { exceedsStock, lineSubtotal } from '../cart';
import { CartService } from '../cart.service';
import { ReceiptPdfService } from '../receipt-pdf.service';
import { customerName, receiptNumber } from '../receipt';

/**
 * Carrito y cierre de la venta. Se usa en la columna lateral (escritorio) y
 * dentro de una hoja inferior (móvil); el estado vive en `CartService`.
 */
@Component({
  selector: 'app-cart-panel',
  standalone: true,
  imports: [ReactiveFormsModule, IntegerPipe, MoneyPipe, FieldErrorComponent],
  template: `
    <div [class]="framed() ? 'card-fill' : 'flex flex-col'">
      @if (cart.lastSale(); as sale) {
        <!-- Confirmación: el carrito se conserva hasta empezar otra venta. -->
        <div class="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-10 text-center" role="status">
          <span class="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-success-tint text-2xl text-success">
            <i class="bi bi-check-lg" aria-hidden="true"></i>
          </span>
          <p class="text-lg font-semibold text-fg">Venta registrada</p>
          <p class="text-sm text-fg-secondary">
            N.º <span class="num">{{ number(sale.id) }}</span> · <span class="num font-semibold text-fg">{{ sale.total | money }}</span>
          </p>
          <p class="text-sm text-fg-muted">{{ client(sale) }}</p>
          <div class="mt-4 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <button type="button" class="btn-secondary" [disabled]="downloading()" (click)="download()">
              @if (downloading()) {
                <i class="bi bi-arrow-repeat motion-safe:animate-spin" aria-hidden="true"></i> Generando recibo…
              } @else {
                <i class="bi bi-file-earmark-arrow-down" aria-hidden="true"></i> Descargar recibo
              }
            </button>
            <button type="button" class="btn-primary" (click)="newSale.emit()">
              <i class="bi bi-plus-lg" aria-hidden="true"></i> Nueva venta
            </button>
          </div>
        </div>
      } @else {
        @if (framed()) {
          <div class="card-header">
            <h2 class="card-title">Carrito</h2>
            <span class="text-sm text-fg-muted">{{ unitsLabel() }}</span>
          </div>
        }

        <div [class]="framed() ? 'card-scroll' : ''">
          @if (cart.isEmpty()) {
            <div class="flex flex-col items-center px-4 py-10 text-center">
              <i class="bi bi-cart3 mb-2 text-3xl text-fg-muted" aria-hidden="true"></i>
              <p class="font-medium text-fg">El carrito está vacío</p>
              <p class="mt-1 text-sm text-fg-muted">Agrega productos desde el catálogo.</p>
            </div>
          } @else {
            <ul class="divide-y divide-divider" aria-label="Productos en el carrito">
              @for (line of cart.lines(); track line.product.id) {
                <li class="px-4 py-3 sm:px-5">
                  <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0">
                      <p class="font-medium text-fg">{{ line.product.name }}</p>
                      <p class="num text-xs text-fg-muted">{{ line.product.price | money }} c/u</p>
                    </div>
                    <p class="num shrink-0 font-semibold text-fg">{{ subtotal(line) | money }}</p>
                  </div>

                  <div class="mt-2 flex items-center justify-between gap-3">
                    <div class="inline-flex items-center rounded-control border border-control" role="group" [attr.aria-label]="'Cantidad de «' + line.product.name + '»'">
                      <button type="button" class="btn-ghost btn-icon rounded-r-none" [attr.aria-label]="'Quitar una unidad de «' + line.product.name + '»'"
                              [disabled]="cart.saving()" (click)="cart.setQuantity(line.product.id, line.quantity - 1)">
                        <i class="bi bi-dash-lg" aria-hidden="true"></i>
                      </button>
                      <output class="num min-w-10 text-center text-sm font-semibold text-fg" aria-live="polite">{{ line.quantity | integer }}</output>
                      <button type="button" class="btn-ghost btn-icon rounded-l-none" [attr.aria-label]="'Agregar una unidad de «' + line.product.name + '»'"
                              [disabled]="cart.saving() || line.quantity >= line.product.stock" (click)="cart.setQuantity(line.product.id, line.quantity + 1)">
                        <i class="bi bi-plus-lg" aria-hidden="true"></i>
                      </button>
                    </div>
                    <button type="button" class="btn-danger-ghost btn-sm" [disabled]="cart.saving()" (click)="cart.remove(line.product.id)">
                      <i class="bi bi-trash3" aria-hidden="true"></i> Quitar
                      <span class="sr-only">«{{ line.product.name }}»</span>
                    </button>
                  </div>

                  @if (overStock(line)) {
                    <p class="alert-warning mt-2">
                      <i class="bi bi-exclamation-triangle mt-0.5" aria-hidden="true"></i>
                      @if (line.product.stock > 0) {
                        Solo quedan {{ line.product.stock | integer }}. Baja la cantidad para continuar.
                      } @else {
                        Se agotó. Quítalo del carrito para continuar.
                      }
                    </p>
                  } @else if (line.quantity >= line.product.stock) {
                    <p class="mt-1 text-xs text-fg-muted">Llegaste al stock disponible.</p>
                  }
                </li>
              }
            </ul>

            <!-- Cliente (opcional) -->
            <details class="group border-t border-divider" [open]="customerExpanded()" (toggle)="onCustomerToggle($event)">
              <summary class="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm sm:px-5 [&::-webkit-details-marker]:hidden">
                <i class="bi bi-person text-fg-muted" aria-hidden="true"></i>
                <span class="text-fg-secondary">Cliente:</span>
                <span class="truncate font-medium text-fg">{{ customerLabel() }}</span>
                <span class="ml-auto text-xs font-medium text-brand-800">{{ customerExpanded() ? 'Ocultar' : 'Agregar datos' }}</span>
              </summary>
              <div class="grid gap-3 px-4 pb-4 sm:grid-cols-2 sm:px-5" [formGroup]="cart.customer">
                <div class="field sm:col-span-2">
                  <label class="field-label" [for]="id('name')">Nombre <span class="field-optional">(opcional)</span></label>
                  <input class="field-input" [id]="id('name')" formControlName="name" autocomplete="off" />
                </div>
                <div class="field">
                  <label class="field-label" [for]="id('phone')">Teléfono <span class="field-optional">(opcional)</span></label>
                  <input class="field-input" type="tel" inputmode="tel" [id]="id('phone')" formControlName="phone" autocomplete="off"
                         [attr.aria-invalid]="isInvalid(cart.customer.controls.phone)" [attr.aria-describedby]="id('phone-error')" />
                  <app-field-error [control]="cart.customer.controls.phone" [id]="id('phone-error')" />
                </div>
                <div class="field">
                  <label class="field-label" [for]="id('email')">Correo <span class="field-optional">(opcional)</span></label>
                  <input class="field-input" type="email" inputmode="email" [id]="id('email')" formControlName="email" autocomplete="off"
                         [attr.aria-invalid]="isInvalid(cart.customer.controls.email)" [attr.aria-describedby]="id('email-error')" />
                  <app-field-error [control]="cart.customer.controls.email" [id]="id('email-error')" />
                </div>
                <div class="field sm:col-span-2">
                  <label class="field-label" [for]="id('city')">Ciudad <span class="field-optional">(opcional)</span></label>
                  <input class="field-input" [id]="id('city')" formControlName="city" autocomplete="off" />
                </div>
              </div>
            </details>
          }
        </div>

        <div class="border-t border-divider bg-surface px-4 py-3 sm:px-5" [class.sticky]="!framed()" [class.bottom-0]="!framed()">
          @if (cart.error(); as error) {
            <p class="alert-danger mb-3" role="alert">
              <i class="bi bi-exclamation-circle mt-0.5" aria-hidden="true"></i>{{ error }}
            </p>
          }
          <div class="mb-3 flex items-baseline justify-between gap-3">
            <span class="text-sm text-fg-secondary">Total</span>
            <span class="num text-2xl font-semibold text-fg">{{ cart.total() | money }}</span>
          </div>
          <button type="button" class="btn-primary w-full" [disabled]="!cart.canSubmit()" (click)="checkout.emit()">
            @if (cart.saving()) {
              <i class="bi bi-arrow-repeat motion-safe:animate-spin" aria-hidden="true"></i> Registrando venta…
            } @else {
              Registrar venta · {{ cart.total() | money }}
            }
          </button>
        </div>
      }
    </div>
  `,
})
export class CartPanelComponent {
  protected readonly cart = inject(CartService);
  private readonly receipts = inject(ReceiptPdfService);
  private readonly toast = inject(ToastService);

  /** `true` en la columna de escritorio (tarjeta propia); `false` dentro de la hoja. */
  readonly framed = input(true);
  /** Prefijo de ids, para que las dos ubicaciones nunca choquen. */
  readonly idPrefix = input('cart');

  readonly checkout = output<void>();
  readonly newSale = output<void>();

  protected readonly downloading = signal(false);
  protected readonly customerOpen = signal(false);
  protected readonly isInvalid = invalid;
  protected readonly subtotal = lineSubtotal;
  protected readonly overStock = exceedsStock;
  protected readonly number = receiptNumber;

  protected readonly unitsLabel = computed(() => {
    const units = this.cart.units();
    return units === 1 ? '1 unidad' : `${units} unidades`;
  });

  /** El formulario no es una señal: se lee en cada detección de cambios. */
  protected customerLabel(): string {
    return customerName({ name: this.cart.customer.controls.name.value, phone: null, email: null, city: null });
  }

  /** Con un dato mal escrito, la sección se abre sola para mostrar el error. */
  protected customerExpanded(): boolean {
    return this.customerOpen() || (this.cart.customer.invalid && this.cart.customer.touched);
  }

  protected client(sale: Sale): string {
    return `Cliente: ${customerName(sale.customer)}`;
  }

  protected id(field: string): string {
    return `${this.idPrefix()}-customer-${field}`;
  }

  protected onCustomerToggle(event: Event): void {
    this.customerOpen.set((event.target as HTMLDetailsElement).open);
  }

  protected async download(): Promise<void> {
    const sale = this.cart.lastSale();
    if (!sale || this.downloading()) { return; }

    this.downloading.set(true);
    try {
      await this.receipts.download(sale);
    } catch {
      this.toast.error('No pudimos generar el recibo. Inténtalo de nuevo.');
    } finally {
      this.downloading.set(false);
    }
  }
}
