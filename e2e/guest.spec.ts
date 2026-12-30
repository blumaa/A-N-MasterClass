// Guest journeys (signed out): public site, free checkout, claim link. Plus role gating for staff.
import { expect, test, type Browser } from '@playwright/test';
import { openDialog, send, signInAs, unique, WHO } from './fixtures';

/** Owner makes a published free offer with one product; returns its checkout path. */
async function publishedFreeOffer(browser: Browser): Promise<string> {
  const page = await (await browser.newContext()).newPage();
  await signInAs(page, WHO.owner);
  const title = unique('Free offer');
  await page.goto('/studio/offers');
  const dialog = await openDialog(page, 'New offer');
  await dialog.getByRole('textbox', { name: 'Title' }).fill(title);
  await dialog.getByRole('textbox', { name: 'Price' }).fill('0');
  await dialog.getByRole('button', { name: 'Create offer' }).click();
  await expect(page.getByRole('region', { name: 'Open offer' }).getByRole('heading', { level: 2, name: title })).toBeVisible();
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
  await expect(page.getByRole('navigation', { name: 'Alexander', exact: true }).getByRole('link', { name: 'Alexander' })).toBeVisible();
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

test('two organizations: separate front page, sign-in and Home', async ({ page, baseURL }) => {
  const at = (slug: string, path = '/') => baseURL!.replace('alexander.', `${slug}.`) + path;
  await page.goto(at('discover'));
  await expect(page.getByRole('heading', { level: 1, name: 'Discover Kinbaku' })).toBeVisible();
  await expect(page.getByText(/fiddle/i)).toHaveCount(0);
  await page.goto(at('discover', '/dev/login'));
  await page.getByRole('listitem').filter({ hasText: WHO.student }).getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/dev\/login/);
  await page.goto(at('discover', '/home'));
  await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
  await expect(page.getByText('Fiddle Basics')).toHaveCount(0);

  // One space there: its page is the front page. Not signed in by the other organization.
  await page.goto(at('old-time-fiddle'));
  await expect(page).toHaveURL(/\/\/fiddle\.localhost/);
  await expect(page.getByRole('link', { name: 'Sign in' }).first()).toBeAttached();
  await page.goto(at('old-time-fiddle', '/home'));
  await expect(page).toHaveURL(/\/login|\/dev\/login/);
});

test('front page on a phone: sign in within reach, nothing wider than the screen @mobile', async ({ page, baseURL, isMobile }) => {
  await page.goto(baseURL!.replace('alexander.', 'discover.'));
  if (isMobile) await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('link', { name: 'Sign in' }).last()).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('claim link signs a new person in', async ({ page, browser }) => {
  const owner = await (await browser.newContext()).newPage();
  await signInAs(owner, WHO.owner);
  const name = unique('Claimer');
  await owner.goto('/studio/team');
  const dialog = await openDialog(owner, 'Add to team');
  await dialog.getByRole('textbox', { name: 'Name' }).fill(name);
  await dialog.getByRole('textbox', { name: 'Email' }).fill(`${name.replace(/\W+/g, '-').toLowerCase()}@example.test`);
  await dialog.getByRole('button', { name: 'Add to team' }).click();
  const link = await dialog.getByRole('textbox', { name: /sign-in link/i }).inputValue();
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
  const hub = baseURL!.replace('alexander.', 'discover.');
  const text = unique('Open to all');
  const writer = await (await browser.newContext()).newPage();
  await signInAs(writer, WHO.student);
  await writer.goto('/open-community');
  await send(writer, { box: 'Write in General', text: text, button: 'Post' });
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
