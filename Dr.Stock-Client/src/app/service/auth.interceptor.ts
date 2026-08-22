import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  // Se resuelve acá porque dentro de `catchError` ya no hay contexto de inyección.
  const router = inject(Router);

  const token = authService.getToken();
  const isLoginRequest = req.url.includes('/auth/logIn');

  const request = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      // Un 401/403 con sesión activa significa token vencido o revocado: se
      // cierra la sesión en vez de dejar la app en un estado roto y silencioso.
      // El login se excluye: ahí un 401 sólo indica credenciales inválidas.
      if (!isLoginRequest && (error.status === 401 || error.status === 403)) {
        authService.logOut();
        router.navigate(['/auth'], { queryParams: { expired: true } });
      }

      return throwError(() => error);
    })
  );
};
