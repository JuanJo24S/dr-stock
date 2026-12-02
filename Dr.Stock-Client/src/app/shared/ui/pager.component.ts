import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IntegerPipe } from '../../core/format/format.pipes';

/** Tamaño de página común a todas las tablas. */
export const PAGE_SIZE = 20;

export function pageCount(total: number, size = PAGE_SIZE): number {
  return Math.max(Math.ceil(total / size), 1);
}

export function pageSlice<T>(items: T[], page: number, size = PAGE_SIZE): T[] {
  const start = (page - 1) * size;
  return items.slice(start, start + size);
}

/**
 * Paginación sencilla: anterior, posición y siguiente. Con listas locales de
 * cientos de filas no hace falta saltar a una página concreta.
 */
@Component({
  selector: 'app-pager',
  standalone: true,
  imports: [IntegerPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pages() > 1) {
      <nav class="flex items-center justify-between gap-3 text-sm" aria-label="Paginación">
        <button type="button" class="btn-ghost btn-sm" [disabled]="page() <= 1" (click)="pageChange.emit(page() - 1)">
          <i class="bi bi-chevron-left" aria-hidden="true"></i> Anterior
        </button>
        <p class="text-fg-muted" aria-live="polite">
          {{ from() | integer }}–{{ to() | integer }} de {{ total() | integer }}
        </p>
        <button type="button" class="btn-ghost btn-sm" [disabled]="page() >= pages()" (click)="pageChange.emit(page() + 1)">
          Siguiente <i class="bi bi-chevron-right" aria-hidden="true"></i>
        </button>
      </nav>
    }
  `,
})
export class PagerComponent {
  readonly page = input.required<number>();
  readonly total = input.required<number>();
  readonly size = input(PAGE_SIZE);
  readonly pageChange = output<number>();

  protected readonly pages = computed(() => pageCount(this.total(), this.size()));
  protected readonly from = computed(() => (this.page() - 1) * this.size() + 1);
  protected readonly to = computed(() => Math.min(this.page() * this.size(), this.total()));
}
