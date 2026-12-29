// Composition root of the client's copy: reads one stored file (G50).
import 'server-only';
import type { OpenedFile } from '@/features/platform/api/copy/organizationCopy';
import type { CopyFile } from '@/features/platform/api/copy/shelf';
import { getFileStore } from '@/lib/storage/getFileStore';
import { chunksOf } from '@/lib/stream/webStream';

/** Longest wait for one file. */
const FILE_MS = 60_000;

export async function openCopyFile({ bucket, path }: CopyFile): Promise<OpenedFile> {
  const res = await fetch(await getFileStore(bucket).signedUrl(path), { cache: 'no-store', signal: AbortSignal.timeout(FILE_MS) });
  if (!res.ok || !res.body) throw new Error(`file store answered ${res.status}`);
  const size = res.headers.get('content-length');
  return { size: size === null ? null : Number(size), body: chunksOf(res.body) };
}
