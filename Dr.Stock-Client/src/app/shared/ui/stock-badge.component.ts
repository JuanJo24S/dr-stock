import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { STOCK_LABELS, stockState } from '../../core/inventory/stock';
import { IntegerPipe } from '../../core/format/format.pipes';

/**
 * Estado de stock: ícono + cantidad + palabra. Es el mismo distintivo en
 * todas las pantallas, para que se lea igual en inventario, ventas y reposición.
 */
@Component({
  selector: 'app-stock-badge',
  standalone: true,
  imports: [IntegerPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span [class]="label().chip">
      <i class="bi" [class]="label().icon" aria-hidden="true"></i>
      <span class="num">{{ stock() | integer }}</span>
      <span [class.sr-only]="compact()">· {{ label().text }}</span>
    </span>
  `,
})
export class StockBadgeComponent {
  readonly stock = input.required<number>();
  readonly minStock = input.required<number>();
  /** Oculta la palabra a la vista (sigue para lectores de pantalla). */
  readonly compact = input(false);

  protected readonly label = computed(() => STOCK_LABELS[stockState({ stock: this.stock(), minStock: this.minStock() })]);
}
