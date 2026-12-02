import { defineConfig, devices } from '@playwright/test';

/**
 * Pruebas de extremo a extremo contra el stack completo de docker compose (nginx + API + base).
 * Escriben datos (productos, ventas, cuentas), así que se corren en local o staging.
 *
 *   BASE_URL=http://localhost:4200 E2E_ADMIN_PASSWORD=... npx playwright test
 */
export default defineConfig({
  testDir: './tests',
  // Las pruebas comparten la base; en serie el resultado no depende del orden de llegada.
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  globalSetup: './global-setup.ts',
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:4200',
    locale: 'es-CO',
    timezoneId: 'America/Bogota',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] }, testIgnore: /screenshots/ },
    { name: 'celular', use: { ...devices['Pixel 7'] }, testIgnore: /screenshots|accessibility/ },
    { name: 'iphone', use: { ...devices['iPhone 15'] }, testIgnore: /screenshots|accessibility/ },
    // Capturas para el README: solo cuando se piden con CAPTURE_SCREENSHOTS=1.
    { name: 'capturas', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 820 } }, testMatch: /screenshots/ },
  ],
});
