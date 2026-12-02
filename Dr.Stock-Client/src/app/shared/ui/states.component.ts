import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Estado vacío: qué pasa, qué hacer y (proyectado) un único botón para hacerlo. */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col items-center px-4 py-12 text-center">
      <i class="bi mb-3 text-3xl text-fg-muted" [class]="icon()" aria-hidden="true"></i>
      <p class="font-medium text-fg">{{ heading() }}</p>
      @if (message()) {
        <p class="mt-1 max-w-sm text-sm text-fg-muted">{{ message() }}</p>
      }
      <div class="mt-4 empty:hidden"><ng-content /></div>
    </div>
  `,
})
export class EmptyStateComponent {
  readonly icon = input('bi-inbox');
  readonly heading = input.required<string>();
  readonly message = input<string | null>(null);
}

/** Error de carga en su lugar, con reintento. Nunca se disfraza de lista vacía. */
@Component({
  selector: 'app-error-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col items-center px-4 py-12 text-center" role="alert">
      <i class="bi bi-exclamation-triangle mb-3 text-3xl text-danger" aria-hidden="true"></i>
      <p class="font-medium text-fg">{{ heading() }}</p>
      <p class="mt-1 max-w-sm text-sm text-fg-muted">
        Revisa tu conexión o espera a que el servidor termine de iniciar.
      </p>
      <button type="button" class="btn-secondary btn-sm mt-4" (click)="retry.emit()">
        <i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Reintentar
      </button>
    </div>
  `,
})
export class ErrorStateComponent {
  readonly heading = input.required<string>();
  readonly retry = output<void>();
}

/** Aviso cuando una carga pasa de 10 s: en el plan gratuito el servidor puede estar despertando. */
@Component({
  selector: 'app-slow-notice',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (show()) {
      <p class="alert-info" role="status">
        <i class="bi bi-hourglass-split mt-0.5" aria-hidden="true"></i>
        Esto está tardando más de lo normal. El servidor puede estar iniciándose (cerca de un minuto).
      </p>
    }
  `,
})
export class SlowNoticeComponent {
  readonly show = input(false);
}
