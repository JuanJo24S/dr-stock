import { expect, test } from '@playwright/test';
import { adminToken, loginAsAdmin, unique } from './support';

test.describe('Inventario', () => {
  test('crear un producto y encontrarlo con el buscador', async ({ page, request }) => {
    const name = unique('Teclado E2E');
    await loginAsAdmin(page);

    await page.getByRole('button', { name: 'Nuevo producto' }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nombre', { exact: true }).fill(name);
    await dialog.getByLabel('Precio de venta').fill('185000');
    await dialog.getByLabel('Stock actual').fill('4');
    await dialog.getByLabel('Stock mínimo').fill('5');
    await dialog.getByRole('button', { name: 'Crear producto' }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('searchbox', { name: 'Buscar productos', exact: true }).fill(name);
    await expect(page.locator(`text=${name} >> visible=true`).first()).toBeVisible();

    // El servidor guardó lo que se escribió y calculó el estado del stock.
    const token = await adminToken(request);
    const products = await (await request.get('/api/products', {
      headers: { Authorization: `Bearer ${token}` },
    })).json();
    const saved = products.find((product: { name: string }) => product.name === name);
    expect(saved).toMatchObject({ price: 185000, stock: 4, minStock: 5, stockLevel: 'LOW' });
  });

  test('el formulario no deja guardar datos inválidos', async ({ page }) => {
    await loginAsAdmin(page);

    await page.getByRole('button', { name: 'Nuevo producto' }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Crear producto' }).click();

    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Nombre', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  });
});
