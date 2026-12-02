import { APIRequestContext, Page, expect } from '@playwright/test';

export const ADMIN_USERNAME = 'admin';

export function baseUrl(): string {
  return process.env.BASE_URL ?? 'http://localhost:4200';
}

export function adminPassword(): string {
  const password = process.env.E2E_ADMIN_PASSWORD;
  if (!password) {
    throw new Error('Define E2E_ADMIN_PASSWORD (mínimo 8 caracteres) para correr las pruebas');
  }
  return password;
}

export function unique(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1_000).toString(36)}`;
}

/** Ingresa por la pantalla de login, como lo haría una persona. */
export async function loginThroughUi(page: Page, username: string, password: string): Promise<void> {
  await page.goto('/ingresar');
  await page.getByLabel('Usuario', { exact: true }).fill(username);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
}

export async function loginAsAdmin(page: Page): Promise<void> {
  await loginThroughUi(page, ADMIN_USERNAME, adminPassword());
  await expect(page).toHaveURL(/\/inventario/);
}

/** Token de administrador para preparar datos por la API, sin pasar por la interfaz. */
export async function adminToken(api: APIRequestContext): Promise<string> {
  const response = await api.post('/api/auth/login', {
    data: { username: ADMIN_USERNAME, password: adminPassword() },
  });
  expect(response.ok()).toBeTruthy();
  return (await response.json()).token;
}

export async function createProduct(
  api: APIRequestContext,
  token: string,
  product: { name: string; price: number; stock: number; minStock?: number },
): Promise<number> {
  const response = await api.post('/api/products', {
    headers: { Authorization: `Bearer ${token}` },
    data: { minStock: 1, category: 'Pruebas E2E', ...product },
  });
  expect(response.status()).toBe(201);
  return (await response.json()).id;
}

export async function productStock(api: APIRequestContext, token: string, id: number): Promise<number> {
  const response = await api.get(`/api/products/${id}`, { headers: { Authorization: `Bearer ${token}` } });
  expect(response.ok()).toBeTruthy();
  return (await response.json()).stock;
}
