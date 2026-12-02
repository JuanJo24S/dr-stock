import { AuthResponse } from '../models/user';

/** Respuesta de ingreso de prueba: token válido por una hora salvo que se indique otra vigencia. */
export function authResponse(overrides: Partial<AuthResponse['user']> = {}, expiresInMs = 60 * 60_000): AuthResponse {
  return {
    token: 'token-123', // secret-scan:allow (dato de prueba)
    expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
    user: { id: 1, username: 'ana', role: 'USER', mustChangePassword: false, ...overrides },
  };
}
