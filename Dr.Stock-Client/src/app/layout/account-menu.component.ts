import { Component, ElementRef, HostListener, computed, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { LOGIN_PATH } from '../core/auth/guards';
import { SessionService } from '../core/auth/session.service';
import { ROLE_LABELS } from '../core/models/user';

/**
 * Menú de la cuenta: cambiar contraseña, administración (solo administradores)
 * y cerrar sesión. Se maneja con teclado como un menú nativo: flechas para
 * moverse, Esc para cerrar y el foco vuelve al botón.
 */
@Component({
  selector: 'app-account-menu',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="relative">
      <button
        #trigger
        type="button"
        class="btn-on-dark btn-sm gap-2"
        aria-haspopup="menu"
        [attr.aria-label]="'Cuenta de ' + (user()?.username ?? '')"
        [attr.aria-expanded]="open()"
        aria-controls="account-menu"
        (click)="toggle()"
        (keydown.arrowDown)="openAndFocus($event, 0)"
        (keydown.arrowUp)="openAndFocus($event, -1)"
      >
        <span class="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-xs font-semibold uppercase" aria-hidden="true">
          {{ initial() }}
        </span>
        <span class="hidden max-w-32 truncate sm:inline" aria-hidden="true">{{ user()?.username }}</span>
        <i class="bi bi-chevron-down text-xs" aria-hidden="true"></i>
      </button>

      @if (open()) {
        <div id="account-menu" #menu class="menu" role="menu" aria-label="Cuenta" (keydown)="onMenuKeydown($event)">
          <div class="border-b border-divider px-4 py-2.5" role="none">
            <p class="truncate text-sm font-medium text-fg">{{ user()?.username }}</p>
            <p class="text-xs text-fg-muted">{{ roleLabel() }}</p>
          </div>
          <a role="menuitem" class="menu-item" routerLink="/cambiar-contrasena" (click)="close(false)">
            <i class="bi bi-key" aria-hidden="true"></i> Cambiar contraseña
          </a>
          @if (isAdmin()) {
            <a role="menuitem" class="menu-item" routerLink="/admin" (click)="close(false)">
              <i class="bi bi-people" aria-hidden="true"></i> Administración
            </a>
          }
          <button type="button" role="menuitem" class="menu-item border-t border-divider" (click)="logout()">
            <i class="bi bi-box-arrow-right" aria-hidden="true"></i> Cerrar sesión
          </button>
        </div>
      }
    </div>
  `,
})
export class AccountMenuComponent {
  private readonly session = inject(SessionService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');

  protected readonly open = signal(false);
  protected readonly user = this.session.user;
  protected readonly isAdmin = this.session.isAdmin;
  protected readonly initial = computed(() => this.user()?.username.charAt(0) ?? '?');
  protected readonly roleLabel = computed(() => {
    const role = this.user()?.role;
    return role ? ROLE_LABELS[role] : '';
  });

  protected toggle(): void {
    if (this.open()) {
      this.close();
    } else {
      this.open.set(true);
      setTimeout(() => this.focusItem(0));
    }
  }

  protected openAndFocus(event: Event, index: number): void {
    event.preventDefault();
    this.open.set(true);
    setTimeout(() => this.focusItem(index));
  }

  /** Cierra el menú. Si se cerró desde el teclado, el foco vuelve al botón. */
  close(returnFocus = true): void {
    if (!this.open()) { return; }
    this.open.set(false);
    if (returnFocus) { this.trigger().nativeElement.focus(); }
  }

  protected onMenuKeydown(event: KeyboardEvent): void {
    const items = this.items();
    const current = items.indexOf(document.activeElement as HTMLElement);

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.focusItem(current + 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.focusItem(current - 1);
        break;
      case 'Home':
        event.preventDefault();
        this.focusItem(0);
        break;
      case 'End':
        event.preventDefault();
        this.focusItem(-1);
        break;
      case 'Escape':
        event.preventDefault();
        this.close();
        break;
      case 'Tab':
        this.close(false);
        break;
    }
  }

  protected logout(): void {
    this.open.set(false);
    this.auth.logout();
    void this.router.navigate([LOGIN_PATH]);
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close(false);
    }
  }

  private items(): HTMLElement[] {
    const menu = this.menu()?.nativeElement;
    return menu ? Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]')) : [];
  }

  /** Enfoca el ítem `index`; los negativos cuentan desde el final y el recorrido da la vuelta. */
  private focusItem(index: number): void {
    const items = this.items();
    if (items.length === 0) { return; }
    items[((index % items.length) + items.length) % items.length].focus();
  }
}
