import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="page">
      <header class="page-header">
        <div>
          <h1 class="page-title">Administración</h1>
          <p class="page-subtitle">Cuentas de acceso y datos que aparecen en los recibos.</p>
        </div>
        <nav class="segmented" aria-label="Administración">
          <a class="segmented-item" routerLink="/admin/usuarios" routerLinkActive="segmented-item-active" ariaCurrentWhenActive="page">
            <i class="bi bi-people" aria-hidden="true"></i> Usuarios
          </a>
          <a class="segmented-item" routerLink="/admin/empresa" routerLinkActive="segmented-item-active" ariaCurrentWhenActive="page">
            <i class="bi bi-shop" aria-hidden="true"></i> Datos del negocio
          </a>
        </nav>
      </header>
      <div class="page-body">
        <router-outlet />
      </div>
    </div>
  `,
})
export default class AdminLayout {}
