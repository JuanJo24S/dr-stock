import { Component, computed, inject, signal } from '@angular/core';
import { errorMessage } from '../../../core/api/api-error';
import { UsersApi } from '../../../core/api/users.api';
import { SessionService } from '../../../core/auth/session.service';
import { loadable } from '../../../core/data/loadable';
import { ROLE_LABELS, UserAccount } from '../../../core/models/user';
import { ToastService } from '../../../core/ui/toast.service';
import { ConfirmDialogComponent } from '../../../shared/ui/dialog/confirm-dialog.component';
import { EmptyStateComponent, ErrorStateComponent, SlowNoticeComponent } from '../../../shared/ui/states.component';
import { ResetPasswordDialogComponent } from './reset-password-dialog.component';
import { UserFormDialogComponent } from './user-form-dialog.component';

@Component({
  selector: 'app-users-page',
  standalone: true,
  imports: [
    ConfirmDialogComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    SlowNoticeComponent,
    ResetPasswordDialogComponent,
    UserFormDialogComponent,
  ],
  template: `
    <div class="flex flex-col gap-4 lg:h-full">
      <app-slow-notice [show]="users.slow()" />

      <section class="card-fill" aria-labelledby="users-title">
        <div class="card-header">
          <div>
            <h2 class="card-title" id="users-title">Usuarios</h2>
            <p class="text-sm text-fg-muted">No hay registro público: las cuentas se crean aquí.</p>
          </div>
          <button type="button" class="btn-primary" (click)="openCreate()">
            <i class="bi bi-person-plus" aria-hidden="true"></i> Nuevo usuario
          </button>
        </div>

        <div class="card-scroll">
          @if (users.initialLoading()) {
            <div class="space-y-3 p-4" aria-hidden="true">
              @for (row of skeletonRows; track row) { <div class="skeleton h-10 w-full"></div> }
            </div>
            <p class="sr-only" role="status">Cargando usuarios…</p>
          } @else if (users.failed()) {
            <app-error-state heading="No pudimos cargar los usuarios" (retry)="users.load()" />
          } @else if (list().length === 0) {
            <app-empty-state icon="bi-people" heading="No hay usuarios" />
          } @else {
            <ul class="divide-y divide-divider" aria-label="Usuarios">
              @for (user of list(); track user.id) {
                <li class="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                  <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold uppercase text-brand-800" aria-hidden="true">
                    {{ user.username.charAt(0) }}
                  </span>
                  <div class="min-w-0 flex-1">
                    <p class="truncate font-medium text-fg">
                      {{ user.username }}
                      @if (isSelf(user)) { <span class="chip-neutral ml-1 align-middle">Tú</span> }
                    </p>
                    <p class="text-xs text-fg-muted">
                      {{ roleLabel(user) }}
                      @if (user.mustChangePassword) {
                        <span class="text-warning">· <i class="bi bi-key" aria-hidden="true"></i> Contraseña temporal pendiente de cambiar</span>
                      }
                    </p>
                  </div>
                  <div class="flex gap-1">
                    <button type="button" class="btn-ghost btn-sm" [attr.aria-label]="'Editar «' + user.username + '»'" (click)="openEdit(user)">
                      <i class="bi bi-pencil" aria-hidden="true"></i><span class="hidden sm:inline">Editar</span>
                    </button>
                    @if (!isSelf(user)) {
                      <button type="button" class="btn-ghost btn-sm" [attr.aria-label]="'Asignar contraseña temporal a «' + user.username + '»'" (click)="resetting.set(user)">
                        <i class="bi bi-key" aria-hidden="true"></i><span class="hidden sm:inline">Contraseña</span>
                      </button>
                      <button type="button" class="btn-danger-ghost btn-sm" [attr.aria-label]="'Eliminar «' + user.username + '»'" (click)="askDelete(user)">
                        <i class="bi bi-trash3" aria-hidden="true"></i>
                      </button>
                    }
                  </div>
                </li>
              }
            </ul>
          }
        </div>
      </section>
    </div>

    <app-user-form-dialog
      [open]="formOpen()"
      [user]="editing()"
      [currentUserId]="currentUserId()"
      (saved)="onSaved($event.user, $event.created)"
      (closed)="formOpen.set(false)"
    />

    <app-reset-password-dialog
      [open]="resetting() !== null"
      [user]="resetting()"
      (done)="onPasswordReset($event)"
      (closed)="resetting.set(null)"
    />

    <app-confirm-dialog
      [open]="deleting() !== null"
      [heading]="'¿Eliminar a «' + (deleting()?.username ?? '') + '»?'"
      message="La cuenta dejará de poder ingresar. Las ventas que registró se conservan."
      confirmLabel="Eliminar usuario"
      busyLabel="Eliminando…"
      [busy]="deleteBusy()"
      [error]="deleteError()"
      (confirmed)="confirmDelete()"
      (cancelled)="cancelDelete()"
    />
  `,
})
export default class UsersPage {
  private readonly api = inject(UsersApi);
  private readonly toast = inject(ToastService);
  private readonly session = inject(SessionService);

