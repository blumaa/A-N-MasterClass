// Guest journeys (signed out): public site, free checkout, claim link. Plus role gating for staff.
import { expect, test, type Browser } from '@playwright/test';
import { signInAs, unique, WHO } from './fixtures';

/** Owner makes a published free offer with one product; returns its checkout path. */
async function publishedFreeOffer(browser: Browser): Promise<string> {
  const page = await (await browser.newContext()).newPage();
  await signInAs(page, WHO.owner);
  const title = unique('Free offer');
  await page.goto('/studio/offers');
  await page.getByRole('textbox', { name: 'Title' }).fill(title);
  await page.getByRole('textbox', { name: 'Price' }).fill('0');
  await page.getByRole('button', { name: 'Create offer' }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Pattern Pack (Program)' }).check();
  await page.getByRole('button', { name: 'Save products' }).click();
  await expect(page.getByRole('status').filter({ hasText: /^Saved/ }).last()).toBeVisible();
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Publish', exact: true })).toBeHidden();
  const slug = await page.getByRole('textbox', { name: 'Address' }).inputValue();
  await page.context().close();
  return `/checkout/${slug}`;
}

test('home page shows the site @mobile', async ({ page, isMobile }) => {
  await page.goto('/');
  await expect(page.getByRole('banner').getByRole('link', { name: 'Alexander' })).toBeVisible();
  // Phones: header links sit behind the Menu button.
  if (isMobile) await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
});

test('free checkout gives access @mobile', async ({ page, browser }) => {
  const checkout = await publishedFreeOffer(browser);
  await page.goto(checkout);
  const buy = page.getByRole('button', { name: 'Get access' });
  await expect(buy).toBeDisabled();
  await page.getByRole('textbox', { name: 'Email' }).fill(`${unique('guest').replace(/\W+/g, '-')}@example.test`);
  await page.getByRole('checkbox', { name: /right of withdrawal/ }).check();
  await buy.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Thank you!' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Set your password' })).toBeVisible();
});

test('claim link signs a new person in', async ({ page, browser }) => {
  const owner = await (await browser.newContext()).newPage();
  await signInAs(owner, WHO.owner);
  const name = unique('Claimer');
  await owner.goto('/studio/team');
  await owner.getByRole('textbox', { name: 'Name' }).fill(name);
  await owner.getByRole('textbox', { name: 'Email' }).fill(`${name.replace(/\W+/g, '-').toLowerCase()}@example.test`);
  await owner.getByRole('button', { name: 'Add to team' }).click();
  const link = await owner.getByRole('textbox', { name: /sign-in link/i }).inputValue();
  await owner.context().close();

  // One click to use the link: mail scanners that open links do not burn it.
  await page.goto(link);
  await page.getByRole('button', { name: 'Continue to my account' }).click();
  await expect(page.getByRole('button', { name: /^Account:/ })).toBeVisible();
});

test('assistant cannot manage team or people', async ({ page }) => {
  await signInAs(page, WHO.assistant);
  await page.goto('/studio');
  const nav = page.getByRole('navigation', { name: 'Studio' });
  await expect(nav.getByRole('link', { name: 'Programs' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Team' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'People' })).toHaveCount(0);
  for (const path of ['/studio/team', '/studio/people']) {
    await page.goto(path);
    await expect(page.getByRole('textbox', { name: 'Email' })).toHaveCount(0);
  }
});

test('student cannot open studio', async ({ page }) => {
  await signInAs(page, WHO.student);
  await page.goto('/studio');
  await expect(page.getByRole('navigation', { name: 'Studio' })).toHaveCount(0);
});

test('a visitor reads a public group: first names, an invitation to join, no private group', async ({ page, browser, baseURL }) => {
  const hub = baseURL!.replace('alexander.', '');
  const text = unique('Open to all');
  const writer = await (await browser.newContext()).newPage();
  await signInAs(writer, WHO.student);
  await writer.goto('/open-community');
  await writer.getByRole('combobox', { name: 'Write in General' }).fill(text);
  await writer.getByRole('button', { name: 'Post', exact: true }).click();
  await expect(writer.getByText(text)).toBeVisible();
  await writer.context().close();

  await page.goto(`${hub}/community`);
  await expect(page.getByText(text)).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.getByRole('combobox', { name: 'Write in General' })).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('link', { name: 'Join free' })).toHaveAttribute('href', /^\/join\?next=/);
  // A group that is not public answers with sign-in, whether it exists or not.
  await page.goto(`${hub}/community/discover-kinbaku/channels/not-public`);
  await expect(page).toHaveURL(/next=/);
});
