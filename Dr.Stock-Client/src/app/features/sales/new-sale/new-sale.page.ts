import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BusinessApi } from '../../../core/api/business.api';
import { ProductsApi } from '../../../core/api/products.api';
import { SessionService } from '../../../core/auth/session.service';
import { loadable } from '../../../core/data/loadable';
import { IntegerPipe, MoneyPipe } from '../../../core/format/format.pipes';
import { Product } from '../../../core/models/product';
import { matchesQuery } from '../../../core/text/normalize';
import { DESKTOP_QUERY, mediaQuery } from '../../../core/ui/media-query';
import { DialogComponent } from '../../../shared/ui/dialog/dialog.component';
import { SearchFieldComponent } from '../../../shared/ui/search-field.component';
import { EmptyStateComponent, ErrorStateComponent, SlowNoticeComponent } from '../../../shared/ui/states.component';
import { StockBadgeComponent } from '../../../shared/ui/stock-badge.component';
import { canAdd, quantityInCart } from '../cart';
import { CartService } from '../cart.service';
import { receiptNumber } from '../receipt';
import { CartPanelComponent } from './cart-panel.component';

/** Con más resultados que estos se pide afinar la búsqueda en vez de pintar cientos de filas. */
const MAX_RESULTS = 60;

/** Punto de venta: catálogo a la izquierda, carrito a la derecha (o en una hoja en móvil). */
@Component({
  selector: 'app-new-sale-page',
  standalone: true,
  imports: [
    RouterLink,
    IntegerPipe,
    MoneyPipe,
    DialogComponent,
    SearchFieldComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    SlowNoticeComponent,
    StockBadgeComponent,
    CartPanelComponent,
  ],
  template: `
    <div class="flex flex-col gap-4 pb-20 lg:h-full lg:pb-0">
      @if (businessMissing()) {
        <p class="alert-warning shrink-0">
          <i class="bi bi-info-circle mt-0.5" aria-hidden="true"></i>
          <span>
            Los recibos saldrán sin los datos del negocio (nombre, dirección y teléfono).
            @if (isAdmin()) {
              <a routerLink="/admin/empresa" class="font-semibold underline underline-offset-2">Configurarlos</a>
            } @else {
              Pídele a un administrador que los configure.
            }
          </span>
        </p>
      }

      <app-slow-notice [show]="catalog.slow()" />

      <div class="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
        <!-- Catálogo -->
        <section class="card-fill" aria-labelledby="catalog-title">
          <div class="card-header">
            <h2 class="card-title" id="catalog-title">Catálogo</h2>
            <div class="w-full sm:max-w-xs">
              <app-search-field
                label="Buscar productos para vender"
                placeholder="Nombre o categoría"
                [(value)]="query"
                (enter)="addSingleMatch()"
              />
            </div>
          </div>

          <p class="sr-only" aria-live="polite">{{ announcement() }}</p>

          <div class="card-scroll">
            @if (catalog.initialLoading()) {
              <div class="space-y-3 p-4" aria-hidden="true">
                @for (row of skeletonRows; track row) { <div class="skeleton h-12 w-full"></div> }
              </div>
              <p class="sr-only" role="status">Cargando catálogo…</p>
            } @else if (catalog.failed()) {
              <app-error-state heading="No pudimos cargar el catálogo" (retry)="catalog.load()" />
            } @else if (products().length === 0) {
              <app-empty-state icon="bi-box-seam" heading="No hay productos para vender" message="Crea productos en Inventario para empezar.">
                <a routerLink="/inventario" class="btn-secondary">Ir al inventario</a>
              </app-empty-state>
            } @else if (matches().length === 0) {
              <app-empty-state icon="bi-search" heading="Ningún producto coincide" message="Prueba con otra palabra." />
            } @else {
              <ul class="divide-y divide-divider" aria-label="Productos del catálogo">
                @for (product of shown(); track product.id) {
                  <li class="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                    <div class="min-w-0 flex-1">
                      <p class="truncate font-medium text-fg">{{ product.name }}</p>
                      <div class="mt-0.5 flex flex-wrap items-center gap-2 text-sm">
                        <span class="num font-semibold text-fg">{{ product.price | money }}</span>
                        <app-stock-badge [stock]="product.stock" [minStock]="product.minStock" [compact]="true" />
                        @if (inCart(product); as quantity) {
                          <span class="chip-neutral"><i class="bi bi-cart-check" aria-hidden="true"></i>{{ quantity | integer }} en el carrito</span>
                        }
                      </div>
                    </div>
                    @if (product.stock <= 0) {
                      <button type="button" class="btn-secondary btn-sm" disabled>Agotado</button>
                    } @else if (!addable(product)) {
                      <button type="button" class="btn-secondary btn-sm" disabled>Sin más stock</button>
                    } @else {
                      <button type="button" class="btn-tonal btn-sm" [attr.aria-label]="'Agregar «' + product.name + '»'" (click)="add(product)">
                        <i class="bi bi-plus-lg" aria-hidden="true"></i> Agregar
                      </button>
                    }
                  </li>
                }
              </ul>
              @if (matches().length > shown().length) {
                <p class="px-4 py-3 text-center text-sm text-fg-muted">
                  Se muestran {{ shown().length }} de {{ matches().length | integer }}. Escribe en la búsqueda para encontrar el resto.
                </p>
              }
            }
          </div>
        </section>

        <!-- Carrito en escritorio -->
        @if (isDesktop()) {
          <app-cart-panel idPrefix="cart-desktop" (checkout)="checkout()" (newSale)="newSale()" />
        }
      </div>
    </div>

    <!-- Resumen fijo y carrito en hoja (móvil y tableta) -->
    @if (!isDesktop()) {
      <div class="fixed inset-x-0 bottom-[calc(3.5rem+var(--safe-bottom))] z-20 border-t border-divider bg-surface px-4 py-2 shadow-popover md:bottom-0">
        <div class="mx-auto flex max-w-3xl items-center gap-3">
          <p class="min-w-0 flex-1 text-sm">
            @if (cart.lastSale(); as sale) {
              <span class="font-medium text-success">Venta N.º {{ number(sale.id) }} registrada</span>
            } @else {
              <span class="text-fg-secondary">{{ unitsLabel() }}</span>
              <span class="num ml-2 font-semibold text-fg">{{ cart.total() | money }}</span>
            }
          </p>
          <button type="button" class="btn-primary btn-sm" [disabled]="cart.isEmpty() && !cart.lastSale()" (click)="sheetOpen.set(true)">
            <i class="bi bi-cart3" aria-hidden="true"></i> {{ cart.lastSale() ? 'Ver venta' : 'Ver carrito' }}
          </button>
        </div>
      </div>

      <app-dialog heading="Carrito" [open]="sheetOpen()" [sheet]="true" [busy]="cart.saving()" (closed)="sheetOpen.set(false)">
        <div class="-mx-5 -my-4">
          <app-cart-panel idPrefix="cart-sheet" [framed]="false" (checkout)="checkout()" (newSale)="newSale()" />
        </div>
      </app-dialog>
    }
  `,
})
export default class NewSalePage {
  private readonly productsApi = inject(ProductsApi);
  private readonly businessApi = inject(BusinessApi);
  protected readonly cart = inject(CartService);
  protected readonly isAdmin = inject(SessionService).isAdmin;

