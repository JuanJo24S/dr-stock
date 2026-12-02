import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { errorMessage } from '../../core/api/api-error';
import { ProductsApi } from '../../core/api/products.api';
import { SessionService } from '../../core/auth/session.service';
import { loadable } from '../../core/data/loadable';
import { IntegerPipe, MoneyPipe } from '../../core/format/format.pipes';
import { formatInteger, formatMoney } from '../../core/format/money';
import { Product } from '../../core/models/product';
import { normalizeText } from '../../core/text/normalize';
import { syncQueryParams } from '../../core/ui/query-params';
import { ToastService } from '../../core/ui/toast.service';
import { ConfirmDialogComponent } from '../../shared/ui/dialog/confirm-dialog.component';
import { PagerComponent, pageCount, pageSlice } from '../../shared/ui/pager.component';
import { SearchFieldComponent } from '../../shared/ui/search-field.component';
import { EmptyStateComponent, ErrorStateComponent, SlowNoticeComponent } from '../../shared/ui/states.component';
import { StockBadgeComponent } from '../../shared/ui/stock-badge.component';
import {
  STOCK_FILTERS,
  StockFilter,
  byName,
  inventoryStats,
  matchesProductQuery,
  matchesStockFilter,
  parseStockFilter,
} from './inventory-filter';
import { ProductFormDialogComponent } from './product-form-dialog.component';

