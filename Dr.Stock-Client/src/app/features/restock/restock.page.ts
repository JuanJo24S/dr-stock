import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductsApi } from '../../core/api/products.api';
import { loadable } from '../../core/data/loadable';
import { IntegerPipe } from '../../core/format/format.pipes';
import { formatInteger } from '../../core/format/money';
import { byUrgency, needsRestock, stockState, suggestedOrder } from '../../core/inventory/stock';
import { Product } from '../../core/models/product';
import { EmptyStateComponent, ErrorStateComponent, SlowNoticeComponent } from '../../shared/ui/states.component';
import { StockBadgeComponent } from '../../shared/ui/stock-badge.component';

interface RestockRow {
  product: Product;
  suggested: number;
}

/** Qué hay que pedir, empezando por lo más urgente. */
@Component({
  selector: 'app-restock-page',
  standalone: true,
  imports: [RouterLink, IntegerPipe, EmptyStateComponent, ErrorStateComponent, SlowNoticeComponent, StockBadgeComponent],
  template: `
    <div class="page">
      <header class="page-header">
        <div>
          <h1 class="page-title">Reposición</h1>
          <p class="page-subtitle">Productos en o por debajo de su stock mínimo, del más urgente al menos urgente.</p>
        </div>
      </header>

      <app-slow-notice [show]="products.slow()" />

      <section class="stat-grid" aria-label="Resumen de reposición">
        @for (stat of statCards(); track stat.label) {
          <div class="stat-card">
            <p class="stat-label">{{ stat.label }}</p>
            @if (products.initialLoading()) {
              <span class="skeleton mt-1 h-7 w-16" aria-hidden="true"></span>
              <span class="sr-only">Cargando</span>
            } @else {
              <p class="stat-value">{{ stat.value }}</p>
            }
            <p class="stat-context">{{ stat.context }}</p>
          </div>
        }
      </section>

      <section class="card-fill page-body" aria-labelledby="restock-title">
        <div class="card-header">
          <h2 class="card-title" id="restock-title">Por reponer</h2>
          <p class="text-xs text-fg-muted" id="suggested-help">
            «Sugerido pedir» completa el doble del stock mínimo, para tener margen hasta el próximo pedido.
          </p>
        </div>

        <div class="card-scroll">
          @if (products.initialLoading()) {
            <div class="space-y-3 p-4" aria-hidden="true">
              @for (row of skeletonRows; track row) { <div class="skeleton h-10 w-full"></div> }
            </div>
            <p class="sr-only" role="status">Cargando productos…</p>
          } @else if (products.failed()) {
            <app-error-state heading="No pudimos revisar el stock" (retry)="products.load()" />
          } @else if (rows().length === 0) {
            <app-empty-state
              icon="bi-check2-circle"
              heading="Todo en orden"
              message="Ningún producto está en o por debajo de su stock mínimo."
            >
              <a routerLink="/inventario" class="btn-secondary">Ir al inventario</a>
            </app-empty-state>
          } @else {
            <table class="table-base hidden md:table">
              <caption class="sr-only">Productos por reponer, del más urgente al menos urgente</caption>
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col" class="hidden lg:table-cell">Proveedor</th>
                  <th scope="col">Stock</th>
                  <th scope="col" class="text-right">Mínimo</th>
                  <th scope="col" class="text-right" aria-describedby="suggested-help">Sugerido pedir</th>
                </tr>
              </thead>
              <tbody>
                @for (row of rows(); track row.product.id) {
                  <tr>
                    <td>
                      <a class="font-medium text-fg hover:underline" routerLink="/inventario" [queryParams]="{ q: row.product.name }">
                        {{ row.product.name }}
                      </a>
                      @if (row.product.category) {
                        <p class="text-xs text-fg-muted">{{ row.product.category }}</p>
                      }
                    </td>
                    <td class="hidden lg:table-cell">{{ row.product.provider ?? '—' }}</td>
                    <td><app-stock-badge [stock]="row.product.stock" [minStock]="row.product.minStock" /></td>
                    <td class="num text-right">{{ row.product.minStock | integer }}</td>
                    <td class="num text-right font-semibold text-fg">{{ row.suggested | integer }}</td>
                  </tr>
                }
              </tbody>
            </table>

            <ul class="divide-y divide-divider md:hidden" aria-label="Productos por reponer">
              @for (row of rows(); track row.product.id) {
                <li class="px-4 py-3">
                  <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0">
                      <p class="font-medium text-fg">{{ row.product.name }}</p>
                      <p class="text-xs text-fg-muted">{{ row.product.provider ?? 'Sin proveedor' }}</p>
                    </div>
                    <app-stock-badge [stock]="row.product.stock" [minStock]="row.product.minStock" />
                  </div>
                  <p class="mt-2 text-sm text-fg-secondary">
                    Mínimo <span class="num">{{ row.product.minStock | integer }}</span> ·
                    Sugerido pedir <strong class="num text-fg">{{ row.suggested | integer }}</strong>
                  </p>
                </li>
              }
            </ul>
          }
        </div>
      </section>
    </div>
  `,
})
export default class RestockPage {
  private readonly api = inject(ProductsApi);

  protected readonly skeletonRows = [1, 2, 3, 4];
  protected readonly products = loadable(() => this.api.list());

  protected readonly rows = computed<RestockRow[]>(() =>
    (this.products.value() ?? [])
      .filter(needsRestock)
      .sort(byUrgency)
      .map((product) => ({ product, suggested: suggestedOrder(product) }))
  );

  protected readonly statCards = computed(() => {
    const failed = this.products.failed();
    const rows = this.rows();
    const total = this.products.value()?.length ?? 0;
    const out = rows.filter((row) => stockState(row.product) === 'out').length;
    const units = rows.reduce((sum, row) => sum + row.suggested, 0);
    const show = (value: number) => (failed ? '—' : formatInteger(value));

    return [
      { label: 'Por reponer', value: show(rows.length), context: 'Productos en o bajo su mínimo' },
      { label: 'Agotados', value: show(out), context: 'Sin unidades para vender' },
      { label: 'Unidades sugeridas', value: show(units), context: 'Suma de lo que conviene pedir' },
      { label: 'Al día', value: show(total - rows.length), context: 'Productos por encima de su mínimo' },
    ];
  });

  constructor() {
    this.products.load();
  }
}
