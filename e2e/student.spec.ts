// Student journeys: library, lesson progress, comment, community post.
import { expect, test } from '@playwright/test';
import { signInAs, unique, WHO } from './fixtures';

test.beforeEach(async ({ page }) => {
  await signInAs(page, WHO.student);
});

// Start before any progress, Continue after (server state shared across tests).
test('library opens a lesson @mobile', async ({ page }) => {
  await page.goto('/library');
  // One grid for every kind (Kajabi), not one section per kind.
  await expect(page.getByRole('list', { name: 'Your products' }).getByRole('link', { name: 'Rope Community' })).toBeVisible();
  await page.getByRole('link', { name: /^(Start|Continue)$/ }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Complete & Continue' })).toBeVisible();
});

test('comment on a lesson', async ({ page }) => {
  await page.goto('/programs/shibari-101/step-intro');
  const text = unique('Lesson comment');
  await page.getByRole('combobox', { name: 'Write a comment' }).fill(text);
  await page.getByRole('button', { name: 'Comment', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Comments' }).getByText(text)).toBeVisible();
});

test('Complete & Continue marks progress and moves on', async ({ page }) => {
  await page.goto('/programs/shibari-101/step-intro');
  await page.getByRole('button', { name: 'Complete & Continue' }).click();
  await expect(page).toHaveURL(/step-safety/);
  await expect(page.getByText(/1 of 6 lessons complete/)).toBeVisible();
});

test('post in community @mobile', async ({ page }) => {
  await page.goto('/community/community');
  const text = unique('Community post');
  await page.getByRole('combobox', { name: 'Write in General' }).fill(text);
  await page.getByRole('button', { name: 'Post', exact: true }).click();
  await expect(page.getByText(text)).toBeVisible();
});
