import { Component, ElementRef, effect, input, output, viewChild } from '@angular/core';

let nextId = 0;

/**
 * Diálogo modal sobre el elemento `<dialog>` nativo: trae de serie el foco
 * atrapado, el cierre con Esc, la capa de fondo y el rol accesible.
 *
 * - El contenido se proyecta en el cuerpo; los botones van en `[dialog-footer]`.
 *   Un botón de envío del pie apunta a su formulario con el atributo `form`.
 * - Mientras `busy` está activo no se puede cerrar (Esc, ✕ ni clic afuera):
 *   cerrar a mitad de un guardado haría creer que se canceló.
 * - El foco vuelve al control que lo abrió.
 */
@Component({
  selector: 'app-dialog',
  standalone: true,
  template: `
    <dialog
      #dialog
      class="dialog"
      [class.dialog-lg]="size() === 'lg'"
      [class.dialog-sheet]="sheet()"
      [attr.role]="role()"
      [attr.aria-labelledby]="titleId"
      (cancel)="onCancel($event)"
      (close)="onNativeClose()"
      (click)="onBackdropClick($event)"
    >
      <header class="dialog-header">
        <h2 class="dialog-title" [id]="titleId">{{ heading() }}</h2>
        <button type="button" class="btn-ghost btn-icon" aria-label="Cerrar" [disabled]="busy()" (click)="requestClose()">
          <i class="bi bi-x-lg" aria-hidden="true"></i>
        </button>
      </header>
      <div class="dialog-body">
        <ng-content />
      </div>
      <footer class="dialog-footer"><ng-content select="[dialog-footer]" /></footer>
    </dialog>
  `,
})
export class DialogComponent {
  readonly heading = input.required<string>();
  readonly open = input(false);
  readonly busy = input(false);
  readonly size = input<'md' | 'lg'>('md');
  /** En pantallas pequeñas sale como hoja desde abajo. */
  readonly sheet = input(false);
  /** `alertdialog` para confirmaciones que interrumpen. */
  readonly role = input<'dialog' | 'alertdialog'>('dialog');

  readonly closed = output<void>();

  protected readonly titleId = `dialog-title-${++nextId}`;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private returnFocusTo: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const element = this.dialog().nativeElement;

      if (this.open() && !element.open) {
        this.returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        element.showModal();
      } else if (!this.open() && element.open) {
        element.close();
      }
    });
  }

  requestClose(): void {
    if (!this.busy()) { this.dialog().nativeElement.close(); }
  }

  protected onCancel(event: Event): void {
    if (this.busy()) { event.preventDefault(); }
  }

  protected onNativeClose(): void {
    this.returnFocusTo?.focus();
    this.returnFocusTo = null;
    // Si el cierre lo pidió el padre (open = false) no hace falta avisarle.
    if (this.open()) { this.closed.emit(); }
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) { this.requestClose(); }
  }
}
