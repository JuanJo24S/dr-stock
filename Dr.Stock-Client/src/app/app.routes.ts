import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard, sessionGuard } from './core/auth/guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inventario' },

  {
    path: 'ingresar',
    title: 'Ingresar · Dr.Stock',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login.page'),
  },
  {
    // Pública a propósito: es la salida cuando el backend no responde.
    path: 'info',
    title: 'Dr.Stock · Inventario, ventas y recibos para tu negocio',
    loadComponent: () => import('./features/info/info.page'),
  },
  {
    path: 'cambiar-contrasena',
    title: 'Cambiar contraseña · Dr.Stock',
    canActivate: [sessionGuard],
    loadComponent: () => import('./features/account/change-password.page'),
  },
  {
    path: 'inventario',
    title: 'Inventario · Dr.Stock',
    canActivate: [authGuard],
    loadComponent: () => import('./features/inventory/inventory.page'),
  },
  {
    path: 'ventas',
    canActivate: [authGuard],
    loadComponent: () => import('./features/sales/sales.layout'),
    children: [
      {
        path: '',
        title: 'Nueva venta · Dr.Stock',
        loadComponent: () => import('./features/sales/new-sale/new-sale.page'),
      },
      {
        path: 'historial',
        title: 'Historial de ventas · Dr.Stock',
        loadComponent: () => import('./features/sales/history/sales-history.page'),
      },
    ],
  },
  {
    path: 'reposicion',
    title: 'Reposición · Dr.Stock',
    canActivate: [authGuard],
    loadComponent: () => import('./features/restock/restock.page'),
  },
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadComponent: () => import('./features/admin/admin.layout'),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'usuarios' },
      {
        path: 'usuarios',
        title: 'Usuarios · Dr.Stock',
        loadComponent: () => import('./features/admin/users/users.page'),
      },
      {
        path: 'empresa',
        title: 'Datos del negocio · Dr.Stock',
        loadComponent: () => import('./features/admin/business/business.page'),
      },
    ],
  },

  // Rutas de la versión anterior: los enlaces guardados siguen funcionando.
  { path: 'auth', redirectTo: 'ingresar' },
  { path: 'home-inventory', redirectTo: 'inventario' },
  { path: 'invoices', redirectTo: 'ventas' },
  { path: 'management', redirectTo: 'reposicion' },
  { path: 'admin-controll', redirectTo: 'admin/usuarios' },

  { path: '**', redirectTo: 'inventario' },
];
