import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ToastService } from '../ui/toast.service';
import { SessionService } from './session.service';

export const LOGIN_PATH = '/ingresar';
export const HOME_PATH = '/inventario';
export const CHANGE_PASSWORD_PATH = '/cambiar-contrasena';

/**
 * Pantallas internas: exigen sesión y, si la cuenta tiene una contraseña
 * temporal, mandan a cambiarla antes de dejar pasar.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const session = inject(SessionService);
  const router = inject(Router);

  if (!session.isLoggedIn()) { return router.createUrlTree([LOGIN_PATH], { queryParams: { volver: state.url } }); }
  if (session.mustChangePassword()) { return router.createUrlTree([CHANGE_PASSWORD_PATH]); }
  return true;
};

/** Cambio de contraseña: requiere sesión, aunque esté marcada para cambiarla. */
export const sessionGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  return session.isLoggedIn() ? true : inject(Router).createUrlTree([LOGIN_PATH]);
};

/** Administración. El servidor lo valida igual: esto solo evita mostrar una pantalla inútil. */
export const adminGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  if (session.isAdmin()) { return true; }

  inject(ToastService).error('No tienes permiso para entrar a Administración.');
  return inject(Router).createUrlTree([HOME_PATH]);
};

/** Pantalla de ingreso: con sesión abierta no tiene sentido mostrarla. */
export const guestGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  return session.isLoggedIn() ? inject(Router).createUrlTree([HOME_PATH]) : true;
};

/**
 * Ruta interna a la que volver tras ingresar. Solo se aceptan rutas propias
 * (`/algo`): una URL absoluta o `//otro-sitio` convertiría el ingreso en un
 * redireccionador abierto.
 */
export function safeReturnUrl(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) { return HOME_PATH; }
  if (value.startsWith(LOGIN_PATH)) { return HOME_PATH; }
  return value;
}
