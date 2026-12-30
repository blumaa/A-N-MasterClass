// One file from the browser to Storage: ticket from the server, then the bytes straight to the bucket.
// Throws an Error with a message for the user when it is refused or fails.
import { putFile } from '@/lib/storage/putFile';
import type { UploadKind } from '@/lib/storage/requestUpload';
import { requestUploadAction } from './actions';

export type StoredFile = { path: string; bytes: number };

export async function uploadFile(kind: UploadKind, file: File, onProgress: (percent: number) => void): Promise<StoredFile> {
  const ticket = await requestUploadAction({ kind, fileName: file.name, sizeBytes: file.size });
  if (!ticket.ok) throw new Error(ticket.message);
  await putFile(ticket.uploadUrl, file, onProgress);
  return { path: ticket.path, bytes: file.size };
}

export const UPLOAD_LABELS = {
  uploading: 'Uploading',
  processing: 'Processing',
  done: 'Uploaded',
  error: 'Upload failed',
  cancel: 'Cancel',
  retry: 'Retry',
  remove: 'Remove',
};

export const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));
