import { Routes } from '@angular/router';
import { authGuard } from './service/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'auth',
    pathMatch: 'full',
  },
  {
    path: 'auth',
    loadComponent: () => import('./auth/auth.component'),
  },
  {
    // Pública a propósito: es la salida cuando el backend no responde.
    path: 'info',
    loadComponent: () => import('./info/info.component'),
  },
  {
    path: 'home-inventory',
    loadComponent: () => import('./home-inventory/home-inventory.component'),
    canActivate: [authGuard],
  },
  {
    path: 'invoices',
    loadComponent: () => import('./invoices/invoices.component'),
    canActivate: [authGuard],
  },
  {
    path: 'admin-controll',
    loadComponent: () => import('./admin-controll/admin-controll.component'),
    canActivate: [authGuard],
  },

  {
    path: 'management',
    loadComponent: () => import('./management/management.component'),
    canActivate: [authGuard],
  },
];
