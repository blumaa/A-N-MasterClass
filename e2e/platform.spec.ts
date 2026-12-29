// Platform owner on the platform host (G45): organizations and their spaces, on fake data.
import { expect, test } from '@playwright/test';
import { signInAs, unique } from './fixtures';

const OWNER = 'platform@example.test';

test.use({ baseURL: `http://localhost:${process.env.E2E_PORT ?? 3100}` });

test('new organization, first space with its admin, then the space gets an organization of its own', async ({ page }) => {
  const client = unique('Banjo Club');
  const space = unique('Banjo School');
  await signInAs(page, OWNER);
  await page.goto('/admin');
  await page.getByRole('link', { name: 'New organization' }).click();
  await page.getByRole('textbox', { name: 'Organization name' }).fill(client);
  await page.getByRole('button', { name: 'Create organization' }).click();
  await expect(page.getByRole('heading', { level: 1, name: client })).toBeVisible();

  await page.getByRole('link', { name: 'New space' }).click();
  await expect(page.getByRole('combobox', { name: 'Organization' }).locator('option:checked')).toHaveText(client);
  await page.getByRole('textbox', { name: 'Space name' }).fill(space);
  await page.getByRole('textbox', { name: 'Admin email' }).fill('bo@example.test');
  await page.getByRole('textbox', { name: 'Admin name' }).fill('Bo');
  await page.getByRole('button', { name: 'Create space' }).click();
  await expect(page.getByLabel('Admin sign-in link')).toHaveValue(/\/claim\//);

  await page.getByRole('link', { name: 'Open space page' }).click();
  await page.getByRole('textbox', { name: 'New organization' }).fill(`${space} alone`);
  await page.getByRole('button', { name: 'Disconnect' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Disconnect' }).click();
  await page.getByRole('main').getByRole('link', { name: `${space} alone` }).click();
  await expect(page.getByRole('heading', { level: 1, name: `${space} alone` })).toBeVisible();
  await expect(page.getByRole('row', { name: new RegExp(space) })).toHaveCount(1);
});

test('signed out: platform pages ask to sign in', async ({ page }) => {
  await page.goto('/admin/organizations');
  await expect(page).toHaveURL(/\/login\?next=/);
});

test('closing an organization: the client gets a copy, visitors see that it closed', async ({ page, browser }) => {
  const client = unique('Zither Club');
  const slug = client.toLowerCase().replaceAll(' ', '-');
  await signInAs(page, OWNER);
  await page.goto('/admin/new-organization');
  await page.getByRole('textbox', { name: 'Organization name' }).fill(client);
  await page.getByRole('button', { name: 'Create organization' }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/organizations/${slug}$`));

  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download copy' }).click();
  expect((await download).suggestedFilename()).toBe(`${slug}-copy.zip`);
  expect(await (await download).failure()).toBeNull();

  await page.getByRole('textbox', { name: `Type ${slug} to confirm` }).fill(slug);
  await page.getByRole('button', { name: 'Close organization' }).click();
  await expect(page.getByText(/Members keep access until/)).toBeVisible();

  const visitor = await browser.newContext();
  const site = await visitor.newPage();
  await site.goto(`http://${slug}.localhost:${process.env.E2E_PORT ?? 3100}/`);
  await expect(site.getByRole('heading', { name: `${client} has closed` })).toBeVisible();
  const copy = await visitor.request.get(`http://localhost:${process.env.E2E_PORT ?? 3100}/admin/organizations/${slug}/copy.zip`);
  expect(copy.status()).toBe(404);
  await visitor.close();
});
