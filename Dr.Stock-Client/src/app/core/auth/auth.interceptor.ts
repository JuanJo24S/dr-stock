import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ErrorCode, errorCode } from '../api/api-error';
import { ToastService } from '../ui/toast.service';
import { CHANGE_PASSWORD_PATH, LOGIN_PATH } from './guards';
import { SessionService } from './session.service';

/**
 * Adjunta el token a las peticiones a la API (y solo a esas: nunca viaja a
 * otro origen) y reacciona a los rechazos de sesión:
 * - 401: la sesión venció o fue revocada → se cierra y se vuelve al ingreso.
 * - 403 PASSWORD_CHANGE_REQUIRED → a cambiar la contraseña temporal.
 * - Otro 403: falta de permiso para esa acción; la sesión sigue siendo válida.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionService);
  const router = inject(Router);
  const toast = inject(ToastService);

  // `apiUrl` puede ser absoluta (Render) o relativa (`/api` detrás de nginx).
  const isApiRequest = req.url === environment.apiUrl || req.url.startsWith(`${environment.apiUrl}/`);
  const isLoginRequest = req.url.endsWith('/auth/login');
  const token = isApiRequest ? session.token() : null;

  const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && isApiRequest && !isLoginRequest) {
        handleRejection(error);
      }
      return throwError(() => error);
    })
  );

  function handleRejection(error: HttpErrorResponse): void {
    if (error.status === 401) {
      session.clear();
      if (!router.url.startsWith(LOGIN_PATH)) {
        void router.navigate([LOGIN_PATH], { queryParams: { expirada: 1, volver: router.url } });
      }
      return;
    }

    if (error.status === 403) {
      if (errorCode(error) === ErrorCode.passwordChangeRequired) {
        session.requirePasswordChange();
        void router.navigate([CHANGE_PASSWORD_PATH]);
      } else {
        toast.error('No tienes permiso para esta acción.');
      }
    }
  }
};
