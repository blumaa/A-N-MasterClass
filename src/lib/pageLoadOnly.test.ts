import { describe, expect, it } from 'vitest';
import { pageLoadOnly } from './pageLoadOnly';

describe('pageLoadOnly', () => {
  it('lets a browser page load through', () => {
    expect(pageLoadOnly(new Request('http://a.test/open/x'))).toBeNull();
  });

  it('answers a Next router fetch with nothing, so the browser loads the page', async () => {
    const res = pageLoadOnly(new Request('http://a.test/open/x', { headers: { RSC: '1' } }));
    expect(res?.status).toBe(204);
    expect(res?.headers.get('content-type')).toBeNull();
  });
});
