'use server';
// Upload ticket for images. Space from Host (actionViewer). Site images + avatars: public bucket,
// checks in requestSiteImageUpload. Lesson images: private program folder, checks in requestUpload.
import { randomUUID } from 'node:crypto';
import { actionViewer } from '@/lib/auth/actionViewer';
import { getRepo } from '@/lib/data/getRepo';
import { getFileStore } from '@/lib/storage/getFileStore';
import { requestUpload, type UploadTicket } from '@/lib/storage/requestUpload';
import {
  NO_IMAGE_UPLOAD,
  requestAvatarUpload,
  requestSiteImageUpload,
  type SiteImageRequest,
} from '@/lib/storage/requestSiteImageUpload';

/** `lesson` = the program id; the picture goes into that program's folder. */
export type ImageTarget = 'site' | 'avatar' | { lesson: string };

export async function requestImageUploadAction(target: ImageTarget, req: SiteImageRequest): Promise<UploadTicket> {
  const viewer = await actionViewer();
  if (!viewer) return { ok: false, message: NO_IMAGE_UPLOAD };
  if (typeof target === 'object' && target !== null) {
    const ticket = { productId: target.lesson, kind: 'lessonImage' as const, fileName: req?.fileName, sizeBytes: req?.sizeBytes };
    return requestUpload(getRepo(), getFileStore(), viewer, ticket, randomUUID);
  }
  const request = target === 'avatar' ? requestAvatarUpload : requestSiteImageUpload;
  return request(getFileStore('site'), viewer, req, randomUUID);
}
