import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['getToken', 'logOut']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
    });

    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('attaches the Authorization header when a token is present', () => {
    authServiceSpy.getToken.and.returnValue('fake-token');

    httpClient.get('/api/product').subscribe();

    const req = httpMock.expectOne('/api/product');
    expect(req.request.headers.get('Authorization')).toBe('Bearer fake-token');
    req.flush({});
  });

  it('does not attach an Authorization header when there is no token', () => {
    authServiceSpy.getToken.and.returnValue(null);

    httpClient.get('/api/product').subscribe();

    const req = httpMock.expectOne('/api/product');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('logs out and redirects when the session is rejected', () => {
    authServiceSpy.getToken.and.returnValue('expired-token');

    httpClient.get('/api/product').subscribe({ error: () => {} });

    httpMock.expectOne('/api/product').flush('Forbidden', { status: 403, statusText: 'Forbidden' });

    expect(authServiceSpy.logOut).toHaveBeenCalled();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/auth'], { queryParams: { expired: true } });
  });

  it('keeps the session on a failed login attempt', () => {
    authServiceSpy.getToken.and.returnValue(null);

    httpClient.post('/api/auth/logIn', {}).subscribe({ error: () => {} });

    httpMock.expectOne('/api/auth/logIn').flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(authServiceSpy.logOut).not.toHaveBeenCalled();
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });
});
