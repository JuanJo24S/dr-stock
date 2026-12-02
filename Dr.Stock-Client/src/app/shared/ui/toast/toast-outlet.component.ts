import { Component, inject } from '@angular/core';
import { Toast, ToastService } from '../../../core/ui/toast.service';

const ICONS: Record<Toast['kind'], string> = {
  success: 'bi-check-circle',
  info: 'bi-info-circle',
  error: 'bi-exclamation-circle',
};

/** Avisos breves (snackbar). Va una sola vez en el shell. */
@Component({
  selector: 'app-toast-outlet',
  standalone: true,
  template: `
    <div
      class="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6 md:right-6 md:items-end"
      aria-live="polite"
    >
      @for (toast of toasts(); track toast.id) {
        <div
          class="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-card bg-fg px-4 py-3 text-sm text-white shadow-popover motion-safe:animate-scale-in"
          [attr.role]="toast.kind === 'error' ? 'alert' : 'status'"
        >
          <i class="bi mt-0.5 shrink-0" [class]="icon(toast)" [class.text-brand-200]="toast.kind !== 'error'" [class.text-rose-200]="toast.kind === 'error'" aria-hidden="true"></i>
          <p class="min-w-0 flex-1 leading-relaxed">{{ toast.message }}</p>
          @if (toast.action; as action) {
            <button type="button" class="shrink-0 font-semibold text-brand-200 underline-offset-2 hover:underline" (click)="runAction(toast)">
              {{ action.label }}
            </button>
          }
          <button type="button" class="-my-1 -mr-2 shrink-0 rounded-control p-1 text-white/80 hover:text-white" aria-label="Cerrar aviso" (click)="dismiss(toast)">
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastOutletComponent {
  private readonly toastService = inject(ToastService);
  protected readonly toasts = this.toastService.toasts;

  protected icon(toast: Toast): string {
    return `bi ${ICONS[toast.kind]}`;
  }

  protected runAction(toast: Toast): void {
    toast.action?.run();
    this.toastService.dismiss(toast.id);
  }

  protected dismiss(toast: Toast): void {
    this.toastService.dismiss(toast.id);
  }
}
