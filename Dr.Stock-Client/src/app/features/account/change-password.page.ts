import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ErrorCode, errorCode, errorMessage } from '../../core/api/api-error';
import { AuthService } from '../../core/auth/auth.service';
import { HOME_PATH, LOGIN_PATH } from '../../core/auth/guards';
import { SessionService } from '../../core/auth/session.service';
import { applyServerErrors } from '../../core/forms/form-errors';
import { matchValidator } from '../../core/forms/validators';
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '../../core/models/user';
import { ToastService } from '../../core/ui/toast.service';
import { FieldErrorComponent } from '../../shared/ui/field-error.component';
import { PasswordInputComponent } from '../../shared/ui/password-input.component';

/** Campo al que pertenece cada rechazo del servidor (400) al cambiar la contraseña. */
const PASSWORD_ERROR_FIELDS: Record<string, 'currentPassword' | 'newPassword'> = {
  [ErrorCode.wrongPassword]: 'currentPassword',
  [ErrorCode.weakPassword]: 'newPassword',
  [ErrorCode.samePassword]: 'newPassword',
};


/**
 * Cambio de contraseña propio. Con una contraseña temporal (asignada por un
 * administrador) es obligatorio: no hay navegación y la única salida es
 * cambiarla o cerrar sesión.
 */
@Component({
  selector: 'app-change-password-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent, PasswordInputComponent],
  template: `
    <div class="flex justify-center px-4 py-8 sm:py-12" [class.min-h-dvh]="forced()" [class.items-center]="forced()">
      <div class="card w-full max-w-md">
        <div class="card-body">
          @if (forced()) {
            <div class="mb-6 flex items-center gap-3">
              <img src="assets/DR.stock-logo.jpg" alt="" width="40" height="40" class="h-10 w-10 rounded-lg object-cover" />
              <span class="text-lg font-semibold text-fg">Dr.Stock</span>
            </div>
            <h1 class="text-xl font-semibold text-fg">Crea tu contraseña</h1>
            <p class="mt-1 text-sm text-fg-muted">
              Ingresaste con una contraseña temporal. Elige una propia para continuar; solo tú la conocerás.
            </p>
          } @else {
            <h1 class="text-xl font-semibold text-fg">Cambiar contraseña</h1>
            <p class="mt-1 text-sm text-fg-muted">Al guardarla se cerrarán las sesiones abiertas en otros dispositivos.</p>
          }

          @if (formError()) {
            <p class="alert-danger mt-5" role="alert">
              <i class="bi bi-exclamation-circle mt-0.5" aria-hidden="true"></i>{{ formError() }}
            </p>
          }

          <form id="change-password-form" class="mt-5 space-y-4" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="field">
              <label class="field-label" for="current-password">
                {{ forced() ? 'Contraseña temporal' : 'Contraseña actual' }}
              </label>
              <app-password-input
                [control]="form.controls.currentPassword"
                inputId="current-password"
                autocomplete="current-password"
                describedBy="current-password-error"
              />
              <app-field-error [control]="form.controls.currentPassword" id="current-password-error" />
            </div>

            <div class="field">
              <label class="field-label" for="new-password">Contraseña nueva</label>
              <app-password-input
                [control]="form.controls.newPassword"
                inputId="new-password"
                autocomplete="new-password"
                describedBy="new-password-hint new-password-error"
              />
              <p class="field-hint" id="new-password-hint">Entre {{ minLength }} y {{ maxLength }} caracteres.</p>
              <app-field-error [control]="form.controls.newPassword" id="new-password-error" />
            </div>

            <div class="field">
              <label class="field-label" for="confirm-password">Repite la contraseña nueva</label>
              <app-password-input
                [control]="form.controls.confirmPassword"
                inputId="confirm-password"
                autocomplete="new-password"
                describedBy="confirm-password-error"
              />
              @if (mismatch()) {
                <p class="field-error" id="confirm-password-error">
                  <i class="bi bi-exclamation-circle mt-0.5" aria-hidden="true"></i>Las contraseñas no coinciden.
                </p>
              } @else {
                <app-field-error [control]="form.controls.confirmPassword" id="confirm-password-error" />
              }
            </div>

            <div class="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              @if (forced()) {
                <button type="button" class="btn-ghost" [disabled]="saving()" (click)="logout()">Cerrar sesión</button>
              } @else {
                <a routerLink="/inventario" class="btn-ghost">Cancelar</a>
              }
              <button type="submit" class="btn-primary" [disabled]="saving()">
                @if (saving()) {
                  <i class="bi bi-arrow-repeat motion-safe:animate-spin" aria-hidden="true"></i> Guardando…
                } @else {
                  Guardar contraseña
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
})
export default class ChangePasswordPage {
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly forced = this.session.mustChangePassword;
  protected readonly minLength = MIN_PASSWORD_LENGTH;
  protected readonly maxLength = MAX_PASSWORD_LENGTH;
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH), Validators.maxLength(MAX_PASSWORD_LENGTH)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: matchValidator('newPassword', 'confirmPassword') }
  );

  protected mismatch(): boolean {
    const confirm = this.form.controls.confirmPassword;
    return this.form.hasError('mismatch') && confirm.touched && confirm.valid;
  }

  protected submit(): void {
    if (this.saving()) { return; }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.formError.set(null);

    const { currentPassword, newPassword } = this.form.getRawValue();
    this.auth.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.toast.success('Contraseña actualizada.');
        void this.router.navigateByUrl(HOME_PATH);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        if (this.showOnField(error) || applyServerErrors(this.form, error)) { return; }
        this.formError.set(errorMessage(error, 'No pudimos cambiar la contraseña. Inténtalo de nuevo.'));
      },
    });
  }

  /** Los rechazos de contraseña se muestran junto al campo que hay que corregir. */
  private showOnField(error: unknown): boolean {
    const field = PASSWORD_ERROR_FIELDS[errorCode(error) ?? ''];
    if (!field) { return false; }

    const control = this.form.controls[field];
    control.setErrors({ server: errorMessage(error, 'Revisa este campo.') });
    control.markAsTouched();
    document.getElementById(field === 'currentPassword' ? 'current-password' : 'new-password')?.focus();
    return true;
  }

  protected logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl(LOGIN_PATH);
  }
}