@Component({
  selector: 'app-inventory-page',
  standalone: true,
  imports: [
    IntegerPipe,
    MoneyPipe,
    ConfirmDialogComponent,
    PagerComponent,
    SearchFieldComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    SlowNoticeComponent,
    StockBadgeComponent,
    ProductFormDialogComponent,
  ],
  template: `
    <div class="page">
      <header class="page-header">
        <div>
          <h1 class="page-title">Inventario</h1>
          <p class="page-subtitle">Productos, precios y existencias.</p>
        </div>
        <button type="button" class="btn-primary" (click)="openCreate()">
          <i class="bi bi-plus-lg" aria-hidden="true"></i> Nuevo producto
        </button>
      </header>

      <app-slow-notice [show]="products.slow()" />

      <!-- Cifras -->
      <section class="stat-grid" aria-label="Resumen del inventario">
        @for (stat of statCards(); track stat.label) {
          <div class="stat-card">
            <p class="stat-label">{{ stat.label }}</p>
            @if (products.initialLoading()) {
              <span class="skeleton mt-1 h-7 w-20" aria-hidden="true"></span>
              <span class="sr-only">Cargando</span>
            } @else {
              <p class="stat-value" [class.text-warning]="stat.tone === 'warning' && stat.raw > 0" [class.text-danger]="stat.tone === 'danger' && stat.raw > 0">
                {{ stat.value }}
              </p>
            }
            <p class="stat-context">{{ stat.context }}</p>
          </div>
        }
      </section>

      <!-- Tabla -->
      <section class="card-fill page-body" aria-labelledby="inventory-list-title">
        <div class="card-header">
          <h2 class="sr-only" id="inventory-list-title">Productos</h2>
          <div class="w-full sm:max-w-xs">
            <app-search-field label="Buscar productos" placeholder="Nombre, categoría o proveedor" [(value)]="query" />
          </div>
          <div class="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado de stock">
            @for (option of filters; track option.value) {
              <button type="button" class="filter-chip" [attr.aria-pressed]="filter() === option.value" (click)="setFilter(option.value)">
                {{ option.label }}
                @if (products.value() && option.value !== 'todos') {
                  <span class="num text-xs text-fg-muted">{{ countFor(option.value) | integer }}</span>
                }
              </button>
            }
          </div>
        </div>

        <div class="card-scroll">
          @if (products.initialLoading()) {
            <div class="space-y-3 p-4" aria-hidden="true">
              @for (row of skeletonRows; track row) { <div class="skeleton h-10 w-full"></div> }
            </div>
            <p class="sr-only" role="status">Cargando productos…</p>
          } @else if (products.failed()) {
            <app-error-state heading="No pudimos cargar el inventario" (retry)="products.load()" />
          } @else if (allProducts().length === 0) {
            <app-empty-state icon="bi-box-seam" heading="Todavía no hay productos" message="Crea el primero para empezar a vender y controlar el stock.">
              <button type="button" class="btn-primary" (click)="openCreate()">
                <i class="bi bi-plus-lg" aria-hidden="true"></i> Nuevo producto
              </button>
            </app-empty-state>
          } @else if (visible().length === 0) {
            <app-empty-state icon="bi-search" heading="Ningún producto coincide" message="Prueba con otra palabra o quita el filtro de estado.">
              <button type="button" class="btn-secondary" (click)="clearFilters()">Quitar filtros</button>
            </app-empty-state>
          } @else {
            <!-- Escritorio y tableta -->
            <table class="table-base hidden md:table">
              <caption class="sr-only">Productos del inventario</caption>
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col" class="hidden lg:table-cell">Categoría</th>
                  <th scope="col" class="hidden lg:table-cell">Proveedor</th>
                  <th scope="col" class="text-right">Precio</th>
                  <th scope="col">Stock</th>
                  <th scope="col"><span class="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                @for (product of pageItems(); track product.id) {
                  <tr>
                    <td class="max-w-xs">
                      <p class="truncate font-medium text-fg">{{ product.name }}</p>
                      @if (product.description) {
                        <p class="truncate text-xs text-fg-muted">{{ product.description }}</p>
                      }
                    </td>
                    <td class="hidden lg:table-cell">{{ product.category ?? '—' }}</td>
                    <td class="hidden lg:table-cell">{{ product.provider ?? '—' }}</td>
                    <td class="num text-right text-fg">{{ product.price | money }}</td>
                    <td><app-stock-badge [stock]="product.stock" [minStock]="product.minStock" /></td>
                    <td>
                      <div class="flex justify-end gap-1">
                        <button type="button" class="btn-ghost btn-sm" [attr.aria-label]="'Editar «' + product.name + '»'" (click)="openEdit(product)">
                          <i class="bi bi-pencil" aria-hidden="true"></i><span class="hidden xl:inline">Editar</span>
                        </button>
                        @if (isAdmin()) {
                          <button type="button" class="btn-danger-ghost btn-sm" [attr.aria-label]="'Eliminar «' + product.name + '»'" (click)="askDelete(product)">
                            <i class="bi bi-trash3" aria-hidden="true"></i>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>

            <!-- Móvil -->
            <ul class="divide-y divide-divider md:hidden" aria-label="Productos del inventario">
              @for (product of pageItems(); track product.id) {
                <li class="flex items-start gap-3 px-4 py-3">
                  <div class="min-w-0 flex-1">
                    <p class="font-medium text-fg">{{ product.name }}</p>
                    <p class="text-xs text-fg-muted">{{ product.category ?? 'Sin categoría' }}</p>
                    <div class="mt-2 flex flex-wrap items-center gap-2">
                      <span class="num text-sm font-semibold text-fg">{{ product.price | money }}</span>
                      <app-stock-badge [stock]="product.stock" [minStock]="product.minStock" />
                    </div>
                  </div>
                  <button type="button" class="btn-ghost btn-icon" [attr.aria-label]="'Editar «' + product.name + '»'" (click)="openEdit(product)">
                    <i class="bi bi-pencil" aria-hidden="true"></i>
                  </button>
                  @if (isAdmin()) {
                    <button type="button" class="btn-danger-ghost btn-icon" [attr.aria-label]="'Eliminar «' + product.name + '»'" (click)="askDelete(product)">
                      <i class="bi bi-trash3" aria-hidden="true"></i>
                    </button>
                  }
                </li>
              }
            </ul>
          }
        </div>

        @if (visible().length > 0) {
          <div class="card-footer justify-center">
            <p class="mr-auto text-sm text-fg-muted" aria-live="polite">
              {{ visible().length | integer }} {{ visible().length === 1 ? 'producto' : 'productos' }}
            </p>
            <app-pager [page]="page()" [total]="visible().length" (pageChange)="setPage($event)" />
          </div>
        }
      </section>
    </div>

    <app-product-form-dialog
      [open]="formOpen()"
      [product]="editing()"
      [categories]="categories()"
      [providers]="providers()"
      (saved)="onSaved($event.product, $event.created)"
      (closed)="formOpen.set(false)"
    />

    <app-confirm-dialog
      [open]="deleting() !== null"
      [heading]="'¿Eliminar «' + (deleting()?.name ?? '') + '»?'"
      message="Se quitará del inventario y no se podrá vender. Las ventas ya registradas conservan su nombre y precio."
      confirmLabel="Eliminar producto"
      busyLabel="Eliminando…"
      [busy]="deleteBusy()"
      [error]="deleteError()"
      (confirmed)="confirmDelete()"
      (cancelled)="cancelDelete()"
    />
  `,
})
export default class InventoryPage {
  private readonly api = inject(ProductsApi);
  private readonly toast = inject(ToastService);
  private readonly session = inject(SessionService);
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;

  protected readonly filters = STOCK_FILTERS;
  protected readonly skeletonRows = [1, 2, 3, 4, 5, 6];
  protected readonly isAdmin = this.session.isAdmin;

