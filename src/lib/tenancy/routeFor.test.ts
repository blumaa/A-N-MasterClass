// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { routeFor, PLATFORM_SEGMENT } from './routeFor';

describe('routeFor', () => {
  it('platform host serves platform pages only (G45)', () => {
    expect(routeFor({ kind: 'platform' }, '/')).toEqual({ rewrite: `/${PLATFORM_SEGMENT}` });
    for (const path of ['/admin', '/spaces/new', '/community', '/home', '/studio']) {
      expect(routeFor({ kind: 'platform' }, path)).toEqual({ rewrite: `/${PLATFORM_SEGMENT}${path}` });
    }
  });

  it('subdomain rewrites under the slug: space or organization', () => {
    expect(routeFor({ kind: 'subdomain', slug: 'natasha' }, '/')).toEqual({ rewrite: '/natasha' });
    expect(routeFor({ kind: 'subdomain', slug: 'natasha' }, '/programs/a')).toEqual({ rewrite: '/natasha/programs/a' });
    expect(routeFor({ kind: 'subdomain', slug: 'discover' }, '/home')).toEqual({ rewrite: '/discover/home' });
  });

  it('a slug equal to the platform segment, or no valid slug, is not found', () => {
    expect(routeFor({ kind: 'subdomain', slug: PLATFORM_SEGMENT }, '/')).toEqual({ notFound: true });
    expect(routeFor({ kind: 'subdomain', slug: 'bad_slug' }, '/')).toEqual({ notFound: true });
  });

  it('known custom host rewrites under its slug', () => {
    expect(routeFor({ kind: 'custom', host: 'x.de' }, '/a', { slug: 'natasha', host: 'x.de' })).toEqual({ rewrite: '/natasha/a' });
  });

  it('old custom host sends to the main one', () => {
    expect(routeFor({ kind: 'custom', host: 'old.de' }, '/a', { slug: 'natasha', host: 'x.de' })).toEqual({
      rewrite: '/natasha/a',
      movedTo: 'x.de',
    });
  });

  it('a host without a main one is served as it is', () => {
    expect(routeFor({ kind: 'custom', host: 'x.de' }, '/', { slug: 'natasha', host: null })).toEqual({ rewrite: '/natasha' });
  });

  it('one address for space and organization: the path picks (G55)', () => {
    const found = { slug: 'fiddle', host: 'x.de', organizationSlug: 'old-time-fiddle' };
    expect(routeFor({ kind: 'custom', host: 'x.de' }, '/community/a', found)).toEqual({ rewrite: '/old-time-fiddle/community/a' });
    expect(routeFor({ kind: 'custom', host: 'x.de' }, '/', found)).toEqual({ rewrite: '/fiddle' });
  });

  it('custom host without a space, or unknown host, is not found', () => {
    expect(routeFor({ kind: 'custom', host: 'x.de' }, '/a', null)).toEqual({ notFound: true });
    expect(routeFor({ kind: 'unknown' }, '/')).toEqual({ notFound: true });
  });
});
