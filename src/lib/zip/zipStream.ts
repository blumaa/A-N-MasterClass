// A zip made while it is sent: one entry at a time, nothing kept in memory. fflate writes no zip64:
// the caller stays under ZIP_MAX_BYTES and ZIP_MAX_ENTRIES.
import { Zip, ZipDeflate, ZipPassThrough } from 'fflate';

/** The format ends at 4 GB and 65,535 entries. Room left for names and texts. */
export const ZIP_MAX_BYTES = 3_500_000_000;
export const ZIP_MAX_ENTRIES = 60_000;

/** Text is compressed; files (photos, audio, PDF) go in as they are. */
export type ZipEntry = { path: string; body: string | AsyncIterable<Uint8Array> };

export async function* zipChunks(entries: AsyncIterable<ZipEntry>): AsyncGenerator<Uint8Array> {
  let ready: Uint8Array[] = [];
  let failed: Error | null = null;
  const zip = new Zip((error, chunk) => {
    if (error) failed = error;
    else ready.push(chunk);
  });
  const take = (): Uint8Array[] => {
    if (failed) throw failed;
    const out = ready;
    ready = [];
    return out;
  };
  for await (const { path, body } of entries) {
    if (typeof body === 'string') {
      const text = new ZipDeflate(path, { level: 6 });
      zip.add(text);
      text.push(new TextEncoder().encode(body), true);
    } else {
      const file = new ZipPassThrough(path);
      zip.add(file);
      for await (const chunk of body) {
        file.push(chunk);
        yield* take();
      }
      file.push(new Uint8Array(0), true);
    }
    yield* take();
  }
  zip.end();
  yield* take();
}
