export interface NavItem {
  path: string;
  label: string;
  icon: string;
}

/** Secciones de trabajo diario. Administración va en el menú de la cuenta: es ocasional. */
export const NAV_ITEMS: NavItem[] = [
  { path: '/inventario', label: 'Inventario', icon: 'bi-box-seam' },
  { path: '/ventas', label: 'Ventas', icon: 'bi-cart3' },
  { path: '/reposicion', label: 'Reposición', icon: 'bi-arrow-repeat' },
];
