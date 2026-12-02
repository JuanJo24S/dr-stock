import { Injectable, computed, signal } from '@angular/core';
import { AuthResponse, SessionUser } from '../models/user';

const STORAGE_KEY = 'drstock.session';

/** Claves de la versión anterior, que guardaba cada dato por separado. */
const LEGACY_KEYS = ['authToken', 'userId', 'userName', 'userRole', 'lastUrl'];

interface StoredSession {
  token: string;
  expiresAt: string;
  user: SessionUser;
}

/**
 * Única fuente de verdad de la sesión. Los componentes leen señales de aquí y
 * nunca tocan `localStorage` directamente.
 *
 * El token vive en `localStorage` porque la API es sin estado y se autentica
 * con `Authorization: Bearer`. El riesgo conocido (un XSS podría leerlo) se
 * acota con la Content-Security-Policy del servidor web y con la vigencia
 * corta del token.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly session = signal<StoredSession | null>(readStoredSession());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');
  readonly mustChangePassword = computed(() => this.user()?.mustChangePassword === true);

  /** Token vigente, o `null` si no hay sesión o ya venció. */
  token(): string | null {
    const session = this.session();
    if (!session) { return null; }

    if (isExpired(session.expiresAt)) {
      this.clear();
      return null;
    }
    return session.token;
  }

  start(response: AuthResponse): void {
    const session: StoredSession = { token: response.token, expiresAt: response.expiresAt, user: response.user };
    write(session);
    this.session.set(session);
  }

  /** El servidor exige cambiar la contraseña antes de seguir (respuesta 403 con ese código). */
  requirePasswordChange(): void {
    const session = this.session();
    if (!session || session.user.mustChangePassword) { return; }

    const updated = { ...session, user: { ...session.user, mustChangePassword: true } };
    write(updated);
    this.session.set(updated);
  }

  clear(): void {
    removeStored();
    this.session.set(null);
  }
}

function isExpired(expiresAt: string): boolean {
  const expiry = Date.parse(expiresAt);
  return Number.isNaN(expiry) || expiry <= Date.now();
}

function hasStorage(): boolean {
  return typeof window !== 'undefined' && !!window.localStorage;
}

function readStoredSession(): StoredSession | null {
  if (!hasStorage()) { return null; }

  LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const session = raw ? (JSON.parse(raw) as StoredSession) : null;
    if (session?.token && session.user && !isExpired(session.expiresAt)) { return session; }
  } catch {
    // Un valor ilegible equivale a no tener sesión.
  }

  localStorage.removeItem(STORAGE_KEY);
  return null;
}

function write(session: StoredSession): void {
  if (hasStorage()) { localStorage.setItem(STORAGE_KEY, JSON.stringify(session)); }
}

function removeStored(): void {
  if (hasStorage()) { localStorage.removeItem(STORAGE_KEY); }
}
