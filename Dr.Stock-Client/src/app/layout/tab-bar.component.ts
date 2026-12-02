import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NAV_ITEMS } from './nav-items';

/** Navegación principal en pantallas pequeñas: al alcance del pulgar. */
@Component({
  selector: 'app-tab-bar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav
      class="fixed inset-x-0 bottom-0 z-30 border-t border-divider bg-surface pb-[var(--safe-bottom)] md:hidden"
      aria-label="Secciones"
    >
      <ul class="flex">
        @for (item of items; track item.path) {
          <li class="flex flex-1">
            <a
              class="tab-link"
              [routerLink]="item.path"
              routerLinkActive="tab-link-active"
              ariaCurrentWhenActive="page"
            >
              <i class="bi text-lg" [class]="item.icon" aria-hidden="true"></i>
              {{ item.label }}
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
})
export class TabBarComponent {
  protected readonly items = NAV_ITEMS;
}
