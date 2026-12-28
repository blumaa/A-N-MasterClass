import { expect, it } from 'vitest';
import { unzip } from './testing/unzip';
import { zipChunks, type ZipEntry } from './zipStream';

async function* bytes(...parts: string[]) {
  for (const p of parts) yield new TextEncoder().encode(p);
}

it('any zip program can open it', async () => {
  async function* entries(): AsyncGenerator<ZipEntry> {
    yield { path: 'a/über.txt', body: 'Grüße' };
    yield { path: 'a/photo.jpg', body: bytes('one', 'two') };
    yield { path: 'empty.bin', body: bytes() };
  }
  expect(await unzip(zipChunks(entries()))).toEqual({ 'a/über.txt': 'Grüße', 'a/photo.jpg': 'onetwo', 'empty.bin': '' });
});

it('opens an entry only when the one before is sent', async () => {
  const seen: string[] = [];
  async function* entries(): AsyncGenerator<ZipEntry> {
    for (const path of ['1', '2']) {
      seen.push(path);
      yield { path, body: bytes('x') };
    }
  }
  const chunks = zipChunks(entries());
  await chunks.next();
  expect(seen).toEqual(['1']);
});

it('a failing entry fails the zip', async () => {
  async function* entries(): AsyncGenerator<ZipEntry> {
    yield { path: '1', body: 'x' };
    throw new Error('no database');
  }
  await expect(unzip(zipChunks(entries()))).rejects.toThrow('no database');
});
