// Storage keys of content library files: `<spaceId>/library/<id>-<safe name>`. SSOT for where an
// upload lands and for the check that a saved path belongs to the space's library.

const MAX_STEM = 80;

const slug = (s: string): string =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Lower-case, dash-separated base name with its extension; no folders. "file" when nothing is left. */
export function safeFileName(name: string): string {
  const base = name.split(/[/\\]/).at(-1) ?? '';
  const dot = base.lastIndexOf('.');
  const hasExt = dot > 0;
  const stem = slug(hasExt ? base.slice(0, dot) : base).slice(0, MAX_STEM).replace(/-+$/, '') || 'file';
  const ext = hasExt ? slug(base.slice(dot + 1)).replace(/-/g, '') : '';
  return ext ? `${stem}.${ext}` : stem;
}

const libraryFolder = (spaceId: string) => `${spaceId}/library/`;

export const libraryPath = ({ spaceId, id, fileName }: { spaceId: string; id: string; fileName: string }): string =>
  `${libraryFolder(spaceId)}${id}-${safeFileName(fileName)}`;

const ID_PREFIX = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}-/i;

/** File name to show people: no folders, no id. */
export const shownFileName = (path: string): string => (path.split('/').at(-1) ?? path).replace(ID_PREFIX, '');

/** True when `path` is one object directly in `folder` (ends with '/'). SQL: in_folder(). */
export function inFolder(path: string, folder: string): boolean {
  if (!path.startsWith(folder)) return false;
  const rest = path.slice(folder.length);
  return rest.length > 0 && !rest.includes('/');
}

/** True when `path` is one object directly in the space's library folder. */
export const isLibraryPath = (path: string, spaceId: string): boolean => inFolder(path, libraryFolder(spaceId));
