import { TestBed } from '@angular/core/testing';
import { SessionService } from './session.service';
import { authResponse } from './session.testing';

const STORAGE_KEY = 'drstock.session';

describe('SessionService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  const create = () => {
    TestBed.resetTestingModule();
    return TestBed.inject(SessionService);
  };

  it('arranca sin sesión', () => {
    const session = create();
    expect(session.isLoggedIn()).toBeFalse();
    expect(session.token()).toBeNull();
  });

  it('guarda la sesión y la recupera al recargar', () => {
    create().start(authResponse({ role: 'ADMIN' }));

    const reloaded = create();
    expect(reloaded.isLoggedIn()).toBeTrue();
    expect(reloaded.isAdmin()).toBeTrue();
    expect(reloaded.token()).toBe('token-123');
  });

  it('descarta un token vencido', () => {
    create().start(authResponse({}, -1000));

    const reloaded = create();
    expect(reloaded.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('se cierra sola si el token vence con la aplicación abierta', () => {
    const session = create();
    session.start(authResponse({}, -1000));

    expect(session.token()).toBeNull();
    expect(session.isLoggedIn()).toBeFalse();
  });

  it('borra las claves de la versión anterior', () => {
    localStorage.setItem('authToken', 'viejo');
    localStorage.setItem('userRole', 'ADMIN');

    create();
    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('userRole')).toBeNull();
  });

  it('ignora un valor guardado ilegible', () => {
    localStorage.setItem(STORAGE_KEY, '{roto');
    expect(create().isLoggedIn()).toBeFalse();
  });

  it('marca el cambio de contraseña obligatorio', () => {
    const session = create();
    session.start(authResponse());
    session.requirePasswordChange();

    expect(session.mustChangePassword()).toBeTrue();
    expect(create().mustChangePassword()).toBeTrue();
  });

  it('clear() cierra la sesión', () => {
    const session = create();
    session.start(authResponse());
    session.clear();

    expect(session.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
