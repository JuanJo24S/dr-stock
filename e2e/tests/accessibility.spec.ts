import AxeBuilder from '@axe-core/playwright';
import { Page, expect, test } from '@playwright/test';
import { loginAsAdmin } from './support';

/** Solo se bloquean las violaciones graves; las menores quedan en el reporte HTML. */
async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations
    .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
    .map((violation) => ({
      regla: violation.id,
      impacto: violation.impact,
      descripcion: violation.help,
      elementos: violation.nodes.map((node) => node.target.join(' ')).slice(0, 5),
    }));
}

test.describe('Accesibilidad (WCAG 2.1 AA, axe)', () => {
  for (const path of ['/ingresar', '/info']) {
    test(`sin sesión: ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      expect(await seriousViolations(page)).toEqual([]);
    });
  }

  const privatePages = ['/inventario', '/ventas', '/ventas/historial', '/reposicion', '/admin/usuarios', '/admin/empresa'];
  for (const path of privatePages) {
    test(`con sesión: ${path}`, async ({ page }) => {
      await loginAsAdmin(page);
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
});
