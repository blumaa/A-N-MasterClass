import { describe, expect, it } from 'vitest';
import { accountLinks, headerLinks } from './topBarLinks';

const site = [
  { label: 'Blog', href: '/blog' },
  { label: 'About', href: '/about' },
];
const sections = [
  { label: 'Community', href: '/community' },
  { label: 'Events', href: '/events' },
  { label: 'Members', href: '/members' },
];

describe('headerLinks', () => {
  it('adds Library for a signed-in member', () => {
    expect(headerLinks({ site, signedIn: true, studio: false }).map((l) => l.label)).toEqual(['Blog', 'About', 'Library']);
  });

  it('keeps a Library link the site already has', () => {
    const own = [...site, { label: 'My courses', href: '/library' }];
    expect(headerLinks({ site: own, signedIn: true, studio: false })).toEqual(own);
  });

  it('community member: Community, Events, Members after the site links (G30), none twice', () => {
    const own = [...site, { label: 'Our forum', href: '/community' }];
    expect(headerLinks({ site: own, signedIn: true, studio: false, sections }).map((l) => l.label)).toEqual([
      'Blog',
      'About',
      'Our forum',
      'Events',
      'Members',
      'Library',
    ]);
  });

  it('shows only site links to visitors', () => {
    expect(headerLinks({ site, signedIn: false, studio: false })).toEqual(site);
  });

  it('Studio: a way back to the site instead of site links', () => {
    expect(headerLinks({ site, signedIn: true, studio: true, sections })).toEqual([{ label: 'View site', href: '/' }]);
  });
});

describe('hub (platform host, G29)', () => {
  it('header: Discover home and Community, no Library', () => {
    expect(headerLinks({ site, signedIn: true, studio: false, hub: true })).toEqual([
      { label: 'Discover', href: '/' },
      { label: 'Community', href: '/community' },
    ]);
  });

  it('header: Discover, then the sections', () => {
    expect(headerLinks({ site, signedIn: true, studio: false, hub: true, sections }).map((l) => l.label)).toEqual([
      'Discover',
      'Community',
      'Events',
      'Members',
    ]);
  });

  it('signed out: Join free too', () => {
    expect(headerLinks({ site, signedIn: false, studio: false, hub: true }).at(-1)).toEqual({ label: 'Join free', href: '/join' });
  });

  it('account: no Library', () => {
    expect(accountLinks({ staff: true, hub: true }).map((l) => l.label)).toEqual(['Studio', 'Settings']);
    expect(accountLinks({ staff: false, hub: true }).map((l) => l.label)).toEqual(['Settings']);
  });
});

describe('accountLinks', () => {
  it('Library, Studio for staff, Settings', () => {
    expect(accountLinks({ staff: true }).map((l) => l.label)).toEqual(['Library', 'Studio', 'Settings']);
    expect(accountLinks({ staff: false })).toEqual([
      { label: 'Library', href: '/library' },
      { label: 'Settings', href: '/settings' },
    ]);
  });

  it('Moderation for anyone who moderates a channel (G30: out of the forum)', () => {
    expect(accountLinks({ staff: false, moderation: true }).map((l) => [l.label, l.href])).toEqual([
      ['Library', '/library'],
      ['Moderation', '/moderation'],
      ['Settings', '/settings'],
    ]);
  });
});
