import { Component, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { shouldShowError } from '../../core/forms/form-errors';

/**
 * Campo de contraseña con botón para mostrarla. En el móvil, escribir a ciegas
 * una contraseña larga es la primera causa de "contraseña incorrecta".
 */
@Component({
  selector: 'app-password-input',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="relative">
      <input
        class="field-input pr-12"
        [type]="visible() ? 'text' : 'password'"
        [id]="inputId()"
        [formControl]="control()"
        [attr.autocomplete]="autocomplete()"
        [attr.aria-invalid]="invalid()"
        [attr.aria-describedby]="describedBy()"
        autocapitalize="none"
        spellcheck="false"
      />
      <button
        type="button"
        class="absolute inset-y-0 right-0 flex min-w-11 items-center justify-center rounded-r-control text-fg-muted hover:text-fg"
        [attr.aria-pressed]="visible()"
        [attr.aria-controls]="inputId()"
        aria-label="Mostrar contraseña"
        (click)="visible.set(!visible())"
      >
        <i class="bi" [class.bi-eye]="!visible()" [class.bi-eye-slash]="visible()" aria-hidden="true"></i>
      </button>
    </div>
  `,
})
export class PasswordInputComponent {
  readonly control = input.required<FormControl<string>>();
  readonly inputId = input.required<string>();
  readonly autocomplete = input<'current-password' | 'new-password' | 'off'>('current-password');
  readonly describedBy = input<string | null>(null);

  protected readonly visible = signal(false);

  protected invalid(): boolean {
    return shouldShowError(this.control());
  }
}
