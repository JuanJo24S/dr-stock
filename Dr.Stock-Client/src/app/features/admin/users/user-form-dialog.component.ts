import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ErrorCode, errorCode, errorMessage } from '../../../core/api/api-error';
import { UsersApi } from '../../../core/api/users.api';
import { applyServerErrors } from '../../../core/forms/form-errors';
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, Role, UserAccount } from '../../../core/models/user';
import { DialogComponent } from '../../../shared/ui/dialog/dialog.component';
import { FieldErrorComponent, invalid } from '../../../shared/ui/field-error.component';
import { temporaryPassword } from './temporary-password';

export const ROLE_OPTIONS: { value: Role; label: string; description: string }[] = [
  { value: 'USER', label: 'Usuario', description: 'Vende y mantiene el inventario al día.' },
  { value: 'ADMIN', label: 'Administrador', description: 'Además gestiona cuentas, datos del negocio y puede eliminar productos.' },
];

/** Alta y edición de cuentas. Al crear se asigna una contraseña temporal. */
@Component({
  selector: 'app-user-form-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, DialogComponent, FieldErrorComponent],
  template: `
    <app-dialog [heading]="heading()" [open]="open()" [busy]="saving()" (closed)="closed.emit()">
      @if (formError()) {
        <p class="alert-danger mb-4" role="alert">
          <i class="bi bi-exclamation-circle mt-0.5" aria-hidden="true"></i>{{ formError() }}
        </p>
      }

      <form id="user-form" class="space-y-4" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="field">
          <label class="field-label" for="user-username">Nombre de usuario</label>
          <input id="user-username" class="field-input" formControlName="username" autocomplete="off" autocapitalize="none" spellcheck="false"
                 [attr.aria-invalid]="isInvalid(form.controls.username)" aria-describedby="user-username-error" />
          <app-field-error [control]="form.controls.username" id="user-username-error" />
        </div>

        <fieldset class="field" aria-describedby="user-role-hint">
          <legend class="field-label mb-1.5">Rol</legend>
          <div class="grid gap-2">
            @for (option of roles; track option.value) {
              <label class="radio-option items-start py-2.5">
                <input type="radio" formControlName="role" [value]="option.value" class="mt-0.5" />
                <span>
                  <span class="block font-medium text-fg">{{ option.label }}</span>
                  <span class="block text-xs text-fg-muted">{{ option.description }}</span>
                </span>
              </label>
            }
          </div>
          @if (isSelf()) {
            <p class="field-hint" id="user-role-hint">No puedes cambiar tu propio rol: otro administrador debe hacerlo.</p>
          }
        </fieldset>

        @if (!user()) {
          <div class="field">
            <label class="field-label" for="user-password">Contraseña temporal</label>
            <div class="flex gap-2">
              <input id="user-password" class="field-input num" formControlName="password" autocomplete="off" spellcheck="false"
                     [attr.aria-invalid]="isInvalid(form.controls.password)" aria-describedby="user-password-hint user-password-error" />
              <button type="button" class="btn-secondary shrink-0" (click)="generate()">
                <i class="bi bi-shuffle" aria-hidden="true"></i> Generar
              </button>
            </div>
            <p class="field-hint" id="user-password-hint">
              Entre {{ minLength }} y {{ maxLength }} caracteres. Compártela con la persona: deberá cambiarla la primera vez que ingrese.
            </p>
            <app-field-error [control]="form.controls.password" id="user-password-error" />
          </div>
        }
      </form>

      <ng-container dialog-footer>
        <button type="button" class="btn-ghost" [disabled]="saving()" (click)="closed.emit()">Cancelar</button>
        <button type="submit" form="user-form" class="btn-primary" [disabled]="saving()">
          @if (saving()) {
            <i class="bi bi-arrow-repeat motion-safe:animate-spin" aria-hidden="true"></i> Guardando…
          } @else {
            {{ user() ? 'Guardar cambios' : 'Crear usuario' }}
          }
        </button>
      </ng-container>
    </app-dialog>
  `,
})
export class UserFormDialogComponent {
  private readonly api = inject(UsersApi);

  readonly open = input(false);
  /** Cuenta a editar; `null` para crear una. */
  readonly user = input<UserAccount | null>(null);
  /** Id de quien está en sesión: no puede quitarse el rol de administrador. */
  readonly currentUserId = input<number | null>(null);

  readonly saved = output<{ user: UserAccount; created: boolean }>();
  readonly closed = output<void>();

  protected readonly roles = ROLE_OPTIONS;
  protected readonly minLength = MIN_PASSWORD_LENGTH;
  protected readonly maxLength = MAX_PASSWORD_LENGTH;
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly isInvalid = invalid;

  protected readonly isSelf = computed(() => {
    const user = this.user();
    return user !== null && user.id === this.currentUserId();
  });

  protected readonly heading = computed(() => {
    const user = this.user();
    return user ? `Editar «${user.username}»` : 'Nuevo usuario';
  });

  protected readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
    role: ['USER' as Role, [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH), Validators.maxLength(MAX_PASSWORD_LENGTH)]],
  });

  constructor() {
    effect(() => {
      if (!this.open()) { return; }
      const user = this.user();
      const self = this.isSelf();
      untracked(() => this.reset(user, self));
    });
  }

  protected generate(): void {
    this.form.controls.password.setValue(temporaryPassword());
    this.form.controls.password.markAsTouched();
  }

  protected submit(): void {
    if (this.saving()) { return; }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const existing = this.user();
    const { username, role, password } = this.form.getRawValue();
    const data = { username: username.trim(), role };
    const request = existing ? this.api.update(existing.id, data) : this.api.create({ ...data, password });

    this.saving.set(true);
    this.formError.set(null);
    request.subscribe({
      next: (user) => {
        this.saving.set(false);
        this.saved.emit({ user, created: !existing });
      },
      error: (error: unknown) => {
        this.saving.set(false);
        // USERNAME_TAKEN va junto al campo; LAST_ADMIN (quitar el último administrador) es un aviso general.
        if (errorCode(error) === ErrorCode.usernameTaken) {
          this.form.controls.username.setErrors({ server: errorMessage(error, 'Ese nombre de usuario ya está en uso.') });
          this.form.controls.username.markAsTouched();
        } else if (!applyServerErrors(this.form, error)) {
          this.formError.set(errorMessage(error, 'No pudimos guardar el usuario. Inténtalo de nuevo.'));
        }
      },
    });
  }

  private reset(user: UserAccount | null, self: boolean): void {
    this.formError.set(null);
    this.form.reset({ username: user?.username ?? '', role: user?.role ?? 'USER', password: user ? '' : temporaryPassword() });

    // Al editar no se toca la contraseña (hay una acción aparte para eso).
    if (user) { this.form.controls.password.disable(); } else { this.form.controls.password.enable(); }
    if (self) { this.form.controls.role.disable(); } else { this.form.controls.role.enable(); }
  }
}
