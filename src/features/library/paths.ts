// Member library paths (host-relative). SSOT.
import { libraryHref } from '@/lib/routes';

export { libraryHref };
export const libraryItemHref = (id: string): string => `${libraryHref}/${id}`;
/** Uploaded file: route checks access, then 302 to a signed URL. */
export const libraryFileHref = (id: string): string => `${libraryItemHref(id)}/file`;
