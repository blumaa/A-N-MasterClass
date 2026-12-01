import { expect, test } from '@playwright/test';
import { signInAs, WHO } from './fixtures';

test('public home loads @mobile', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main')).toBeVisible();
});

test('owner reaches the studio', async ({ page }) => {
  await signInAs(page, WHO.owner);
  await page.goto('/studio');
  await expect(page.getByRole('heading', { level: 1, name: 'Programs' })).toBeVisible();
});
