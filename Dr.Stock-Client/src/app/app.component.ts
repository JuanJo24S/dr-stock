import { Component, OnInit, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { CHANGE_PASSWORD_PATH } from './core/auth/guards';
import { SessionService } from './core/auth/session.service';
import { ServerStatusService } from './core/health/server-status.service';
import { TabBarComponent } from './layout/tab-bar.component';
import { TopBarComponent } from './layout/top-bar.component';
import { ToastOutletComponent } from './shared/ui/toast/toast-outlet.component';

/** Pantallas con su propia cabecera: no llevan la navegación de la aplicación. */
const STANDALONE_PATHS = ['/ingresar', '/info'];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, TopBarComponent, TabBarComponent, ToastOutletComponent],
  template: `
    @if (showChrome()) {
      <div class="flex min-h-dvh flex-col lg:h-dvh">
        <a
          href="#contenido"
          (click)="skipToContent($event)"
          class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-[70] focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-fg"
        >
          Saltar al contenido
        </a>
        <app-top-bar class="shrink-0" />
        <main id="contenido" tabindex="-1" class="flex-1 pb-[calc(3.5rem+var(--safe-bottom))] focus:outline-none md:pb-0 lg:min-h-0">
          <router-outlet />
        </main>
        <app-tab-bar />
      </div>
    } @else {
      <main id="contenido" tabindex="-1" class="min-h-dvh focus:outline-none">
        <router-outlet />
      </main>
    }
    <app-toast-outlet />
  `,
})
export class AppComponent implements OnInit {
  readonly title = 'Dr.Stock';

  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly serverStatus = inject(ServerStatusService);

  /**
   * Solo NavigationEnd: los eventos intermedios todavía exponen la URL
   * anterior. Arranca en `null` para no pintar la barra sobre el ingreso
   * antes de saber a qué pantalla se llegó.
   */
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects)
    ),
    { initialValue: null }
  );

  protected readonly showChrome = computed(() => {
    const url = this.url();
    if (url === null || !this.session.isLoggedIn()) { return false; }
    if (STANDALONE_PATHS.some((path) => url.startsWith(path))) { return false; }
    // Con una contraseña temporal no hay a dónde navegar: primero hay que cambiarla.
    return !(url.startsWith(CHANGE_PASSWORD_PATH) && this.session.mustChangePassword());
  });

  /**
   * Con `<base href="/">` un enlace `#contenido` apuntaría a la raíz y recargaría
   * la aplicación: el salto se hace a mano.
   */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    document.getElementById('contenido')?.focus();
  }

  ngOnInit(): void {
    // Primer contacto con el backend apenas carga la aplicación: en el plan
    // gratuito se suspende por inactividad y tarda cerca de un minuto en
    // volver, así que conviene despertarlo ya y no cuando el usuario pulse "Ingresar".
    this.serverStatus.start();
  }
}
