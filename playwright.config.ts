// E2E user journeys (Playwright) against `next dev` on fake data: no DB, no PayPal, dev sign-in.
// Own port + output dir, so it runs beside `pnpm dev`. Fake data lives in the server process:
// tests make their own rows with unique names and never rely on order.
import { defineConfig, devices } from '@playwright/test';

// E2E_PORT=3101: reuse a running fake-data server (fast local iteration). Default: fresh server on 3100.
const PORT = Number(process.env.E2E_PORT ?? 3100);

export default defineConfig({
  testDir: './e2e',
  testIgnore: 'storybook/**', // own config: playwright.storybook.config.ts
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://alexander.localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
  ],
  webServer: {
    command: `pnpm exec next dev --port ${PORT}`,
    url: `http://alexander.localhost:${PORT}/`,
    reuseExistingServer: Boolean(process.env.E2E_PORT),
    timeout: 180_000,
    env: { DATA_SOURCE: 'fake', PLATFORM_HOST: 'localhost', NEXT_DIST_DIR: '.next-e2e' },
  },
});
