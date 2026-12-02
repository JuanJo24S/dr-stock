import { Page, test } from '@playwright/test';
import path from 'node:path';
import { loginAsAdmin } from './support';

/**
 * Regenera las capturas del README y de la página de presentación con la interfaz actual.
 * No es una prueba: solo corre con CAPTURE_SCREENSHOTS=1, sobre una base con el catálogo de ejemplo.
 *
 *   CAPTURE_SCREENSHOTS=1 npx playwright test --project=capturas
 */
const README_IMAGES = path.resolve(__dirname, '../../images');
const APP_SCREENS = path.resolve(__dirname, '../../Dr.Stock-Client/src/assets/screens');

test.skip(!process.env.CAPTURE_SCREENSHOTS, 'Solo con CAPTURE_SCREENSHOTS=1');

async function capture(page: Page, name: string, alsoInApp = false): Promise<void> {
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.join(README_IMAGES, name) });
  if (alsoInApp) {
    await page.screenshot({ path: path.join(APP_SCREENS, name) });
  }
}

test('capturas de la aplicación', async ({ page }) => {
  await page.goto('/ingresar');
  await capture(page, 'login.png');

  await loginAsAdmin(page);
  await capture(page, 'inventory.png', true);

  await page.getByRole('button', { name: 'Nuevo producto' }).first().click();
  const productDialog = page.getByRole('dialog');
  await productDialog.getByLabel('Nombre', { exact: true }).fill('Mouse inalámbrico Logitech M185');
  await productDialog.getByLabel('Precio de venta').fill('65000');
  await productDialog.getByLabel('Stock actual').fill('12');
  await productDialog.getByLabel('Stock mínimo').fill('5');
  await capture(page, 'create-product.png', true);
  await productDialog.getByRole('button', { name: 'Cancelar' }).click();

  await page.goto('/ventas');
  for (const product of ['Monitor LG 24"', 'Teclado mecanico Redragon']) {
    await page.getByRole('button', { name: `Agregar «${product}»` }).click();
  }
  // Al hacer clic, el catálogo se desplaza hasta el último producto: se vuelve arriba para la captura.
  await page.locator('.card-scroll').first().evaluate((list) => list.scrollTo(0, 0));
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await capture(page, 'invoices.png', true);

  await page.goto('/reposicion');
  await capture(page, 'management.png', true);

  await page.goto('/admin/usuarios');
  await capture(page, 'admin-control-users.png', true);

  await page.getByRole('button', { name: 'Nuevo usuario' }).click();
  await page.getByRole('dialog').getByLabel('Nombre de usuario').fill('vendedor.caja2');
  await capture(page, 'create-user.png');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();

  await page.goto('/admin/empresa');
  await capture(page, 'admin-control-enterprise.png');
});
