// File of a library resource for signedUrl. `name` = save-as name (documents); none = shown or played inline.
import { isFileKind, type Resource } from '@/lib/data/types';
import { downloadName } from '@/lib/format/bytes';

export function resourceFile(resource: Resource, title: string = resource.title): { path: string; name?: string } | null {
  if (!resource.filePath || !isFileKind(resource.kind)) return null;
  if (resource.kind !== 'document') return { path: resource.filePath };
  return { path: resource.filePath, name: downloadName(title, resource.filePath) };
}
