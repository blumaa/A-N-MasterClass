// Studio upload ticket (download files, podcast audio, content library files): checks
// the viewer may edit the product (products.edit, same space, right kind) and the file fits, then
// signs an upload into the product's folder (uploadPath). The browser sends the bytes straight to
// Storage; the form then saves the returned path, which the feature command checks again with
// isProductPath.
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import { EPISODE_MAX_BYTES } from '@/lib/data/types';
import { formatBytes } from '@/lib/format/bytes';
import type { ProductKind } from '@/lib/data/types';
import { RESOURCE_MAX_BYTES, type FileStore } from './fileStore';
import { SITE_IMAGE_ACCEPT, SITE_IMAGE_MAX_BYTES, siteImageProblem } from './siteImages';
import { libraryPath, uploadPath } from './uploadPath';

/** What is uploaded. `document`, `audio`, `picture` = content library files (G35). */
export const UPLOAD_KINDS = ['download', 'podcast', 'document', 'audio', 'picture'] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];

/** productId: only for kinds that belong to a product. */
export type UploadRequest = { productId?: string; kind: UploadKind; fileName: string; sizeBytes: number };
export type UploadTicket = { ok: true; uploadUrl: string; path: string } | { ok: false; message: string };

export type UploadRule = {
  /** The product the file belongs to must be of this kind; null = the space's content library. */
  productKind: ProductKind | null;
  maxBytes: number;
  /** File picker filter; the server checks the name again. */
  accept?: string;
  /** Allowed types, shown before the size. */
  types?: string;
};

/** Per upload kind: product kind, size ceiling, file name rule (episodes: .mp3, as the DB checks). */
export const UPLOAD_RULES: Record<UploadKind, UploadRule> = {
  download: { productKind: 'download', maxBytes: RESOURCE_MAX_BYTES },
  podcast: { productKind: 'podcast', maxBytes: EPISODE_MAX_BYTES, accept: '.mp3,audio/mpeg', types: 'MP3 only' },
  document: { productKind: null, maxBytes: RESOURCE_MAX_BYTES },
  audio: { productKind: null, maxBytes: EPISODE_MAX_BYTES, accept: '.mp3,audio/mpeg', types: 'MP3 only' },
  picture: { productKind: null, maxBytes: SITE_IMAGE_MAX_BYTES, accept: SITE_IMAGE_ACCEPT, types: 'JPG, PNG or WebP' },
};

export const NO_UPLOAD = 'You do not have permission to upload files.';
const NOT_FOUND = 'Not found. It may have been deleted.';
const fail = (message: string): UploadTicket => ({ ok: false, message });

const wellFormed = (r: UploadRequest): boolean =>
  (r?.productId === undefined || typeof r.productId === 'string') &&
  typeof r?.fileName === 'string' &&
  UPLOAD_KINDS.includes(r.kind) &&
  Number.isSafeInteger(r.sizeBytes);

function fileProblem({ kind, fileName, sizeBytes }: UploadRequest): string | null {
  if (kind === 'picture') return siteImageProblem({ fileName, sizeBytes });
  const { maxBytes } = UPLOAD_RULES[kind];
  if (sizeBytes < 1) return 'The file is empty.';
  if (sizeBytes > maxBytes) return `The file is too large (max ${formatBytes(maxBytes)}).`;
  if ((kind === 'podcast' || kind === 'audio') && !/\.mp3$/i.test(fileName)) return 'Audio must be an .mp3 file.';
  return null;
}

/** Null: the product is missing, of another space or of another kind. */
async function uploadPathFor(repo: Repo, req: UploadRequest, file: { spaceId: string; id: string; fileName: string }): Promise<string | null> {
  const { productKind } = UPLOAD_RULES[req.kind];
  if (productKind === null) return libraryPath(file);
  const product = req.productId === undefined ? null : await repo.product(req.productId);
  if (!product || product.spaceId !== file.spaceId || product.kind !== productKind) return null;
  return uploadPath({ ...file, productId: product.id });
}

export async function requestUpload(repo: Repo, files: FileStore, viewer: Viewer, req: UploadRequest, newId: () => string): Promise<UploadTicket> {
  if (!viewer.profile || !viewerCan(viewer, 'products.edit')) return fail(NO_UPLOAD);
  if (!wellFormed(req)) return fail('Invalid upload request.');
  const file = { spaceId: viewer.space.id, id: newId(), fileName: req.fileName };
  const path = await uploadPathFor(repo, req, file);
  if (!path) return fail(NOT_FOUND);
  const problem = fileProblem(req);
  if (problem) return fail(problem);
  return { ok: true, uploadUrl: await files.uploadUrl(path), path };
}
