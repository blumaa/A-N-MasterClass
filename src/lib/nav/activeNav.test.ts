import { describe, expect, it } from 'vitest';
import { activeNavHref } from './activeNav';

describe('activeNavHref', () => {
  const hrefs = ['/studio', '/studio/branding', '/studio/offers'];

  it('marks the section the path is in, longest match first', () => {
    expect(activeNavHref('/studio/branding', hrefs)).toBe('/studio/branding');
    expect(activeNavHref('/studio/offers/o1', hrefs)).toBe('/studio/offers');
    expect(activeNavHref('/studio', hrefs)).toBe('/studio');
    expect(activeNavHref('/studio/programs/p1', hrefs)).toBe('/studio');
  });

  it('matches whole path segments only', () => {
    expect(activeNavHref('/studio/sitemap', ['/studio/site'])).toBeNull();
  });
});
