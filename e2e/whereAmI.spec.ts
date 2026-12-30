// Every page says where the reader is: one title, and the area in the strip or the marked menu entry.
import { expect, test, type Page } from '@playwright/test';
import { signInAs, WHO } from './fixtures';

const PORT = process.env.E2E_PORT ?? 3100;
const on = (host: string) => `http://${host}:${PORT}`;
const strip = (page: Page) => page.getByRole('navigation', { name: 'You are here' });
const oneTitle = (page: Page) => expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);

const SPACE = { '/programs/shibari-101': 'Programs', '/programs/shibari-101/step-intro': 'Programs', '/blog': 'Blog', '/messages': 'Messages', '/notifications': 'Notifications', '/settings/profile': 'Settings' };
const HUB = { '/community': 'Community', '/events': 'Events', '/members': 'Members', '/home': 'Home' };

test('a space names the area of each page @mobile', async ({ page }) => {
  await signInAs(page, WHO.student);
  for (const [path, area] of Object.entries(SPACE)) {
    await page.goto(path);
    await expect(strip(page), path).toContainText(area);
    await oneTitle(page);
  }
});

test('the space menu opens the program list and marks Programs inside one', async ({ page }) => {
  await page.goto('/blog');
  const entry = page.getByRole('navigation', { name: 'Alexander', exact: true }).getByRole('link', { name: 'Programs' });
  await entry.click();
  await expect(page).toHaveURL(/\/#offers$/);
  const title = page.getByRole('heading', { name: 'Programs, coaching and clubs' });
  await expect(title).toBeInViewport();
  // Sticky header must not cover it.
  const bar = page.getByRole('banner');
  await expect.poll(async () => (await title.boundingBox())!.y - (await bar.boundingBox())!.height).toBeGreaterThan(0);
  await page.goto('/programs/shibari-101');
  await expect(entry).toHaveAttribute('aria-current', 'page');
});

test('the top menu is the same in a space and on Home; the space has its own row', async ({ page }) => {
  await signInAs(page, WHO.student);
  const top = page.getByRole('navigation', { name: 'Main' }).getByRole('link');
  const own = page.getByRole('navigation', { name: 'Alexander', exact: true });
  const brand = page.getByRole('banner').getByRole('link', { name: 'Discover Kinbaku' });
  // Blog = always in the seed menu; Clubs shows only while a club is published.
  await page.goto('/blog');
  await expect(own.locator('[aria-current="page"]')).toHaveText('Blog');
  await expect(brand).toBeVisible();
  const inSpace = await top.allTextContents();
  expect(inSpace).toEqual(['Home', 'Discover', 'Community', 'Events', 'Members']);
  await top.filter({ hasText: 'Home' }).click();
  await expect(page).toHaveURL(/\/\/discover\.localhost:\d+\/home$/);
  await expect(own).toHaveCount(0);
  await expect(brand).toBeVisible();
  expect(await top.allTextContents()).toEqual(inSpace);
});

test('an organization names the area and marks it in the menu', async ({ page }) => {
  await page.goto(`${on('discover.localhost')}/dev/login`);
  await page.getByRole('listitem').filter({ hasText: WHO.student }).getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/dev\/login/);
  for (const [path, area] of Object.entries(HUB)) {
    await page.goto(on('discover.localhost') + path);
    await expect(strip(page), path).toContainText(area);
    await expect(page.getByRole('navigation', { name: 'Main' }).locator('[aria-current="page"]')).toHaveText(area);
    await oneTitle(page);
  }
});

/** Every page the side menu opens. `start` = a real page: one that forwards (/admin) reloads mid-read. */
async function followMenu(page: Page, start: string, menu: string) {
  await page.goto(start);
  const links = page.getByRole('navigation', { name: menu, exact: true }).getByRole('link');
  await expect(links.first()).toBeVisible();
  for (const href of await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')!))) {
    await page.goto(new URL(href, page.url()).href);
    await expect(page.getByRole('navigation', { name: menu, exact: true }).locator('[aria-current="page"]'), href).toHaveCount(1);
    await oneTitle(page);
  }
}

test('Studio marks and names every page of its menu', async ({ page }) => {
  await signInAs(page, WHO.owner);
  await followMenu(page, '/studio', 'Studio');
});

test('platform admin marks and names every page of its menu', async ({ page }) => {
  await page.goto(`${on('localhost')}/dev/login`);
  await page.getByRole('listitem').filter({ hasText: 'platform@example.test' }).getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/dev\/login/);
  await followMenu(page, `${on('localhost')}/admin/organizations`, 'Platform');
});
