import { Component, input, output } from '@angular/core';
import { DialogComponent } from './dialog.component';

/**
 * Confirmación de una acción que no se puede deshacer. El título pregunta
 * nombrando el objeto ("¿Eliminar «X»?"), el botón repite el verbo y el foco
 * arranca en "Cancelar" para que un Enter distraído no borre nada.
 */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [DialogComponent],
  template: `
    <app-dialog role="alertdialog" [heading]="heading()" [open]="open()" [busy]="busy()" (closed)="cancelled.emit()">
      <p class="text-sm leading-relaxed">{{ message() }}</p>
      @if (error()) {
        <p class="alert-danger mt-3" role="alert">
          <i class="bi bi-exclamation-circle mt-0.5" aria-hidden="true"></i>{{ error() }}
        </p>
      }
      <ng-container dialog-footer>
        <button type="button" class="btn-ghost" autofocus [disabled]="busy()" (click)="cancelled.emit()">Cancelar</button>
        <button type="button" [class]="tone() === 'danger' ? 'btn-danger' : 'btn-primary'" [disabled]="busy()" (click)="confirmed.emit()">
          @if (busy()) {
            <i class="bi bi-arrow-repeat motion-safe:animate-spin" aria-hidden="true"></i> {{ busyLabel() }}
          } @else {
            {{ confirmLabel() }}
          }
        </button>
      </ng-container>
    </app-dialog>
  `,
})
export class ConfirmDialogComponent {
  readonly open = input(false);
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input.required<string>();
  readonly busyLabel = input('Procesando…');
  readonly busy = input(false);
  readonly error = input<string | null>(null);
  readonly tone = input<'danger' | 'primary'>('danger');

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
