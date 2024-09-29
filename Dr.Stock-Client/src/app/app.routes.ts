import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./auth/auth.component'),
  },
  {
    path: 'home-inventory',
    loadComponent: () => import('./home-inventory/home-inventory.component'),
  }
];
