// Files on sample data (DATA_SOURCE=fake, dev only): uploads stay in memory and play back, seeded
// paths get a stand-in. Served by /api/dev-files.
import type { Bucket, FileStore } from './fileStore';

const ROOT = '/api/dev-files';

// globalThis: one set of files across the bundles and reloads of the dev server.
const holder = globalThis as typeof globalThis & { __masterclassFiles?: Map<string, Blob> };
const files = (): Map<string, Blob> => (holder.__masterclassFiles ??= new Map());

const keyOf = (bucket: Bucket, path: string) => `${bucket}/${path}`;
const urlOf = (bucket: Bucket, path: string) => `${ROOT}/${keyOf(bucket, path).split('/').map(encodeURIComponent).join('/')}`;

export const keepDevFile = (key: string, file: Blob): void => void files().set(key, file);

export function createDevFileStore(bucket: Bucket): FileStore {
  return {
    signedUrl: async (path, download) => urlOf(bucket, path) + (download === undefined ? '' : `?download=${encodeURIComponent(download)}`),
    uploadUrl: async (path) => urlOf(bucket, path),
    remove: async (paths) => paths.forEach((path) => files().delete(keyOf(bucket, path))),
  };
}

const RATE = 8000;
const SECONDS = 8;

/** Soft tone as a WAV file (8-bit mono). */
function tone(): Blob {
  const length = RATE * SECONDS;
  const view = new DataView(new ArrayBuffer(44 + length));
  const word = (at: number, text: string) => [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  word(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  word(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  word(36, 'data');
  view.setUint32(40, length, true);
  for (let i = 0; i < length; i++) view.setUint8(44 + i, 128 + Math.round(24 * Math.sin((i / RATE) * 220 * 2 * Math.PI)));
  return new Blob([view.buffer], { type: 'audio/wav' });
}

const PICTURE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="100%" height="100%" fill="#ccc"/><text x="50%" y="50%" text-anchor="middle" font-family="sans-serif" font-size="48" fill="#555">Sample picture</text></svg>';

function standIn(key: string): Blob {
  if (/\.(mp3|m4a|wav)$/i.test(key)) return tone();
  if (/\.(jpe?g|png|webp)$/i.test(key)) return new Blob([PICTURE], { type: 'image/svg+xml' });
  return new Blob(['Sample file'], { type: 'text/plain' });
}

export function devFileResponse(key: string, download?: string | null): Response {
  const file = files().get(key) ?? standIn(key);
  const headers = new Headers({ 'content-type': file.type, 'content-length': String(file.size), 'cache-control': 'no-store' });
  if (download) headers.set('content-disposition', `attachment; filename*=UTF-8''${encodeURIComponent(download)}`);
  return new Response(file, { headers });
}
