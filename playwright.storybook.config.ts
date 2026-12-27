// Every story, drawn by a real browser from the built Storybook. Run: `pnpm test:storybook`.
import { defineConfig, devices } from '@playwright/test';

const PORT = 6107;

export default defineConfig({
  testDir: './e2e/storybook',
  outputDir: './test-results/storybook',
  timeout: 60_000,
  expect: { timeout: 20_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'dot',
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `pnpm exec vite preview --configLoader runner --config e2e/storybook/preview.config.ts --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/index.json`,
  },
});
