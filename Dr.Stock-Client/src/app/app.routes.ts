import { Routes } from '@angular/router';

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
    path: 'home-inventory',
    loadComponent: () => import('./home-inventory/home-inventory.component'),
  },
  {
    path: 'invoices',
    loadComponent: () => import('./invoices/invoices.component'),
  }
];
