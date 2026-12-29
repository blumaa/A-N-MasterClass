import { describe, expect, it } from 'vitest';
import type { Role, Space } from '@/lib/data/types';
import { siteStudioNav, studioNav } from './nav';

const SPACE: Space = { id: 's1', organizationId: 'org', slug: 'fiddle', name: 'Fiddle', status: 'live', locale: 'en', isTest: false, libraryOn: false, frontPageText: null };
const HUB: Space = { ...SPACE, id: 'org', slug: 'folk' };

const labels = (role: Role, space = SPACE) => studioNav({ role, space }).map((i) => i.label);
const tabs = (role: Role, section: string, space = SPACE) =>
  studioNav({ role, space }).find((i) => i.label === section)?.tabs.map((t) => t.label);

const PRODUCTS = ['Content library', 'Programs', 'Coaching', 'Clubs', 'Community groups'];

describe('studioNav', () => {
  it('each role sees those it can open (G15, G38)', () => {
    expect(labels('owner')).toEqual([...PRODUCTS, 'Space page', 'People', 'Sales', 'History']);
    expect(labels('assistant')).toEqual([...PRODUCTS, 'Space page']);
    expect(labels('support')).toEqual(['People']);
    expect(studioNav({ role: null, space: SPACE })).toEqual([]);
  });

  it('tabs show only pages the role may open', () => {
    expect(tabs('owner', 'Space page')).toEqual(['Pages', 'Menu', 'Look', 'Front page']);
    expect(tabs('assistant', 'Space page')).toEqual(['Pages', 'Menu']);
    expect(tabs('owner', 'People')).toEqual(['Everyone', 'Customers', 'Team']);
    expect(tabs('support', 'People')).toEqual(['Everyone', 'Customers']);
    expect(tabs('owner', 'Sales')).toEqual(['Offers', 'Coupons', 'Payments']);
  });

  it('a section opens its first page; first section is where /studio sends a viewer without programs access', () => {
    expect(studioNav({ role: 'support', space: SPACE })[0]?.href).toBe('/studio/people');
  });

  it('the hub shows what its organization shares, never products or sales (G47)', () => {
    expect(labels('shared', HUB)).toEqual(['Community groups', 'Front page', 'Spaces', 'Email', 'History']);
    expect(tabs('shared', 'Front page', HUB)).toEqual(['Pages', 'Menu', 'Look']);
    // The platform owner has every power there, also over its people.
    expect(labels('owner', HUB)).toEqual(['Community groups', 'Front page', 'People', 'Spaces', 'Email', 'History']);
  });

  it('one address for space and organization: one Studio with both (G55)', () => {
    const both = (role: Role, shared: Role | null) => siteStudioNav([{ role, space: SPACE }, { role: shared, space: HUB }]).map((i) => i.label);
    expect(both('owner', 'shared')).toEqual([...PRODUCTS, 'Space page', 'People', 'Sales', 'Spaces', 'Email', 'History']);
    expect(both('assistant', null)).toEqual(labels('assistant'));
    expect(siteStudioNav([{ role: 'owner', space: SPACE }]).map((i) => i.label)).toEqual(labels('owner'));
  });
});
