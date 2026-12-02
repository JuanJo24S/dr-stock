import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SalesApi } from '../../../core/api/sales.api';
import { loadable } from '../../../core/data/loadable';
import { DateTimePipe, IntegerPipe, MoneyPipe } from '../../../core/format/format.pipes';
import { Sale } from '../../../core/models/sale';
import { ToastService } from '../../../core/ui/toast.service';
import { EmptyStateComponent, ErrorStateComponent, SlowNoticeComponent } from '../../../shared/ui/states.component';
import { ReceiptPdfService } from '../receipt-pdf.service';
import { customerName, receiptNumber } from '../receipt';

/** Cuántas ventas recientes se listan. */
const HISTORY_LIMIT = 50;

@Component({
  selector: 'app-sales-history-page',
  standalone: true,
  imports: [RouterLink, DateTimePipe, IntegerPipe, MoneyPipe, EmptyStateComponent, ErrorStateComponent, SlowNoticeComponent],
  template: `
    <div class="flex flex-col gap-4 lg:h-full">
      <app-slow-notice [show]="sales.slow()" />

      <section class="card-fill" aria-labelledby="history-title">
        <div class="card-header">
          <h2 class="card-title" id="history-title">Últimas ventas</h2>
          @if (sales.value(); as list) {
            <span class="text-sm text-fg-muted">
              {{ list.length === limit ? 'Las ' + limit + ' más recientes' : list.length + (list.length === 1 ? ' venta' : ' ventas') }}
            </span>
          }
        </div>

        <div class="card-scroll">
          @if (sales.initialLoading()) {
            <div class="space-y-3 p-4" aria-hidden="true">
              @for (row of skeletonRows; track row) { <div class="skeleton h-10 w-full"></div> }
            </div>
            <p class="sr-only" role="status">Cargando ventas…</p>
          } @else if (sales.failed()) {
            <app-error-state heading="No pudimos cargar las ventas" (retry)="sales.load()" />
          } @else if (list().length === 0) {
            <app-empty-state icon="bi-receipt" heading="Todavía no hay ventas" message="Las ventas que registres aparecerán aquí con su recibo.">
              <a routerLink="/ventas" class="btn-primary"><i class="bi bi-plus-lg" aria-hidden="true"></i> Registrar una venta</a>
            </app-empty-state>
          } @else {
            <table class="table-base hidden md:table">
              <caption class="sr-only">Últimas ventas registradas</caption>
              <thead>
                <tr>
                  <th scope="col">N.º</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Cliente</th>
                  <th scope="col" class="hidden lg:table-cell">Atendió</th>
                  <th scope="col" class="text-right">Unidades</th>
                  <th scope="col" class="text-right">Total</th>
                  <th scope="col"><span class="sr-only">Recibo</span></th>
                </tr>
              </thead>
              <tbody>
                @for (sale of list(); track sale.id) {
                  <tr>
                    <td class="num font-medium text-fg">{{ number(sale.id) }}</td>
                    <td class="whitespace-nowrap">{{ sale.createdAt | dateTime }}</td>
                    <td>{{ client(sale) }}</td>
                    <td class="hidden lg:table-cell">{{ sale.seller }}</td>
                    <td class="num text-right">{{ units(sale) | integer }}</td>
                    <td class="num text-right font-semibold text-fg">{{ sale.total | money }}</td>
                    <td class="text-right">
                      <button type="button" class="btn-ghost btn-sm" [disabled]="downloadingId() === sale.id"
                              [attr.aria-label]="'Descargar recibo N.º ' + number(sale.id)" (click)="download(sale)">
                        @if (downloadingId() === sale.id) {
                          <i class="bi bi-arrow-repeat motion-safe:animate-spin" aria-hidden="true"></i>
                        } @else {
                          <i class="bi bi-file-earmark-arrow-down" aria-hidden="true"></i>
                        }
                        Recibo
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>

            <ul class="divide-y divide-divider md:hidden" aria-label="Últimas ventas registradas">
              @for (sale of list(); track sale.id) {
                <li class="flex items-center gap-3 px-4 py-3">
                  <div class="min-w-0 flex-1">
                    <p class="font-medium text-fg">
                      N.º <span class="num">{{ number(sale.id) }}</span> · <span class="num">{{ sale.total | money }}</span>
                    </p>
                    <p class="text-xs text-fg-muted">{{ sale.createdAt | dateTime }} · {{ client(sale) }}</p>
                  </div>
                  <button type="button" class="btn-ghost btn-icon" [disabled]="downloadingId() === sale.id"
                          [attr.aria-label]="'Descargar recibo N.º ' + number(sale.id)" (click)="download(sale)">
                    @if (downloadingId() === sale.id) {
                      <i class="bi bi-arrow-repeat motion-safe:animate-spin" aria-hidden="true"></i>
                    } @else {
                      <i class="bi bi-file-earmark-arrow-down" aria-hidden="true"></i>
                    }
                  </button>
                </li>
              }
            </ul>
          }
        </div>
      </section>
    </div>
  `,
})
export default class SalesHistoryPage {
  private readonly api = inject(SalesApi);
  private readonly receipts = inject(ReceiptPdfService);
  private readonly toast = inject(ToastService);

  protected readonly limit = HISTORY_LIMIT;
  protected readonly skeletonRows = [1, 2, 3, 4, 5];
  protected readonly number = receiptNumber;
  protected readonly sales = loadable(() => this.api.list(HISTORY_LIMIT));
  protected readonly list = computed(() => this.sales.value() ?? []);
  protected readonly downloadingId = signal<number | null>(null);

  constructor() {
    this.sales.load();
  }

  protected client(sale: Sale): string {
    return customerName(sale.customer);
  }

  protected units(sale: Sale): number {
    return sale.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  protected async download(sale: Sale): Promise<void> {
    if (this.downloadingId() !== null) { return; }

    this.downloadingId.set(sale.id);
    try {
      await this.receipts.download(sale);
    } catch {
      this.toast.error('No pudimos generar el recibo. Inténtalo de nuevo.');
    } finally {
      this.downloadingId.set(null);
    }
  }
}
