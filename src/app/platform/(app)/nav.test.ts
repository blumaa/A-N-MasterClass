import { describe, expect, it } from 'vitest';
import { platformNav } from './nav';

describe('platformNav', () => {
  it('super admin: spaces and people', () => {
    expect(platformNav('admin').map((i) => i.label)).toEqual(['Spaces', 'People']);
  });

  it('creator: own spaces only', () => {
    expect(platformNav('creator')).toEqual([{ href: '/admin/spaces', label: 'Your spaces' }]);
  });
});
