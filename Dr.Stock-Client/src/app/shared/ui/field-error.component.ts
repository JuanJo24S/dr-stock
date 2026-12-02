import { Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { controlErrorMessage, shouldShowError } from '../../core/forms/form-errors';

/**
 * Mensaje de error de un campo, junto al campo. El `id` debe coincidir con el
 * `aria-describedby` del input para que el lector de pantalla lo lea al enfocarlo.
 */
@Component({
  selector: 'app-field-error',
  standalone: true,
  template: `
    @if (visible()) {
      <p class="field-error" [id]="id()">
        <i class="bi bi-exclamation-circle mt-0.5" aria-hidden="true"></i>{{ message() }}
      </p>
    }
  `,
})
export class FieldErrorComponent {
  readonly control = input.required<AbstractControl>();
  readonly id = input.required<string>();

  protected visible(): boolean {
    return shouldShowError(this.control());
  }

  protected message(): string | null {
    return controlErrorMessage(this.control());
  }
}

/** `true` si el campo debe marcarse como inválido (`aria-invalid`). */
export function invalid(control: AbstractControl): boolean {
  return shouldShowError(control);
}
