import { describe, expect, it } from 'vitest';
import { accountLinks, headerLinks, previewChoices } from './topBarLinks';

const site = [
  { label: 'Blog', href: '/blog' },
  { label: 'About', href: '/about' },
];
const HOME = { label: 'Home', href: '/open-community?next=%2Fhome' };
const sections = [
  { label: 'Community', href: '/community' },
  { label: 'Events', href: '/events' },
  { label: 'Members', href: '/members' },
];

describe('headerLinks', () => {
  it('signed in: Home first (G35), then the site and Community (into Discover, G31)', () => {
    expect(headerLinks({ site, signedIn: true, studio: false })).toEqual([
      HOME,
      ...site,
      { label: 'Community', href: '/open-community' },
    ]);
  });

  it('keeps a Clubs link the site already has', () => {
    const own = [{ label: 'Our clubs', href: '/clubs' }];
    expect(headerLinks({ site: own, signedIn: true, studio: false, clubs: true }).map((l) => l.label)).toEqual(['Home', 'Our clubs', 'Community']);
  });

  it('Library after Clubs, for people of a space that has one (G39)', () => {
    const labels = headerLinks({ site: [], signedIn: true, studio: false, clubs: true, library: true }).map((l) => l.label);
    expect(labels).toEqual(['Home', 'Clubs', 'Library', 'Community']);
  });

  it('no community sections on a space (G31: the one community lives in Discover)', () => {
    expect(headerLinks({ site, signedIn: true, studio: false, sections }).map((l) => l.label)).toEqual([
      'Home',
      'Blog',
      'About',
      'Community',
    ]);
  });

  it('visitors: site links, Community and Join free (on the platform host)', () => {
    expect(headerLinks({ site, signedIn: false, studio: false })).toEqual([
      ...site,
      { label: 'Community', href: '/open-community' },
      { label: 'Join free', href: '/open-community?next=%2Fjoin' },
    ]);
  });

  it('Clubs before Community while the space has a published club (G32)', () => {
    const labels = (signedIn: boolean) => headerLinks({ site: [], signedIn, studio: false, clubs: true }).map((l) => l.label);
    expect(labels(true)).toEqual(['Home', 'Clubs', 'Community']);
    expect(labels(false)).toEqual(['Clubs', 'Community', 'Join free']);
  });

  it('Programs before Clubs while the space has a published program: opens the list on the front page', () => {
    const links = headerLinks({ site: [], signedIn: false, studio: false, programs: true, clubs: true });
    expect(links.map((l) => l.label)).toEqual(['Programs', 'Clubs', 'Community', 'Join free']);
    expect(links[0]).toEqual({ label: 'Programs', href: '/#offers', under: '/programs' });
  });

  it('no Programs on the hub or in Studio', () => {
    const labels = (at: { hub?: boolean; studio: boolean }) => headerLinks({ site, signedIn: true, programs: true, ...at }).map((l) => l.label);
    expect(labels({ hub: true, studio: false })).not.toContain('Programs');
    expect(labels({ studio: true })).not.toContain('Programs');
  });

  it('Studio: Home and a way back to the site instead of site links', () => {
    expect(headerLinks({ site, signedIn: true, studio: true, sections })).toEqual([HOME, { label: 'View site', href: '/' }]);
  });
});

describe('hub (platform host, G29)', () => {
  it('header: Home, Discover and Community', () => {
    expect(headerLinks({ site, signedIn: true, studio: false, hub: true })).toEqual([
      { label: 'Home', href: '/home' },
      { label: 'Discover', href: '/' },
      { label: 'Community', href: '/community' },
    ]);
  });

  it('header: Home, Discover, then the sections', () => {
    expect(headerLinks({ site, signedIn: true, studio: false, hub: true, sections }).map((l) => l.label)).toEqual([
      'Home',
      'Discover',
      'Community',
      'Events',
      'Members',
    ]);
  });

  it('signed out: Join free too', () => {
    expect(headerLinks({ site, signedIn: false, studio: false, hub: true }).at(-1)).toEqual({ label: 'Join free', href: '/join' });
  });
});

describe('accountLinks', () => {
  it('Studio for staff, Settings (Home is in the bar)', () => {
    expect(accountLinks({ staff: true }).map((l) => l.label)).toEqual(['Studio', 'Settings']);
    expect(accountLinks({ staff: false })).toEqual([{ label: 'Settings', href: '/settings' }]);
  });

  it('Moderation for anyone who moderates a channel (G30: out of the forum)', () => {
    expect(accountLinks({ staff: false, moderation: true }).map((l) => [l.label, l.href])).toEqual([
      ['Moderation', '/moderation'],
      ['Settings', '/settings'],
    ]);
  });
});

describe('previewChoices (G38)', () => {
  it('offers the modes not on, and the way back during one', () => {
    expect(previewChoices(undefined, false)).toEqual(['member', 'unpaid']);
    expect(previewChoices('member', false)).toEqual(['unpaid', null]);
    expect(previewChoices('unpaid', false)).toEqual(['member', null]);
  });

  it('nothing is sold on the hub: member only', () => {
    expect(previewChoices(undefined, true)).toEqual(['member']);
  });
});
