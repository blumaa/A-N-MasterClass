import { expect, it } from 'vitest';
import { lockedCopy } from './lockedCopy';

it('space community: any program or coaching opens it (G29)', () => {
  expect(lockedCopy(false)).toBe('This community is for members. Get any program or coaching in this space to join.');
});

it('hub: signed-in people join free', () => {
  expect(lockedCopy(true)).toBe('Sign in or join Discover Kinbaku free to take part.');
});
