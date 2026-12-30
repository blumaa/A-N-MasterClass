// Dropped file -> what it becomes in the Content library. The name says enough: nobody picks a type.
import { RESOURCE_TITLE_MAX } from '@/lib/data/types';
import { AUDIO_NAME, type UploadKind } from '@/lib/storage/requestUpload';

export type NewFile = { ok: true; kind: UploadKind; title: string } | { ok: false; message: string };

const PICTURE = /\.(jpe?g|png|webp)$/i;
const OTHER_PICTURE = /\.(heic|heif|gif|tiff?|bmp|svg|avif)$/i;
const VIDEO = /\.(mp4|mov|m4v|webm|avi|mkv|wmv)$/i;
const OTHER_AUDIO = /\.(aiff?|flac|ogg|wma|aac)$/i;

/** "01_Warm-up.mp3" -> "01 Warm up". */
export function titleOfFile(fileName: string): string {
  const words = fileName.replace(/\.[^.]+$/, '').replace(/[-_\s]+/g, ' ').trim();
  return (words || fileName).slice(0, RESOURCE_TITLE_MAX).trim();
}

export function newFile(fileName: string): NewFile {
  if (VIDEO.test(fileName)) return { ok: false, message: 'Videos play from Vimeo. Put this one on Vimeo, then add its link here as a video.' };
  if (OTHER_PICTURE.test(fileName)) return { ok: false, message: 'Pictures must be JPG, PNG or WebP. Save it as one of those first.' };
  if (OTHER_AUDIO.test(fileName)) return { ok: false, message: 'Audio must be MP3, M4A or WAV. Save it as one of those first.' };
  const kind = AUDIO_NAME.test(fileName) ? 'audio' : PICTURE.test(fileName) ? 'picture' : 'document';
  return { ok: true, kind, title: titleOfFile(fileName) };
}