  protected readonly skeletonRows = [1, 2, 3, 4, 5];
  protected readonly isDesktop = mediaQuery(DESKTOP_QUERY);
  protected readonly number = receiptNumber;

  protected readonly catalog = loadable(() => this.productsApi.list());
  private readonly business = loadable(() => this.businessApi.get());

  protected readonly query = signal('');
  protected readonly sheetOpen = signal(false);
  protected readonly announcement = signal('');

  protected readonly products = computed(() =>
    [...(this.catalog.value() ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'es-CO', { sensitivity: 'base' }))
  );
  protected readonly matches = computed(() => {
    const query = this.query();
    return this.products().filter((p) => matchesQuery(query, [p.name, p.category, p.description]));
  });
  protected readonly shown = computed(() => this.matches().slice(0, MAX_RESULTS));

  /** Solo si se sabe con certeza (404): un error al consultarlo no es "sin configurar". */
  protected readonly businessMissing = computed(() => this.business.status() === 'ready' && this.business.value() === null);

  protected readonly unitsLabel = computed(() => {
    const units = this.cart.units();
    if (units === 0) { return 'Carrito vacío'; }
    return units === 1 ? '1 unidad' : `${units} unidades`;
  });

  constructor() {
    this.catalog.load();
    this.business.load();

    // Precio y stock del carrito al día con cada catálogo nuevo.
    effect(() => {
      const products = this.catalog.value();
      if (products) { untracked(() => this.cart.refresh(products)); }
    });

    // Al pasar a escritorio el carrito ya se ve en su columna.
    effect(() => {
      if (this.isDesktop()) { untracked(() => this.sheetOpen.set(false)); }
    }, { allowSignalWrites: true });
  }

  protected inCart(product: Product): number {
    return quantityInCart(this.cart.lines(), product.id);
  }

  protected addable(product: Product): boolean {
    return canAdd(this.cart.lines(), product);
  }

  protected add(product: Product): void {
    if (this.cart.add(product)) {
      this.announcement.set(`«${product.name}» agregado. ${this.inCart(product)} en el carrito.`);
    }
  }

  /** Enter con un único resultado lo agrega, como haría un lector de códigos de barras. */
  protected addSingleMatch(): void {
    const matches = this.matches();
    if (matches.length !== 1) { return; }

    const [product] = matches;
    if (this.addable(product)) {
      this.add(product);
      this.query.set('');
    } else {
      this.announcement.set(`No queda stock de «${product.name}» para agregar.`);
    }
  }

  protected checkout(): void {
    this.cart.checkout(() => this.catalog.load());
  }

  protected newSale(): void {
    this.cart.startNewSale();
    this.sheetOpen.set(false);
    this.announcement.set('Carrito vacío. Lista para una nueva venta.');
  }
}
