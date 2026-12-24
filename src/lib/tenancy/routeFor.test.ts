// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { HUB_SLUG } from '@/config/platform';
import { routeFor, PLATFORM_SEGMENT } from './routeFor';

describe('routeFor', () => {
  it('platform host rewrites under the platform segment', () => {
    expect(routeFor({ kind: 'platform' }, '/')).toEqual({ rewrite: `/${PLATFORM_SEGMENT}` });
    expect(routeFor({ kind: 'platform' }, '/spaces/new')).toEqual({ rewrite: `/${PLATFORM_SEGMENT}/spaces/new` });
  });

  it('platform host serves the hub space for hub paths (G29)', () => {
    expect(routeFor({ kind: 'platform' }, '/community')).toEqual({ rewrite: `/${HUB_SLUG}/community` });
    expect(routeFor({ kind: 'platform' }, '/community/c/general')).toEqual({ rewrite: `/${HUB_SLUG}/community/c/general` });
    expect(routeFor({ kind: 'platform' }, '/notifications')).toEqual({ rewrite: `/${HUB_SLUG}/notifications` });
    for (const section of ['/events', '/events/challenges', '/members', '/members/leaderboard', '/messages/t1', '/moderation']) {
      expect(routeFor({ kind: 'platform' }, section)).toEqual({ rewrite: `/${HUB_SLUG}${section}` });
    }
    expect(routeFor({ kind: 'platform' }, '/studio/community')).toEqual({ rewrite: `/${HUB_SLUG}/studio/community` });
    expect(routeFor({ kind: 'platform' }, '/handoff')).toEqual({ rewrite: `/${HUB_SLUG}/handoff` });
    expect(routeFor({ kind: 'platform' }, '/communityx')).toEqual({ rewrite: `/${PLATFORM_SEGMENT}/communityx` });
    expect(routeFor({ kind: 'platform' }, '/admin')).toEqual({ rewrite: `/${PLATFORM_SEGMENT}/admin` });
  });

  it('My activity is a platform page (G33)', () => {
    expect(routeFor({ kind: 'platform' }, '/activity/calendar')).toEqual({ rewrite: `/${PLATFORM_SEGMENT}/activity/calendar` });
  });

  it('the hub slug is no subdomain space', () => {
    expect(routeFor({ kind: 'subdomain', slug: HUB_SLUG }, '/')).toEqual({ notFound: true });
  });

  it('subdomain rewrites under the space slug', () => {
    expect(routeFor({ kind: 'subdomain', slug: 'natasha' }, '/')).toEqual({ rewrite: '/natasha' });
    expect(routeFor({ kind: 'subdomain', slug: 'natasha' }, '/programs/a')).toEqual({ rewrite: '/natasha/programs/a' });
  });

  it('a slug equal to the platform segment is not found', () => {
    expect(routeFor({ kind: 'subdomain', slug: PLATFORM_SEGMENT }, '/')).toEqual({ notFound: true });
  });

  it('a slug that is not a valid slug is not found', () => {
    expect(routeFor({ kind: 'subdomain', slug: 'bad_slug' }, '/')).toEqual({ notFound: true });
  });

  it('custom host resolved to a slug rewrites under that slug', () => {
    expect(routeFor({ kind: 'custom', host: 'x.de' }, '/a', 'natasha')).toEqual({ rewrite: '/natasha/a' });
  });

  it('custom host without a known space is not found', () => {
    expect(routeFor({ kind: 'custom', host: 'x.de' }, '/a', null)).toEqual({ notFound: true });
  });

  it('unknown host is not found', () => {
    expect(routeFor({ kind: 'unknown' }, '/')).toEqual({ notFound: true });
  });
});
