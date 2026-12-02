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
  // Own admin shell (Kajabi): no site links or site footer; a link back to the site instead.
  const blog = page.getByRole('banner').getByRole('link', { name: 'Blog' });
  await expect(blog).toHaveCount(0);
  await expect(page.getByRole('contentinfo')).toHaveCount(0);
  await page.getByRole('link', { name: 'View site' }).click();
  await expect(blog).toBeVisible();
});
