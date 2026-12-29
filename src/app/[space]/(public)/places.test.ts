import { globSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { placeOf } from './places';

const ROOT = 'src/app/[space]/(public)';
/** Pages that name themselves: front page, sign-in steps, the site's own pages (menu entry), test tools. */
const OWN_TITLE = ['/', '/[page]', '/account', '/account/password', '/account/subscriptions', '/claim/[token]', '/dev/login', '/dev/mail', '/forgot', '/join', '/login', '/unsubscribe', '/welcome'];

const routes = globSync('**/page.tsx', { cwd: ROOT }).map((file) => {
  const parts = file.split('/').slice(0, -1).filter((p) => !p.startsWith('('));
  return `/${parts.join('/')}`;
});

describe('placeOf', () => {
  it('names the area of every page', () => {
    expect(routes.length).toBeGreaterThan(30);
    expect(routes.filter((r) => placeOf(r, []) === null).toSorted()).toEqual(OWN_TITLE);
  });

  it('names a page of the site by its menu entry', () => {
    const links = [{ label: 'About me', href: '/about' }];
    expect(placeOf('/about', links)?.label).toBe('About me');
    expect(placeOf('/imprint', links)).toBeNull();
  });

  it('an area wins over a menu entry that points into it', () => {
    expect(placeOf('/programs/waltz', [{ label: 'Course', href: '/programs/waltz' }])?.label).toBe('Programs');
  });

  it('front page has none, even with a menu entry', () => {
    expect(placeOf('/', [{ label: 'Start', href: '/' }])).toBeNull();
  });
});
