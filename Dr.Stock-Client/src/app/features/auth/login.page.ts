import { Component, inject, input, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { errorBody, errorMessage, errorStatus, isServerUnavailable } from '../../core/api/api-error';
import { AuthService } from '../../core/auth/auth.service';
import { CHANGE_PASSWORD_PATH, safeReturnUrl } from '../../core/auth/guards';
import { FieldErrorComponent, invalid } from '../../shared/ui/field-error.component';
import { PasswordInputComponent } from '../../shared/ui/password-input.component';
import { ServerStatusComponent } from '../../shared/ui/server-status/server-status.component';

export type LoginProblem = { kind: 'credentials' | 'throttled' | 'server' | 'other'; message: string };

const FEATURES = [
  { icon: 'bi-box-seam', text: 'Stock al día, con aviso cuando toca reponer' },
  { icon: 'bi-receipt', text: 'Ventas con recibo en PDF listo para entregar' },
  { icon: 'bi-shield-check', text: 'Cuentas de administrador y de usuario' },
];

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent, PasswordInputComponent, ServerStatusComponent],
  template: `
    <div class="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <!-- Panel de marca (solo escritorio) -->
      <section class="hidden flex-col justify-between bg-brand-900 p-10 text-white lg:flex" aria-label="Dr.Stock">
        <div class="flex items-center gap-3">
          <img src="assets/DR.stock-logo.jpg" alt="" width="40" height="40" class="h-10 w-10 rounded-lg object-cover" />
          <span class="text-lg font-semibold">Dr.Stock</span>
        </div>
        <div class="max-w-md">
          <p class="text-3xl font-semibold leading-tight">Inventario, ventas y recibos en un solo lugar.</p>
          <ul class="mt-8 space-y-4 text-brand-100">
            @for (feature of features; track feature.text) {
              <li class="flex items-start gap-3">
                <i class="bi mt-0.5 text-brand-200" [class]="feature.icon" aria-hidden="true"></i>{{ feature.text }}
              </li>
            }
          </ul>
        </div>
        <p class="text-sm text-brand-200">Pensado para pequeños y medianos negocios.</p>
      </section>

      <!-- Formulario -->
      <section class="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div class="w-full max-w-sm">
          <div class="mb-8 flex items-center gap-3 lg:hidden">
            <img src="assets/DR.stock-logo.jpg" alt="" width="40" height="40" class="h-10 w-10 rounded-lg object-cover" />
            <span class="text-lg font-semibold text-fg">Dr.Stock</span>
          </div>

          <h1 class="text-2xl font-semibold text-fg">Ingresar</h1>
          <p class="mt-1 text-sm text-fg-muted">Usa la cuenta que te asignó el administrador de tu negocio.</p>

          @if (expirada() && !problem()) {
            <p class="alert-info mt-6" role="status">
              <i class="bi bi-clock-history mt-0.5" aria-hidden="true"></i>
              Tu sesión se cerró por seguridad. Ingresa de nuevo para continuar.
            </p>
          }

          @if (problem(); as problem) {
            <div class="mt-6" [class]="problem.kind === 'server' ? 'alert-warning' : 'alert-danger'" role="alert">
              <i class="bi mt-0.5" [class]="problem.kind === 'server' ? 'bi-hourglass-split' : 'bi-exclamation-circle'" aria-hidden="true"></i>
              <span>{{ problem.message }}</span>
            </div>
          }

          <form class="mt-6 space-y-4" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="field">
              <label class="field-label" for="login-username">Usuario</label>
              <input
                id="login-username"
                class="field-input"
                type="text"
                formControlName="username"
                autocomplete="username"
                autocapitalize="none"
                spellcheck="false"
                [attr.aria-invalid]="isInvalid(form.controls.username)"
                aria-describedby="login-username-error"
              />
              <app-field-error [control]="form.controls.username" id="login-username-error" />
            </div>

            <div class="field">
              <label class="field-label" for="login-password">Contraseña</label>
              <app-password-input
                [control]="form.controls.password"
                inputId="login-password"
                autocomplete="current-password"
                describedBy="login-password-error"
              />
              <app-field-error [control]="form.controls.password" id="login-password-error" />
            </div>

            <button type="submit" class="btn-primary w-full" [disabled]="submitting()">
              @if (submitting()) {
                <i class="bi bi-arrow-repeat motion-safe:animate-spin" aria-hidden="true"></i> Ingresando…
              } @else {
                Ingresar
              }
            </button>
          </form>

          <div class="mt-6 flex justify-center">
            <app-server-status />
          </div>

          <p class="mt-10 text-center text-sm text-fg-muted">
            ¿Vienes a conocer el proyecto?
            <a routerLink="/info" class="font-medium text-brand-800 underline underline-offset-2 hover:text-brand-900">Ver la presentación</a>
          </p>
        </div>
      </section>
    </div>
  `,
})
export default class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** `?expirada=1`: llegó aquí porque la sesión venció o fue revocada. */
  readonly expirada = input<string | undefined>();
  /** `?volver=/ruta`: pantalla a la que regresar tras ingresar. */
  readonly volver = input<string | undefined>();

  protected readonly features = FEATURES;
  protected readonly submitting = signal(false);
  protected readonly problem = signal<LoginProblem | null>(null);
  protected readonly isInvalid = invalid;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  protected submit(): void {
    if (this.submitting()) { return; }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.problem.set(null);

    const { username, password } = this.form.getRawValue();
    this.auth.login({ username: username.trim(), password }).subscribe({
      next: (response) => {
        const target = response.user.mustChangePassword ? CHANGE_PASSWORD_PATH : safeReturnUrl(this.volver());
        void this.router.navigateByUrl(target);
      },
      error: (error: unknown) => {
        this.submitting.set(false);
        this.problem.set(describeLoginError(error));
        if (errorStatus(error) === 401) { this.form.controls.password.reset(''); }
      },
    });
  }
}

export function describeLoginError(error: unknown): LoginProblem {
  const status = errorStatus(error);

  if (status === 401) {
    return { kind: 'credentials', message: 'Usuario o contraseña incorrectos.' };
  }
  if (status === 429) {
    const minutes = retryAfterMinutes(error);
    const wait = minutes === 1 ? '1 minuto' : `${minutes} minutos`;
    return { kind: 'throttled', message: `Demasiados intentos. Espera ${wait} e inténtalo de nuevo.` };
  }
  if (isServerUnavailable(error)) {
    return {
      kind: 'server',
      message:
        'No pudimos conectar con el servidor. Si estuvo inactivo tarda cerca de un minuto en iniciar: ' +
        'cuando el indicador de abajo diga «Servidor activo», vuelve a intentarlo.',
    };
  }
  return { kind: 'other', message: errorMessage(error, 'No pudimos iniciar sesión. Inténtalo de nuevo.') };
}

/** Minutos de espera según `Retry-After` (segundos o fecha HTTP); 1 si no viene. */
export function retryAfterMinutes(error: unknown): number {
  let seconds: number | null = null;

  if (error instanceof HttpErrorResponse) {
    const header = error.headers?.get('Retry-After');
    if (header) {
      const asNumber = Number(header);
      seconds = Number.isFinite(asNumber) ? asNumber : (Date.parse(header) - Date.now()) / 1000;
    }
  }

  const fromBody = errorBody(error)?.details?.['retryAfterSeconds'];
  if ((seconds === null || Number.isNaN(seconds)) && typeof fromBody === 'number') { seconds = fromBody; }

  return seconds && seconds > 0 ? Math.max(Math.ceil(seconds / 60), 1) : 1;
}
