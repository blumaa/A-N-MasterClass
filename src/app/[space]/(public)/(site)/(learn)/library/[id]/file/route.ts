// File of a member library item: same access as its page, then a 302 to a short-lived signed URL.
import { memberResource } from '@/features/library/api/memberLibrary';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { getFileStore } from '@/lib/storage/getFileStore';
import { resourceFile } from '@/lib/storage/resourceFile';
import { signedRedirect } from '@/lib/storage/signedRedirect';

export async function GET(_req: Request, ctx: RouteContext<'/[space]/library/[id]/file'>) {
  const { space, id } = await ctx.params;
  const viewer = await currentViewer(space);
  const resource = viewer && (await memberResource(getRepo(), viewer, id, new Date()));
  const file = resource && resourceFile(resource);
  return signedRedirect(file ? await getFileStore().signedUrl(file.path, file.name) : null);
}
