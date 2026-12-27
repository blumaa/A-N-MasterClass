// Path -> page file and its layouts, as the App Router does it: route groups are skipped, a fixed
// name wins over a dynamic part. Lets a story name a screen by its address only. The root layout
// (<html>) is left out: Storybook's preview stands in for it.
const APP = '/src/app/';

export type RouteMatch = { page: string; layouts: string[]; params: Record<string, string> };

const isGroup = (segment: string): boolean => segment.startsWith('(');
const dynamicName = (segment: string): string | null => /^\[(\w+)\]$/.exec(segment)?.[1] ?? null;

/** Folder of a file under app/, e.g. `[space]/(public)`; '' = root. */
const folderOf = (file: string): string => file.slice(APP.length).split('/').slice(0, -1).join('/');

function readParams(route: readonly string[], parts: readonly string[]): Record<string, string> | null {
  if (route.length !== parts.length) return null;
  const params: Record<string, string> = {};
  for (const [i, segment] of route.entries()) {
    const name = dynamicName(segment);
    if (name) params[name] = decodeURIComponent(parts[i]!);
    else if (segment !== parts[i]) return null;
  }
  return params;
}

/** Sorts fixed names before dynamic parts, first difference wins. */
const rank = (route: readonly string[]): string => route.map((s) => (dynamicName(s) ? '1' : '0')).join('');

export function matchRoute(files: readonly string[], pathname: string): RouteMatch | null {
  const parts = pathname.split('/').filter(Boolean);
  const hits = files
    .filter((file) => file.endsWith('/page.tsx'))
    .flatMap((page) => {
      const route = folderOf(page).split('/').filter((s) => s !== '' && !isGroup(s));
      const params = readParams(route, parts);
      return params ? [{ page, params, rank: rank(route) }] : [];
    })
    .sort((a, b) => a.rank.localeCompare(b.rank));
  const hit = hits[0];
  if (!hit) return null;
  const folder = `${folderOf(hit.page)}/`;
  const layouts = files
    .filter((file) => file.endsWith('/layout.tsx') && folderOf(file) !== '' && folder.startsWith(`${folderOf(file)}/`))
    .sort((a, b) => a.length - b.length);
  return { page: hit.page, layouts, params: hit.params };
}
