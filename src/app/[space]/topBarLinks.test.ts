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
  it('signed in: Community (into Discover, G31) then Library', () => {
    expect(headerLinks({ site, signedIn: true, studio: false })).toEqual([
      ...site,
      { label: 'Community', href: '/open-community' },
      { label: 'Library', href: '/library' },
    ]);
  });

  it('keeps a Library link the site already has', () => {
    const own = [...site, { label: 'My courses', href: '/library' }];
    expect(headerLinks({ site: own, signedIn: true, studio: false }).map((l) => l.label)).toEqual([
      'Blog',
      'About',
      'My courses',
      'Community',
    ]);
  });

  it('no community sections on a space (G31: the one community lives in Discover)', () => {
    expect(headerLinks({ site, signedIn: true, studio: false, sections }).map((l) => l.label)).toEqual([
      'Blog',
      'About',
      'Community',
      'Library',
    ]);
  });

  it('visitors: site links and Community', () => {
    expect(headerLinks({ site, signedIn: false, studio: false })).toEqual([...site, { label: 'Community', href: '/open-community' }]);
  });

  it('Clubs before Community while the space has a published club (G32)', () => {
    const labels = (signedIn: boolean) => headerLinks({ site: [], signedIn, studio: false, clubs: true }).map((l) => l.label);
    expect(labels(true)).toEqual(['Clubs', 'Community', 'Library']);
    expect(labels(false)).toEqual(['Clubs', 'Community']);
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
    expect(accountLinks({ staff: true, hub: true }).map((l) => l.label)).toEqual(['My activity', 'Studio', 'Settings']);
    expect(accountLinks({ staff: false, hub: true }).map((l) => l.href)).toEqual(['/activity', '/settings']);
  });
});

describe('accountLinks', () => {
  it('Library, Studio for staff, Settings', () => {
    expect(accountLinks({ staff: true }).map((l) => l.label)).toEqual(['My activity', 'Library', 'Studio', 'Settings']);
    expect(accountLinks({ staff: false })).toEqual([
      { label: 'My activity', href: '/open-community?next=%2Factivity' },
      { label: 'Library', href: '/library' },
      { label: 'Settings', href: '/settings' },
    ]);
  });

  it('Moderation for anyone who moderates a channel (G30: out of the forum)', () => {
    expect(accountLinks({ staff: false, moderation: true }).map((l) => [l.label, l.href])).toEqual([
      ['My activity', '/open-community?next=%2Factivity'],
      ['Library', '/library'],
      ['Moderation', '/moderation'],
      ['Settings', '/settings'],
    ]);
  });
});
