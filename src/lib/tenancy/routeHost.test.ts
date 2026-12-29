// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { routeHost, servedSlug, spaceSlugForHost } from './routeHost';

const find = vi.fn(async (host: string) => (host === 'alexander.example' ? { slug: 'alexander', host } : null));

describe('routeHost', () => {
  it('looks up only custom hosts', async () => {
    find.mockClear();
    expect(await routeHost('natasha.masterclass.test', '/a', 'masterclass.test', find)).toEqual({ rewrite: '/natasha/a' });
    expect(find).not.toHaveBeenCalled();
  });

  it('rewrites a known custom host under its space; port and case ignored', async () => {
    expect(await routeHost('Alexander.Example:443', '/', 'masterclass.test', find)).toEqual({ rewrite: '/alexander' });
    expect(find).toHaveBeenCalledWith('alexander.example');
  });

  it('unknown custom host is not found', async () => {
    expect(await routeHost('nobody.example', '/', 'masterclass.test', find)).toEqual({ notFound: true });
  });
});

describe('spaceSlugForHost', () => {
  it('subdomain slug without a lookup', async () => {
    find.mockClear();
    expect(await spaceSlugForHost('natasha.masterclass.test', 'masterclass.test', find)).toBe('natasha');
    expect(find).not.toHaveBeenCalled();
  });

  it('custom host via the lookup; unknown host is null', async () => {
    expect(await spaceSlugForHost('alexander.example', 'masterclass.test', find)).toBe('alexander');
    expect(await spaceSlugForHost('nobody.example', 'masterclass.test', find)).toBeNull();
  });

  it('platform host belongs to no space; neither does an empty host', async () => {
    expect(await spaceSlugForHost('masterclass.test', 'masterclass.test', find)).toBeNull();
    expect(await spaceSlugForHost(null, 'masterclass.test', find)).toBeNull();
  });

  it('served slug only picks between a space and its organization on one address (G55)', async () => {
    const shared = async (host: string) => ({ slug: 'fiddle', host, organizationSlug: 'old-time-fiddle' });
    const slug = (served: string | null) => spaceSlugForHost('fiddle.example', 'masterclass.test', shared, served);
    expect(await slug('old-time-fiddle')).toBe('old-time-fiddle');
    expect(await slug('fiddle')).toBe('fiddle');
    expect(await slug('natasha')).toBe('fiddle');
    expect(await slug(null)).toBe('fiddle');
    expect(await spaceSlugForHost('alexander.example', 'masterclass.test', find, 'natasha')).toBe('alexander');
  });

  it('servedSlug reads the rewrite', () => {
    expect(servedSlug({ rewrite: '/fiddle' })).toBe('fiddle');
    expect(servedSlug({ rewrite: '/old-time-fiddle/community' })).toBe('old-time-fiddle');
  });
});
