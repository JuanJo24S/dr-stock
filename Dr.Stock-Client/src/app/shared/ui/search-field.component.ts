import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';

/**
 * Campo de búsqueda local: filtra al escribir (sin espera, los datos ya están
 * en memoria), Esc o ✕ lo limpian y Enter avisa al padre (en ventas, Enter con
 * un único resultado lo agrega al carrito, como haría un lector de códigos).
 */
@Component({
  selector: 'app-search-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative">
      <span class="field-icon"><i class="bi bi-search" aria-hidden="true"></i></span>
      <input
        type="search"
        class="search-field"
        enterkeyhint="search"
        autocomplete="off"
        [attr.aria-label]="label()"
        [placeholder]="placeholder()"
        [value]="value()"
        (input)="onInput($event)"
        (keydown.escape)="clear()"
        (keydown.enter)="enter.emit()"
      />
      @if (value()) {
        <button
          type="button"
          class="absolute inset-y-0 right-0 flex min-w-11 items-center justify-center text-fg-muted hover:text-fg"
          aria-label="Limpiar búsqueda"
          (click)="clear()"
        >
          <i class="bi bi-x-circle-fill" aria-hidden="true"></i>
        </button>
      }
    </div>
  `,
})
export class SearchFieldComponent {
  readonly label = input.required<string>();
  readonly placeholder = input('');
  readonly value = model('');
  readonly enter = output<void>();

  protected onInput(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
  }

  protected clear(): void {
    this.value.set('');
  }
}
