import { expect, test } from '@playwright/test';
import { adminToken, createProduct, loginAsAdmin, productStock, unique } from './support';

test.describe('Punto de venta', () => {
  test('vender descuenta el stock y entrega el recibo en PDF', async ({ page, request, isMobile }) => {
    const token = await adminToken(request);
    const name = unique('Mouse E2E');
    const productId = await createProduct(request, token, { name, price: 60000, stock: 3 });

    await loginAsAdmin(page);
    await page.goto('/ventas');
    await page.getByRole('searchbox', { name: 'Buscar productos para vender' }).fill(name);
    await page.getByRole('button', { name: `Agregar «${name}»` }).click();

    // En el celular el carrito vive en una hoja inferior que se abre desde la barra de resumen.
    const cart = isMobile ? page.getByRole('dialog', { name: 'Carrito' }) : page;
    if (isMobile) {
      await page.getByRole('button', { name: 'Ver carrito' }).click();
    }
    await cart.getByRole('button', { name: `Agregar una unidad de «${name}»` }).click();
    await cart.getByRole('button', { name: /^Registrar venta/ }).click();

    await expect(cart.getByText('Venta registrada')).toBeVisible();
    expect(await productStock(request, token, productId)).toBe(1);

    const download = page.waitForEvent('download');
    await cart.getByRole('button', { name: 'Descargar recibo' }).click();
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
  });

  test('si otro vendedor se llevó el stock, la venta no se registra y se explica por qué', async ({ page, request, isMobile }) => {
    const token = await adminToken(request);
    const name = unique('Monitor E2E');
    const productId = await createProduct(request, token, { name, price: 650000, stock: 2 });

    await loginAsAdmin(page);
    await page.goto('/ventas');
    await page.getByRole('searchbox', { name: 'Buscar productos para vender' }).fill(name);
    await page.getByRole('button', { name: `Agregar «${name}»` }).click();

    // Mientras tanto, otra caja vende las dos unidades.
    const other = await request.post('/api/sales', {
      headers: { Authorization: `Bearer ${token}` },
      data: { items: [{ productId, quantity: 2 }] },
    });
    expect(other.status()).toBe(201);

    const cart = isMobile ? page.getByRole('dialog', { name: 'Carrito' }) : page;
    if (isMobile) {
      await page.getByRole('button', { name: 'Ver carrito' }).click();
    }
    await cart.getByRole('button', { name: /^Registrar venta/ }).click();

    await expect(cart.getByText(/se agotó mientras armabas la venta/)).toBeVisible();
    await expect(cart.getByText('Venta registrada')).toHaveCount(0);
    expect(await productStock(request, token, productId)).toBe(0);
  });
});
