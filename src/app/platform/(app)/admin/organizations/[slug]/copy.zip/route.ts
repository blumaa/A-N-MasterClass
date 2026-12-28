// The client's copy of one organization (G50). Platform owner only; 404 otherwise.
import { openCopyFile } from '@/app/platform/openCopyFile';
import { organizationCopy } from '@/features/platform/api/copy/organizationCopy';
import { currentPlatformAdmin } from '@/lib/auth/currentViewer';
import { getServiceRepo } from '@/lib/data/getRepo';
import { streamOf } from '@/lib/stream/webStream';
import { zipChunks } from '@/lib/zip/zipStream';

export const maxDuration = 300;
/** Files stop here, so the zip always gets its end before maxDuration. */
const FILES_MS = 220_000;

export async function GET(_req: Request, ctx: RouteContext<'/platform/admin/organizations/[slug]/copy.zip'>) {
  if (!(await currentPlatformAdmin())) return new Response(null, { status: 404 });
  const { slug } = await ctx.params;
  const entries = await organizationCopy({ repo: getServiceRepo(), open: openCopyFile, now: () => new Date(), until: new Date(Date.now() + FILES_MS) }, slug);
  if (!entries) return new Response(null, { status: 404 });
  return new Response(streamOf(zipChunks(entries)), {
    headers: {
      'content-type': 'application/zip',
      'content-disposition': `attachment; filename="${slug}-copy.zip"`,
      'cache-control': 'no-store',
    },
  });
}
