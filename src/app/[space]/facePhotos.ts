// Photo URLs of a space's people, for <Faces>. `spaceId`: whose people (a DM thread may be another space's). Signed-in pages only (G40: visitors see no photos).
import 'server-only';
import type { FaceMap } from '@/components/Face/Face';
import type { Viewer } from '@/lib/auth/viewer';
import { getRepo } from '@/lib/data/getRepo';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';

export async function facePhotos(viewer: Viewer, spaceId: string): Promise<FaceMap> {
  if (!viewer.profile) return {};
  const people = await getRepo().spaceProfiles(spaceId);
  return Object.fromEntries(people.flatMap((p) => (p.avatarPath ? [[p.profileId, siteImageSrc(p.avatarPath)]] : [])));
}