  protected readonly products = loadable(() => this.api.list());
  protected readonly query = signal(this.params.get('q') ?? '');
  protected readonly filter = signal<StockFilter>(parseStockFilter(this.params.get('estado')));
  /** Página pedida para una combinación de búsqueda y filtro; al cambiarlas se vuelve a la primera. */
  private readonly pageRequest = signal({ key: '', page: 1 });

  protected readonly allProducts = computed(() => [...(this.products.value() ?? [])].sort(byName));
  protected readonly stats = computed(() => inventoryStats(this.allProducts()));

  protected readonly visible = computed(() => {
    const query = this.query();
    const filter = this.filter();
    return this.allProducts().filter((p) => matchesStockFilter(p, filter) && matchesProductQuery(p, query));
  });

  /** Si la lista se achica (búsqueda, borrado) la página no puede quedar fuera de rango. */
  private readonly listKey = computed(() => `${this.filter()}|${normalizeText(this.query())}`);
  protected readonly page = computed(() => {
    const request = this.pageRequest();
    const page = request.key === this.listKey() ? request.page : 1;
    return Math.min(page, pageCount(this.visible().length));
  });
  protected readonly pageItems = computed(() => pageSlice(this.visible(), this.page()));

  protected readonly categories = computed(() => distinct(this.allProducts().map((p) => p.category)));
  protected readonly providers = computed(() => distinct(this.allProducts().map((p) => p.provider)));

  protected readonly statCards = computed(() => {
    const failed = this.products.failed();
    const stats = this.stats();
    const show = (value: string) => (failed ? '—' : value);
    return [
      { label: 'Productos', value: show(formatInteger(stats.products)), raw: stats.products, tone: 'neutral', context: 'Registrados en el inventario' },
      { label: 'Valor del inventario', value: show(formatMoney(stats.value)), raw: stats.value, tone: 'neutral', context: 'A precio de venta' },
      { label: 'Stock bajo', value: show(formatInteger(stats.low)), raw: stats.low, tone: 'warning', context: 'En o por debajo de su mínimo' },
      { label: 'Agotados', value: show(formatInteger(stats.out)), raw: stats.out, tone: 'danger', context: 'Sin unidades disponibles' },
    ];
  });

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Product | null>(null);

  protected readonly deleting = signal<Product | null>(null);
  protected readonly deleteBusy = signal(false);
  protected readonly deleteError = signal<string | null>(null);

  constructor() {
    this.products.load();
    syncQueryParams(() => ({
      q: this.query().trim() || null,
      estado: this.filter() === 'todos' ? null : this.filter(),
    }));
  }

  protected countFor(filter: StockFilter): number {
    return filter === 'bajo' ? this.stats().low : this.stats().out;
  }

  protected setFilter(filter: StockFilter): void {
    this.filter.set(filter);
  }

  protected setPage(page: number): void {
    this.pageRequest.set({ key: this.listKey(), page });
  }

  protected clearFilters(): void {
    this.query.set('');
    this.setFilter('todos');
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.formOpen.set(true);
  }

  protected openEdit(product: Product): void {
    this.editing.set(product);
    this.formOpen.set(true);
  }

  protected onSaved(product: Product, created: boolean): void {
    this.products.update((list) => {
      const current = list ?? [];
      return created ? [...current, product] : current.map((p) => (p.id === product.id ? product : p));
    });
    this.formOpen.set(false);
    this.toast.success(created ? `Producto «${product.name}» creado.` : `Cambios guardados en «${product.name}».`);
  }

  protected askDelete(product: Product): void {
    this.deleteError.set(null);
    this.deleting.set(product);
  }

  protected cancelDelete(): void {
    if (!this.deleteBusy()) { this.deleting.set(null); }
  }

  /** Sin borrado optimista: la fila se va solo cuando el servidor lo confirma. */
  protected confirmDelete(): void {
    const product = this.deleting();
    if (!product || this.deleteBusy()) { return; }

    this.deleteBusy.set(true);
    this.deleteError.set(null);
    this.api.delete(product.id).subscribe({
      next: () => {
        this.deleteBusy.set(false);
        this.deleting.set(null);
        this.products.update((list) => (list ?? []).filter((p) => p.id !== product.id));
        this.toast.success(`Producto «${product.name}» eliminado.`);
      },
      error: (error: unknown) => {
        this.deleteBusy.set(false);
        this.deleteError.set(errorMessage(error, 'No pudimos eliminar el producto. Inténtalo de nuevo.'));
      },
    });
  }
}

function distinct(values: (string | null)[]): string[] {
  const unique = new Set(values.filter((value): value is string => !!value?.trim()));
  return [...unique].sort((a, b) => a.localeCompare(b, 'es-CO', { sensitivity: 'base' }));
}

