// Phone (G57): nothing wider than the screen, no control past its edge unless its row scrolls.
import { expect, test, type Page } from '@playwright/test';
import { openDialog, signInAs, unique, WHO } from './fixtures';

test.use({ viewport: { width: 320, height: 700 } });

const STUDIO = [
  '/studio',
  '/studio/library',
  '/studio/programs/shibari-101/settings',
  '/studio/coaching/availability',
  '/studio/clubs',
  '/studio/communities',
  '/studio/site',
  '/studio/people',
  '/studio/team',
  '/studio/offers',
  '/studio/coupons',
  '/studio/payments',
];
const MEMBER = ['/', '/home', '/community', '/events', '/moderation', '/notifications', '/messages', '/settings/profile', '/programs/shibari-101'];

/** Controls a finger cannot reach: past the right edge, with no scrolling row around them. */
const cutOff = (page: Page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const scrolls = (el: Element | null): boolean =>
      !!el && el !== document.body && (/auto|scroll/.test(getComputedStyle(el).overflowX) || scrolls(el.parentElement));
    const controls = [...document.querySelectorAll('a, button, input, select, textarea')];
    const past = controls.filter((el) => el.checkVisibility() && el.getBoundingClientRect().right > width + 1 && !scrolls(el));
    return [
      ...(document.documentElement.scrollWidth > width ? [`page is ${document.documentElement.scrollWidth}px wide`] : []),
      ...past.map((el) => `${el.tagName} ${el.textContent}`),
    ];
  });

async function expectFits(page: Page, paths: string[]) {
  for (const path of paths) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    expect.soft(await cutOff(page), path).toEqual([]);
  }
}

test.beforeEach(async ({ page, baseURL }) => {
  await signInAs(page, baseURL?.includes('//localhost') ? 'Platform' : WHO.owner);
});

test('studio fits a phone', async ({ page }) => {
  test.slow();
  await expectFits(page, STUDIO);
});

test('content library: files, steps and lessons are finger-size', async ({ page }) => {
  await page.goto('/studio/library');
  const sections = page.getByRole('radiogroup', { name: 'Show' }).getByRole('radio');
  await expect(sections).toHaveCount(3);
  for (const section of await sections.all()) expect((await section.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

test('an open item has the screen; Back returns to the same spot of the list', async ({ page }) => {
  for (const [list, open] of [
    ['/studio/library', 'Open content'],
    ['/studio/programs/shibari-101', 'Open step'],
    ['/studio/site', 'Open page'],
    ['/studio/coaching/products', 'Open coaching product'],
    ['/studio/people', 'Open person'],
  ] as const) {
    await page.goto(list);
    // By address: the open item may link to other items ("Used in").
    const rows = page.getByRole('main').locator(`a[href^="${list}/"]`).filter({ hasNotText: /^(Settings|Colours|Menu)$/ });
    const href = await rows.last().getAttribute('href');
    const link = page.getByRole('main').locator(`a[href="${href}"]`);
    await link.scrollIntoViewIfNeeded();
    const spot = await page.evaluate(() => window.scrollY);
    await link.click();
    await expect(page.getByRole('region', { name: open }).getByRole('heading', { level: 2 }).first()).toBeVisible();
    await expect(link).toBeHidden();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect(await cutOff(page)).toEqual([]);
    await page.getByRole('link', { name: /^Back to/ }).click();
    await expect(link).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(spot);
  }
});

test('member side fits a phone', async ({ page }) => {
  test.slow();
  await expectFits(page, MEMBER);
});

const NEW: [list: string, button: string, submit: string, fields: Record<string, string>][] = [
  ['/studio/offers', 'New offer', 'Create offer', { Title: unique('Offer'), Price: '10' }],
  ['/studio/coupons', 'New coupon', 'Create coupon', { Code: unique('P').replace(' ', '-'), Discount: '10' }],
];
for (const [list, button, submit, fields] of NEW)
  test(`${button}: dialog and editor fit a phone`, async ({ page }) => {
    await page.goto(list);
    const dialog = await openDialog(page, button);
    for (const [name, value] of Object.entries(fields)) await dialog.getByRole('textbox', { name }).fill(value);
    expect(await cutOff(page)).toEqual([]);
    await dialog.getByRole('button', { name: submit }).click();
    await page.waitForURL(`**${list}/*`);
    await expect(page.getByRole('region', { name: /^Open/ }).getByRole('heading', { level: 2 }).first()).toBeVisible();
    expect(await cutOff(page)).toEqual([]);
  });

test.describe('platform admin', () => {
  test.use({ baseURL: `http://localhost:${process.env.E2E_PORT ?? 3100}` });
  test('tables fit a phone', async ({ page }) => {
    await expectFits(page, ['/admin', '/admin/organizations', '/admin/people']);
  });
});
