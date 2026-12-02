import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { ToastService } from '../ui/toast.service';
import { HOME_PATH, adminGuard, authGuard, guestGuard, safeReturnUrl, sessionGuard } from './guards';
import { SessionService } from './session.service';
import { authResponse } from './session.testing';

describe('guards', () => {
  let session: SessionService;
  let router: Router;

  const route = {} as ActivatedRouteSnapshot;
  const state = (url: string) => ({ url }) as RouterStateSnapshot;
  const run = (guard: typeof authGuard, url = '/ventas') =>
    TestBed.runInInjectionContext(() => guard(route, state(url)));
  const asUrl = (result: unknown) => router.serializeUrl(result as UrlTree);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    session = TestBed.inject(SessionService);
    router = TestBed.inject(Router);
  });

  afterEach(() => localStorage.clear());

  describe('authGuard', () => {
    it('sin sesión manda a ingresar recordando a dónde iba', () => {
      expect(asUrl(run(authGuard, '/ventas/historial'))).toBe('/ingresar?volver=%2Fventas%2Fhistorial');
    });

    it('con contraseña temporal manda a cambiarla', () => {
      session.start(authResponse({ mustChangePassword: true }));
      expect(asUrl(run(authGuard))).toBe('/cambiar-contrasena');
    });

    it('con sesión normal deja pasar', () => {
      session.start(authResponse());
      expect(run(authGuard)).toBeTrue();
    });
  });

  describe('sessionGuard', () => {
    it('deja entrar a cambiar la contraseña aunque sea obligatorio', () => {
      session.start(authResponse({ mustChangePassword: true }));
      expect(run(sessionGuard)).toBeTrue();
    });

    it('sin sesión manda a ingresar', () => {
      expect(asUrl(run(sessionGuard))).toBe('/ingresar');
    });
  });

  describe('adminGuard', () => {
    it('deja pasar a un administrador', () => {
      session.start(authResponse({ role: 'ADMIN' }));
      expect(run(adminGuard)).toBeTrue();
    });

    it('a un usuario lo devuelve al inicio con un aviso', () => {
      const toast = TestBed.inject(ToastService);
      session.start(authResponse({ role: 'USER' }));

      expect(asUrl(run(adminGuard))).toBe(HOME_PATH);
      expect(toast.toasts().length).toBe(1);
      expect(toast.toasts()[0].kind).toBe('error');
    });
  });

  describe('guestGuard', () => {
    it('con sesión abierta salta el ingreso', () => {
      session.start(authResponse());
      expect(asUrl(run(guestGuard))).toBe(HOME_PATH);
    });

    it('sin sesión muestra el ingreso', () => {
      expect(run(guestGuard)).toBeTrue();
    });
  });

  describe('safeReturnUrl', () => {
    it('acepta rutas propias', () => {
      expect(safeReturnUrl('/ventas/historial')).toBe('/ventas/historial');
    });

    it('rechaza destinos externos o vacíos', () => {
      for (const value of [null, undefined, '', 'https://malo.com', '//malo.com', '/\\malo.com', 'ventas']) {
        expect(safeReturnUrl(value)).withContext(String(value)).toBe(HOME_PATH);
      }
    });

    it('no vuelve al propio ingreso', () => {
      expect(safeReturnUrl('/ingresar?expirada=1')).toBe(HOME_PATH);
    });
  });
});
