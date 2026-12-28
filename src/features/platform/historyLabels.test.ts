import { describe, expect, it } from 'vitest';
import type { ChangeLogEntry } from '@/lib/data/types';
import { changeText } from './historyLabels';

const entry = (over: Partial<ChangeLogEntry>): ChangeLogEntry => ({
  id: 'c1',
  organizationId: 'org',
  spaceId: 'org',
  actorId: 'ann',
  actorName: 'Ann',
  byPlatform: false,
  action: 'changed',
  what: 'channels',
  label: 'General',
  changes: [],
  createdAt: new Date('2026-12-27T10:00:00Z'),
  ...over,
});

describe('history in words (G47)', () => {
  it('names who, what and the change', () => {
    expect(changeText(entry({ changes: [{ field: 'title', from: 'Talk', to: 'General' }] }))).toEqual({
      title: 'Ann changed group “General”',
      details: ['Title: Talk → General'],
    });
  });

  it.each([
    [{ what: 'spaces', label: 'Discover' }, 'Ann changed organization “Discover”'],
    [{ what: 'spaces', action: 'removed', label: 'Banjo' }, 'Ann removed space “Banjo”'],
    [{ what: 'site_nav', label: null }, 'Ann changed menu'],
    [{ actorName: null, action: 'added' }, 'Someone who left added group “General”'],
    [{ what: 'organization_closing', action: 'added', label: null }, 'Ann closed the organization'],
    [{ what: 'brand_new' }, 'Ann changed brand new “General”'],
    [{ what: 'posts', label: 'Rude', changes: [{ field: 'hide' }] }, 'Ann hid post “Rude”'],
  ] as const)('%o', (over, title) => {
    expect(changeText(entry(over as Partial<ChangeLogEntry>)).title).toBe(title);
  });

  it.each([
    ['products', { field: 'on_front_page', from: 'true', to: 'false' }, 'On the front page: Yes → No'],
    ['offers', { field: 'price_cents', from: '4900', to: '5950' }, 'Price: 49.00 → 59.50'],
    ['spaces', { field: 'status', from: 'live', to: 'archived' }, 'Status: Live → Hidden'],
    ['products', { field: 'status', from: 'draft', to: 'published' }, 'Status: Draft → Published'],
    ['space_members', { field: 'role', from: null, to: 'owner' }, 'Role: nothing → Admin'],
    ['space_branding', { field: 'logo_path' }, 'Logo'],
  ])('%s %o', (what, change, text) => {
    expect(changeText(entry({ what, changes: [change] })).details).toEqual([text]);
  });
});
