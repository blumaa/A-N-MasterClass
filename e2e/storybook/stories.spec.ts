// One test per story: it draws, with no error on the page or in the console.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { JOURNEY_MAP } from '../../src/stories/journeys/map/mapData';
import { layoutMap } from '../../src/stories/journeys/map/mapLayout';

type Entry = { id: string; type: 'story' | 'docs' };
const index = JSON.parse(readFileSync('storybook-static/index.json', 'utf8')) as { entries: Record<string, Entry> };
const stories = Object.values(index.entries).filter((e) => e.type === 'story');
const MAP = 'journeys-journey-map--journey-map';

for (const { id } of stories.filter((s) => s.id !== MAP)) {
  test(id, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
    await page.goto(`/iframe.html?id=${id}&viewMode=story`);
    await expect(page.locator('body')).toHaveClass(/sb-show-(main|errordisplay|nopreview)/);
    await expect(page.locator('body')).toHaveClass(/sb-show-main/);
    await expect(page.locator('#storybook-root > *').first()).toBeAttached();
    // A screen whose address redirects draws nothing: its story must use the final address.
    if (id.startsWith('journeys-')) await expect(page.getByRole('heading').first()).toBeVisible();
    expect(problems).toEqual([]);
  });
}

test('every screen on the journey map has a story, and every arrow two screens', () => {
  const { screens } = layoutMap(JOURNEY_MAP);
  const ids = new Set(stories.map((s) => s.id));
  expect(screens.map((s) => s.story).filter((id) => !ids.has(id))).toEqual([]);
  const known = new Set(screens.map((s) => s.id));
  expect(JOURNEY_MAP.links.filter((l) => !known.has(l.from) || !known.has(l.to))).toEqual([]);
});

test('journey map: a tap opens a screen, a drag only moves the map', async ({ page }) => {
  await page.goto(`/iframe.html?id=${MAP}&viewMode=story`);
  const discover = page.getByRole('button', { name: 'Open Discover', exact: true });
  await expect(discover).toBeVisible();
  await expect(page.locator('main svg').first()).toBeVisible();
  const before = (await discover.boundingBox())!;
  const at = { x: before.x + 20, y: before.y + before.height / 2 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x + 60, at.y + 10, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect((await discover.boundingBox())!.x).toBeCloseTo(before.x + 60, 0);
  await page.mouse.click(at.x + 60, at.y + 10);
  await expect(page.getByRole('dialog', { name: 'Discover', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
