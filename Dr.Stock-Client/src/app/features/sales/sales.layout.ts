import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

/** Ventas: registrar una nueva o consultar las anteriores. */
@Component({
  selector: 'app-sales-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="page">
      <header class="page-header">
        <h1 class="page-title">Ventas</h1>
        <nav class="segmented" aria-label="Ventas">
          <a
            class="segmented-item"
            routerLink="/ventas"
            routerLinkActive="segmented-item-active"
            [routerLinkActiveOptions]="{ exact: true }"
            ariaCurrentWhenActive="page"
          >
            <i class="bi bi-plus-circle" aria-hidden="true"></i> Nueva venta
          </a>
          <a
            class="segmented-item"
            routerLink="/ventas/historial"
            routerLinkActive="segmented-item-active"
            ariaCurrentWhenActive="page"
          >
            <i class="bi bi-clock-history" aria-hidden="true"></i> Historial
          </a>
        </nav>
      </header>
      <div class="page-body">
        <router-outlet />
      </div>
    </div>
  `,
})
export default class SalesLayout {}
