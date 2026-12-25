import { describe, expect, it } from 'vitest';
import type { Role } from '@/lib/data/types';
import { studioNav } from './nav';

const labels = (role: Role) => studioNav(role).map((i) => i.label);
const tabs = (role: Role, section: string) => studioNav(role).find((i) => i.label === section)?.tabs.map((t) => t.label);

const PRODUCTS = ['Content library', 'Programs', 'Coaching', 'Clubs', 'Community groups'];

describe('studioNav', () => {
  it('eight sections; each role sees those it can open (G15, G38)', () => {
    expect(labels('owner')).toEqual([...PRODUCTS, 'Space page', 'People', 'Sales']);
    expect(labels('admin')).toEqual([...PRODUCTS, 'Space page', 'People', 'Sales']);
    expect(labels('assistant')).toEqual([...PRODUCTS, 'Space page']);
    expect(labels('support')).toEqual(['People']);
    expect(studioNav(null)).toEqual([]);
  });

  it('tabs show only pages the role may open', () => {
    expect(tabs('owner', 'Space page')).toEqual(['Pages', 'Menu', 'Look']);
    expect(tabs('assistant', 'Space page')).toEqual(['Pages', 'Menu']);
    expect(tabs('owner', 'People')).toEqual(['Everyone', 'Customers', 'Team']);
    expect(tabs('support', 'People')).toEqual(['Everyone', 'Customers']);
    expect(tabs('owner', 'Sales')).toEqual(['Offers', 'Coupons', 'Payments']);
    expect(tabs('admin', 'Sales')).toEqual(['Offers', 'Coupons']);
  });

  it('a section opens its first page; first section is where /studio sends a viewer without programs access', () => {
    expect(studioNav('support')[0]?.href).toBe('/studio/people');
  });
});
