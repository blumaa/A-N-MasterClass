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

/**
 * Types in a post/comment box and sends. React resets a controlled box when it hydrates, so text
 * typed before that is gone (dev server compiles slowly): type again until the button wakes up.
 */
export async function send(page: Page, { box, text, button }: { box: string; text: string; button: string }): Promise<void> {
  const submit = page.getByRole('button', { name: button, exact: true });
  await expect(async () => {
    await page.getByRole('combobox', { name: box }).fill(text);
    await expect(submit).toBeEnabled({ timeout: 1_000 });
  }).toPass();
  await submit.click();
}
