import { describe, expect, it } from 'vitest';
import { accountLinks, headerLinks, organizationHref, previewChoices, spaceLinks } from './topBarLinks';

const site = [
  { label: 'Blog', href: '/blog' },
  { label: 'About', href: '/about' },
];
const sections = [
  { label: 'Community', href: '/community' },
  { label: 'Events', href: '/events' },
  { label: 'Members', href: '/members' },
];
const over = (path: string) => `/open-community?next=${encodeURIComponent(path)}`;
const base = { signedIn: true, studio: false, hub: true, sections: [] };

describe('headerLinks: menu of the organization (G54)', () => {
  it('signed in: Home, Discover, Community', () => {
    expect(headerLinks(base)).toEqual([
      { label: 'Home', href: '/home' },
      { label: 'Discover', href: '/' },
      { label: 'Community', href: '/community' },
    ]);
  });

  it('community members: Events and Members too (G30)', () => {
    expect(headerLinks({ ...base, sections }).map((l) => l.label)).toEqual(['Home', 'Discover', 'Community', 'Events', 'Members']);
  });

  it('signed out: Join free last', () => {
    expect(headerLinks({ ...base, signedIn: false }).at(-1)).toEqual({ label: 'Join free', href: '/join' });
  });

  it.each([
    ['member', { ...base, sections }],
    ['signed in', base],
    ['visitor', { ...base, signedIn: false }],
  ])('same entries inside a space, handed over to the organization: %s', (_who, input) => {
    expect(headerLinks({ ...input, hub: false })).toEqual(headerLinks(input).map((l) => ({ label: l.label, href: over(l.href) })));
  });

  it('Studio: Home and a way back to the site', () => {
    expect(headerLinks({ ...base, studio: true, hub: false })).toEqual([
      { label: 'Home', href: over('/home') },
      { label: 'View site', href: '/' },
    ]);
  });

  it('organization name opens its front page from both', () => {
    expect([organizationHref(true), organizationHref(false)]).toEqual(['/', over('/')]);
  });
});

describe('spaceLinks: second row, the space itself (G54)', () => {
  const none = { site, programs: false, clubs: false, library: false };

  it('its own menu, then Programs, Clubs, Library while it has them', () => {
    expect(spaceLinks(none)).toEqual(site);
    expect(spaceLinks({ site, programs: true, clubs: true, library: true }).map((l) => l.label)).toEqual(['Blog', 'About', 'Programs', 'Clubs', 'Library']);
  });

  it('Programs opens the list on the front page', () => {
    expect(spaceLinks({ ...none, site: [], programs: true })).toEqual([{ label: 'Programs', href: '/#offers', under: '/programs' }]);
  });

  it('keeps a Clubs link the site already has', () => {
    const own = [{ label: 'Our clubs', href: '/clubs' }];
    expect(spaceLinks({ ...none, site: own, clubs: true })).toEqual(own);
  });
});

describe('accountLinks', () => {
  it('Studio for staff, Settings (Home is in the bar)', () => {
    expect(accountLinks({ staff: true, hub: true }).map((l) => l.label)).toEqual(['Studio', 'Settings']);
    expect(accountLinks({ staff: false, hub: true })).toEqual([{ label: 'Settings', href: '/settings' }]);
  });

  it('Moderation for anyone who moderates a channel (G30: out of the forum)', () => {
    expect(accountLinks({ staff: false, hub: true, moderation: true }).map((l) => [l.label, l.href])).toEqual([
      ['Moderation', '/moderation'],
      ['Settings', '/settings'],
    ]);
  });
});

describe('Moderation inside a space', () => {
  it('goes over to the organization', () => {
    expect(accountLinks({ staff: false, hub: false, moderation: true })[0]).toEqual({ label: 'Moderation', href: over('/moderation') });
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
