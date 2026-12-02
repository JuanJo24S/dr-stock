import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ToastService } from '../ui/toast.service';
import { authInterceptor } from './auth.interceptor';
import { SessionService } from './session.service';
import { authResponse } from './session.testing';

const API = environment.apiUrl;

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let session: SessionService;
  let router: Router;
  let toast: ToastService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    session = TestBed.inject(SessionService);
    router = TestBed.inject(Router);
    toast = TestBed.inject(ToastService);
    spyOn(router, 'navigate').and.resolveTo(true);
    session.start(authResponse());
  });

  afterEach(() => {
    backend.verify();
    localStorage.clear();
  });

  const fail = (url: string, status: number, body: object | null = null) => {
    http.get(url).subscribe({ error: () => undefined });
    backend.expectOne(url).flush(body, { status, statusText: 'Error' });
  };

  it('adjunta el token a las peticiones de la API', () => {
    http.get(`${API}/products`).subscribe();
    const request = backend.expectOne(`${API}/products`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer token-123');
    request.flush([]);
  });

  it('nunca envía el token a otro origen', () => {
    http.get('https://fonts.googleapis.com/css2').subscribe();
    const request = backend.expectOne('https://fonts.googleapis.com/css2');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush('');
  });

  it('401: cierra la sesión y manda a ingresar avisando que expiró', () => {
    fail(`${API}/products`, 401, { code: 'UNAUTHENTICATED' });

    expect(session.isLoggedIn()).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/ingresar'], jasmine.objectContaining({
      queryParams: jasmine.objectContaining({ expirada: 1 }),
    }));
  });

  it('401 del propio ingreso no toca la sesión (son credenciales malas)', () => {
    fail(`${API}/auth/login`, 401, { code: 'INVALID_CREDENTIALS' });

    expect(session.isLoggedIn()).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('403 PASSWORD_CHANGE_REQUIRED: manda a cambiar la contraseña sin cerrar sesión', () => {
    fail(`${API}/products`, 403, { code: 'PASSWORD_CHANGE_REQUIRED' });

    expect(session.isLoggedIn()).toBeTrue();
    expect(session.mustChangePassword()).toBeTrue();
    expect(router.navigate).toHaveBeenCalledWith(['/cambiar-contrasena']);
  });

  it('otro 403: avisa la falta de permiso y conserva la sesión', () => {
    fail(`${API}/users`, 403, { code: 'FORBIDDEN' });

    expect(session.isLoggedIn()).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(toast.toasts().map((t) => t.message)).toContain('No tienes permiso para esta acción.');
  });

  it('deja pasar el error para que la pantalla lo muestre', () => {
    let received: unknown = null;
    http.get(`${API}/products`).subscribe({ error: (error: unknown) => (received = error) });
    backend.expectOne(`${API}/products`).flush(null, { status: 500, statusText: 'Error' });

    expect(received).not.toBeNull();
  });
});
