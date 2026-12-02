import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ServerStatusComponent } from '../shared/ui/server-status/server-status.component';
import { AccountMenuComponent } from './account-menu.component';
import { NAV_ITEMS } from './nav-items';

/** Barra superior. En móvil las secciones pasan a la barra inferior (`app-tab-bar`). */
@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, ServerStatusComponent, AccountMenuComponent],
  template: `
    <header class="bg-brand-900 text-white">
      <div class="flex h-14 items-center gap-4 px-4 sm:px-6">
        <a routerLink="/inventario" class="flex shrink-0 items-center gap-2.5 rounded-control" aria-label="Dr.Stock, ir a Inventario">
          <img src="assets/DR.stock-logo.jpg" alt="" width="32" height="32" class="h-8 w-8 rounded-md object-cover" />
          <span class="text-base font-semibold">Dr.Stock</span>
        </a>

        <nav class="hidden md:block" aria-label="Secciones">
          <ul class="flex items-center gap-1">
            @for (item of items; track item.path) {
              <li>
                <a
                  class="nav-link"
                  [routerLink]="item.path"
                  routerLinkActive="nav-link-active"
                  ariaCurrentWhenActive="page"
                >
                  <i class="bi" [class]="item.icon" aria-hidden="true"></i>{{ item.label }}
                </a>
              </li>
            }
          </ul>
        </nav>

        <div class="ml-auto flex items-center gap-2">
          <app-server-status variant="navbar" [withDatabase]="true" />
          <app-account-menu />
        </div>
      </div>
    </header>
  `,
})
export class TopBarComponent {
  protected readonly items = NAV_ITEMS;
}
