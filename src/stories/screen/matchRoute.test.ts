import { describe, expect, it } from 'vitest';
import { matchRoute } from './matchRoute';

const APP = '/src/app';
const files = [
  'layout',
  'platform/layout',
  'platform/(discover)/page',
  'platform/(discover)/home/page',
  '[space]/layout',
  '[space]/(public)/layout',
  '[space]/(public)/(site)/page',
  '[space]/(public)/(site)/[page]/page',
  '[space]/(public)/(site)/(learn)/programs/[program]/layout',
  '[space]/(public)/(site)/(learn)/programs/[program]/[step]/page',
  '[space]/(public)/login/page',
].map((f) => `${APP}/${f}.tsx`);

describe('matchRoute', () => {
  it('finds a page through route groups, with its layouts from outside in', () => {
    expect(matchRoute(files, '/platform')).toEqual({
      page: `${APP}/platform/(discover)/page.tsx`,
      layouts: [`${APP}/platform/layout.tsx`],
      params: {},
    });
  });

  it('reads the dynamic parts', () => {
    expect(matchRoute(files, '/alexander/programs/shibari-101/step-intro')).toEqual({
      page: `${APP}/[space]/(public)/(site)/(learn)/programs/[program]/[step]/page.tsx`,
      layouts: ['[space]/layout', '[space]/(public)/layout', '[space]/(public)/(site)/(learn)/programs/[program]/layout'].map((f) => `${APP}/${f}.tsx`),
      params: { space: 'alexander', program: 'shibari-101', step: 'step-intro' },
    });
  });

  it('prefers a fixed name over a dynamic part', () => {
    expect(matchRoute(files, '/alexander/login')?.page).toBe(`${APP}/[space]/(public)/login/page.tsx`);
    expect(matchRoute(files, '/alexander/about')?.params).toEqual({ space: 'alexander', page: 'about' });
    expect(matchRoute(files, '/platform/home')?.page).toBe(`${APP}/platform/(discover)/home/page.tsx`);
  });

  it('decodes dynamic parts', () => {
    expect(matchRoute(files, '/alexander/a%20b')?.params.page).toBe('a b');
  });

  it('is null when no page answers', () => {
    expect(matchRoute(files, '/alexander/programs/x/y/z')).toBeNull();
  });
});
