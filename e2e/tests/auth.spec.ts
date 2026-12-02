import { expect, test } from '@playwright/test';
import { adminToken, loginThroughUi, unique } from './support';

test.describe('Sesión', () => {
  test('las credenciales incorrectas reciben un mensaje que no delata qué falló', async ({ page }) => {
    await loginThroughUi(page, 'no-existe', 'clave-incorrecta');

    await expect(page.getByText('Usuario o contraseña incorrectos')).toBeVisible();
    await expect(page).toHaveURL(/\/ingresar/);
  });

  test('una cuenta nueva debe crear su contraseña antes de usar la aplicación', async ({ page, request }) => {
    const token = await adminToken(request);
    const username = unique('vendedor');
    const created = await request.post('/api/users', {
      headers: { Authorization: `Bearer ${token}` },
      data: { username, role: 'USER', password: 'Temporal-123' }, // secret-scan:allow (dato de prueba)
    });
    expect(created.status()).toBe(201);

    await loginThroughUi(page, username, 'Temporal-123');

    await expect(page).toHaveURL(/\/cambiar-contrasena/);
    await expect(page.getByRole('heading', { name: 'Crea tu contraseña' })).toBeVisible();
    // Mientras no la cambie, las demás pantallas lo devuelven aquí.
    await page.goto('/inventario');
    await expect(page).toHaveURL(/\/cambiar-contrasena/);

    await page.getByLabel('Contraseña temporal', { exact: true }).fill('Temporal-123');
    await page.getByLabel('Contraseña nueva', { exact: true }).fill('Definitiva-456');
    await page.getByLabel('Repite la contraseña nueva', { exact: true }).fill('Definitiva-456');
    await page.getByRole('button', { name: 'Guardar contraseña' }).click();

    await expect(page).toHaveURL(/\/inventario/);
    await expect(page.getByRole('heading', { name: 'Inventario', level: 1 })).toBeVisible();

    // Un vendedor no entra a la administración, aunque escriba la dirección.
    await page.goto('/admin/usuarios');
    await expect(page).toHaveURL(/\/inventario/);
    await expect(page.getByRole('button', { name: 'Nuevo usuario' })).toHaveCount(0);
  });
});
