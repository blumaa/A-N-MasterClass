// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createDevFileStore, devFileResponse, keepDevFile } from './devFiles';

const at = (url: string) => new URL(url, 'http://a.localhost').pathname.replace('/api/dev-files/', '');

describe('dev files', () => {
  it('serves back what was uploaded, then forgets it when removed', async () => {
    const store = createDevFileStore('resources');
    const key = at(await store.uploadUrl('sp/library/a b.mp3'));
    keepDevFile(decodeURIComponent(key), new Blob(['tune'], { type: 'audio/mpeg' }));
    const res = devFileResponse(decodeURIComponent(at(await store.signedUrl('sp/library/a b.mp3'))));
    expect(res.headers.get('content-type')).toBe('audio/mpeg');
    expect(await res.text()).toBe('tune');
    await store.remove(['sp/library/a b.mp3']);
    expect(await devFileResponse('resources/sp/library/a b.mp3').text()).not.toBe('tune');
  });

  it('serves a stand-in for a seeded file', () => {
    expect(devFileResponse('resources/x/talk.mp3').headers.get('content-type')).toBe('audio/wav');
    expect(devFileResponse('resources/x/tie.jpg').headers.get('content-type')).toBe('image/svg+xml');
    expect(devFileResponse('resources/x/list.pdf').headers.get('content-type')).toBe('text/plain');
  });
});
