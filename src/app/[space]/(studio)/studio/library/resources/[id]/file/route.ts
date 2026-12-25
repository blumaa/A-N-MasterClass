// Uploaded file of a library resource, for editors of its space: 302 to a short-lived signed URL (never cached).
import { libraryResource } from '@/features/studio/api/library';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { getFileStore } from '@/lib/storage/getFileStore';
import { signedRedirect } from '@/lib/storage/signedRedirect';

export async function GET(_req: Request, ctx: RouteContext<'/[space]/studio/library/resources/[id]/file'>) {
  const { space, id } = await ctx.params;
  const viewer = await currentViewer(space);
  const path = viewer && (await libraryResource(getRepo(), viewer, id))?.resource.filePath;
  return signedRedirect(path ? await getFileStore().signedUrl(path) : null);
}
