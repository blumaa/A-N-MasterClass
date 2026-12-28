import { strFromU8, unzipSync } from 'fflate';

/** Every file of a zip as text (tests). */
export async function unzip(chunks: AsyncIterable<Uint8Array>): Promise<Record<string, string>> {
  const all: Uint8Array[] = [];
  for await (const c of chunks) all.push(c);
  return Object.fromEntries(Object.entries(unzipSync(new Uint8Array(Buffer.concat(all)))).map(([name, data]) => [name, strFromU8(data)]));
}
