import { expect, it } from 'vitest';
import { lockedCopy } from './lockedCopy';

it('space community: any program or coaching opens it (G29)', () => {
  expect(lockedCopy(null)).toBe('This community is for members. Get any program or coaching in this space to join.');
});

it('organization community: joining is free, under its own name', () => {
  expect(lockedCopy('Old-Time Fiddle')).toBe('Sign in or join Old-Time Fiddle free to take part.');
});
