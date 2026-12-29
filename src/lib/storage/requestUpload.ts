// Studio upload ticket for content library files (G37): checks the viewer may edit content
// (products.edit) and the file fits, then signs an upload into the space's library folder. The
// browser sends the bytes straight to Storage; the form then saves the returned path, which the
// feature command checks again with isLibraryPath.
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import { AUDIO_MAX_BYTES } from '@/lib/data/types';
import { formatBytes } from '@/lib/format/bytes';
import { RESOURCE_MAX_BYTES, type FileStore } from './fileStore';
import { SITE_IMAGE_ACCEPT, SITE_IMAGE_MAX_BYTES, siteImageProblem } from './siteImages';
import { libraryPath } from './uploadPath';

export const UPLOAD_KINDS = ['document', 'audio', 'picture'] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];

export type UploadRequest = { kind: UploadKind; fileName: string; sizeBytes: number };
export type UploadTicket = { ok: true; uploadUrl: string; path: string } | { ok: false; message: string };

export type UploadRule = {
  maxBytes: number;
  /** File picker filter; the server checks the name again. */
  accept?: string;
  /** Allowed types, shown before the size. */
  types?: string;
};

/** Per upload kind: size ceiling, file name rule. */
export const UPLOAD_RULES: Record<UploadKind, UploadRule> = {
  document: { maxBytes: RESOURCE_MAX_BYTES },
  audio: { maxBytes: AUDIO_MAX_BYTES, accept: '.mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/wav', types: 'MP3, M4A or WAV' },
  picture: { maxBytes: SITE_IMAGE_MAX_BYTES, accept: SITE_IMAGE_ACCEPT, types: 'JPG, PNG or WebP' },
};

/** File names each kind takes. Every browser plays these audio types. */
export const AUDIO_NAME = /\.(mp3|m4a|wav)$/i;

export const NO_UPLOAD = 'You do not have permission to upload files.';
const fail = (message: string): UploadTicket => ({ ok: false, message });

const wellFormed = (r: UploadRequest): boolean =>
  typeof r?.fileName === 'string' &&
  UPLOAD_KINDS.includes(r.kind) &&
  Number.isSafeInteger(r.sizeBytes);

function fileProblem({ kind, fileName, sizeBytes }: UploadRequest): string | null {
  if (kind === 'picture') return siteImageProblem({ fileName, sizeBytes });
  const { maxBytes } = UPLOAD_RULES[kind];
  if (sizeBytes < 1) return 'The file is empty.';
  if (sizeBytes > maxBytes) return `The file is too large (max ${formatBytes(maxBytes)}).`;
  if (kind === 'audio' && !AUDIO_NAME.test(fileName)) return 'Audio must be an MP3, M4A or WAV file.';
  return null;
}

export async function requestUpload(files: FileStore, viewer: Viewer, req: UploadRequest, newId: () => string): Promise<UploadTicket> {
  if (!viewer.profile || !viewerCan(viewer, 'products.edit')) return fail(NO_UPLOAD);
  if (!wellFormed(req)) return fail('Invalid upload request.');
  const problem = fileProblem(req);
  if (problem) return fail(problem);
  const path = libraryPath({ spaceId: viewer.space.id, id: newId(), fileName: req.fileName });
  return { ok: true, uploadUrl: await files.uploadUrl(path), path };
}
