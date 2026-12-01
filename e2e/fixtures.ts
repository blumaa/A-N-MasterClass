// Shared E2E helpers. Sign in through the dev switcher (fake data only).
import { expect, type Page } from '@playwright/test';

/** Seed people in the alexander space (src/lib/data/fake/seed.ts). */
export const WHO = { owner: 'Alexander', assistant: 'Sam (assistant)', student: 'Robin (student)' } as const;

export async function signInAs(page: Page, name: string): Promise<void> {
  await page.goto('/dev/login');
  await page.getByRole('listitem').filter({ hasText: name }).getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/\/dev\/login/);
}

/** Unique per run: fake data persists in the dev server between tests. */
export const unique = (label: string) => `${label} ${Date.now().toString(36)}`;
