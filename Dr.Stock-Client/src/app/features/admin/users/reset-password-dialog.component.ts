import { Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorMessage } from '../../../core/api/api-error';
import { UsersApi } from '../../../core/api/users.api';
import { applyServerErrors } from '../../../core/forms/form-errors';
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, UserAccount } from '../../../core/models/user';
import { DialogComponent } from '../../../shared/ui/dialog/dialog.component';
import { FieldErrorComponent, invalid } from '../../../shared/ui/field-error.component';
import { temporaryPassword } from './temporary-password';

/**
 * Asigna una contraseña temporal a otra cuenta (olvido, primer acceso). La
 * persona tendrá que cambiarla al ingresar: el administrador nunca conoce la
 * contraseña definitiva.
 */
@Component({
  selector: 'app-reset-password-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, DialogComponent, FieldErrorComponent],
  template: `
    <app-dialog [heading]="'Contraseña temporal para «' + (user()?.username ?? '') + '»'" [open]="open()" [busy]="saving()" (closed)="closed.emit()">
      <p class="text-sm leading-relaxed">
        Entrégale esta contraseña a la persona. Al ingresar tendrá que elegir una propia, y sus sesiones abiertas se cerrarán.
      </p>

      @if (formError()) {
        <p class="alert-danger mt-4" role="alert">
          <i class="bi bi-exclamation-circle mt-0.5" aria-hidden="true"></i>{{ formError() }}
        </p>
      }

      <form id="reset-password-form" class="mt-4" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="field">
          <label class="field-label" for="reset-password">Contraseña temporal</label>
          <div class="flex gap-2">
            <input id="reset-password" class="field-input num" formControlName="password" autocomplete="off" spellcheck="false"
                   [attr.aria-invalid]="isInvalid(password)" aria-describedby="reset-password-error" />
            <button type="button" class="btn-secondary btn-icon shrink-0 px-3" aria-label="Generar otra" (click)="generate()">
              <i class="bi bi-shuffle" aria-hidden="true"></i>
            </button>
            <button type="button" class="btn-secondary btn-icon shrink-0 px-3" [attr.aria-label]="copied() ? 'Copiada' : 'Copiar'" (click)="copy()">
              <i class="bi" [class.bi-clipboard]="!copied()" [class.bi-clipboard-check]="copied()" aria-hidden="true"></i>
            </button>
          </div>
          <app-field-error [control]="password" id="reset-password-error" />
        </div>
      </form>

      <ng-container dialog-footer>
        <button type="button" class="btn-ghost" [disabled]="saving()" (click)="closed.emit()">Cancelar</button>
        <button type="submit" form="reset-password-form" class="btn-primary" [disabled]="saving()">
          @if (saving()) {
            <i class="bi bi-arrow-repeat motion-safe:animate-spin" aria-hidden="true"></i> Guardando…
          } @else {
            Asignar contraseña
          }
        </button>
      </ng-container>
    </app-dialog>
  `,
})
export class ResetPasswordDialogComponent {
  private readonly api = inject(UsersApi);

  readonly open = input(false);
  readonly user = input<UserAccount | null>(null);
  readonly done = output<UserAccount>();
  readonly closed = output<void>();

  protected readonly saving = signal(false);
  protected readonly copied = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly isInvalid = invalid;

  protected readonly form = new FormGroup({
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH), Validators.maxLength(MAX_PASSWORD_LENGTH)],
    }),
  });
  protected readonly password = this.form.controls.password;

  constructor() {
    effect(() => {
      if (this.open()) { untracked(() => this.reset()); }
    });
  }

  protected generate(): void {
    this.password.setValue(temporaryPassword());
    this.copied.set(false);
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.password.value);
      this.copied.set(true);
    } catch {
      // Sin permiso de portapapeles: la contraseña sigue a la vista para copiarla a mano.
      document.getElementById('reset-password')?.focus();
    }
  }

  protected submit(): void {
    const user = this.user();
    if (!user || this.saving()) { return; }
    if (this.password.invalid) {
      this.password.markAsTouched();
      return;
    }

    this.saving.set(true);
    this.formError.set(null);
    this.api.resetPassword(user.id, this.password.value).subscribe({
      next: () => {
        this.saving.set(false);
        this.done.emit(user);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        if (!applyServerErrors(this.form, error)) {
          this.formError.set(errorMessage(error, 'No pudimos asignar la contraseña. Inténtalo de nuevo.'));
        }
      },
    });
  }

  private reset(): void {
    this.formError.set(null);
    this.copied.set(false);
    this.password.reset(temporaryPassword());
  }
}

