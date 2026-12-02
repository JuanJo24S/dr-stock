import { request } from '@playwright/test';
import { ADMIN_USERNAME, adminPassword, baseUrl } from './tests/support';

/**
 * Deja la cuenta admin lista para las pruebas. En una base recién creada todavía tiene la
 * contraseña inicial y el servidor exige cambiarla: se cambia a E2E_ADMIN_PASSWORD.
 */
export default async function globalSetup(): Promise<void> {
  const api = await request.newContext({ baseURL: baseUrl() });
  try {
    const password = adminPassword();
    const login = await api.post('/api/auth/login', { data: { username: ADMIN_USERNAME, password } });
    if (login.ok()) {
      return;
    }

    const initialPassword = process.env.E2E_ADMIN_INITIAL_PASSWORD ?? 'admin123';
    const initial = await api.post('/api/auth/login', {
      data: { username: ADMIN_USERNAME, password: initialPassword },
    });
    if (!initial.ok()) {
      throw new Error(`No se pudo ingresar como ${ADMIN_USERNAME}: revisa E2E_ADMIN_PASSWORD (${initial.status()})`);
    }
    const { token } = await initial.json();
    const change = await api.put('/api/auth/password', {
      headers: { Authorization: `Bearer ${token}` },
      data: { currentPassword: initialPassword, newPassword: password },
    });
    if (!change.ok()) {
      throw new Error(`No se pudo fijar la contraseña de ${ADMIN_USERNAME} (${change.status()})`);
    }
  } finally {
    await api.dispose();
  }
}