  protected readonly skeletonRows = [1, 2, 3];
  protected readonly users = loadable(() => this.api.list());
  protected readonly list = computed(() =>
    [...(this.users.value() ?? [])].sort((a, b) => a.username.localeCompare(b.username, 'es-CO', { sensitivity: 'base' }))
  );
  protected readonly currentUserId = computed(() => this.session.user()?.id ?? null);

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<UserAccount | null>(null);
  protected readonly resetting = signal<UserAccount | null>(null);
  protected readonly deleting = signal<UserAccount | null>(null);
  protected readonly deleteBusy = signal(false);
  protected readonly deleteError = signal<string | null>(null);

  constructor() {
    this.users.load();
  }

  protected isSelf(user: UserAccount): boolean {
    return user.id === this.currentUserId();
  }

  protected roleLabel(user: UserAccount): string {
    return ROLE_LABELS[user.role];
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.formOpen.set(true);
  }

  protected openEdit(user: UserAccount): void {
    this.editing.set(user);
    this.formOpen.set(true);
  }

  protected onSaved(user: UserAccount, created: boolean): void {
    this.formOpen.set(false);
    this.users.update((list) => {
      const current = list ?? [];
      return created ? [...current, user] : current.map((u) => (u.id === user.id ? user : u));
    });

    if (created) {
      this.toast.success(`Usuario «${user.username}» creado. Deberá cambiar la contraseña al ingresar.`);
    } else if (this.isSelf(user)) {
      // Si el servidor revocó el token al cambiar los datos propios, esta
      // recarga recibe 401 y el interceptor lleva a ingresar de nuevo.
      this.toast.success('Tus datos se actualizaron.');
      this.users.load();
    } else {
      this.toast.success(`Cambios guardados en «${user.username}».`);
    }
  }

  protected onPasswordReset(user: UserAccount): void {
    this.resetting.set(null);
    this.users.update((list) => (list ?? []).map((u) => (u.id === user.id ? { ...u, mustChangePassword: true } : u)));
    this.toast.success(`Contraseña temporal asignada a «${user.username}». Deberá cambiarla al ingresar.`);
  }

  protected askDelete(user: UserAccount): void {
    if (this.isSelf(user)) { return; }
    this.deleteError.set(null);
    this.deleting.set(user);
  }

  protected cancelDelete(): void {
    if (!this.deleteBusy()) { this.deleting.set(null); }
  }

  protected confirmDelete(): void {
    const user = this.deleting();
    if (!user || this.deleteBusy()) { return; }

    this.deleteBusy.set(true);
    this.deleteError.set(null);
    this.api.delete(user.id).subscribe({
      next: () => {
        this.deleteBusy.set(false);
        this.deleting.set(null);
        this.users.update((list) => (list ?? []).filter((u) => u.id !== user.id));
        this.toast.success(`Usuario «${user.username}» eliminado.`);
      },
      error: (error: unknown) => {
        this.deleteBusy.set(false);
        this.deleteError.set(errorMessage(error, 'No pudimos eliminar el usuario. Inténtalo de nuevo.'));
      },
    });
  }
}
