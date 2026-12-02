import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'info' | 'error';

export interface ToastAction {
  label: string;
  run: () => void;
}

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
  action?: ToastAction;
}

/** Los avisos de éxito se van solos; los errores se quedan hasta que alguien los cierre. */
const AUTO_DISMISS_MS = 5_000;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly items = signal<Toast[]>([]);

  readonly toasts = this.items.asReadonly();

  success(message: string, action?: ToastAction): void {
    this.show('success', message, action);
  }

  info(message: string): void {
    this.show('info', message);
  }

  error(message: string): void {
    this.show('error', message);
  }

  dismiss(id: number): void {
    this.items.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }

  private show(kind: ToastKind, message: string, action?: ToastAction): void {
    // El mismo aviso repetido (varias peticiones fallando a la vez) se muestra una vez.
    if (this.items().some((toast) => toast.kind === kind && toast.message === message)) { return; }

    const toast: Toast = { id: this.nextId++, kind, message, action };
    this.items.update((toasts) => [...toasts, toast]);

    if (kind !== 'error') {
      setTimeout(() => this.dismiss(toast.id), AUTO_DISMISS_MS);
    }
  }
}
