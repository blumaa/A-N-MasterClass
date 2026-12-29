// Files of the client's copy: each stored file once, under a readable name next to the page that links it.
import { downloadName } from '@/lib/format/bytes';
import type { Bucket } from '@/lib/storage/fileStore';
import { slugify } from '@/lib/text/slugify';

export type CopyFile = { bucket: Bucket; path: string; /** Path in the zip. */ to: string };

export type Shelf = {
  files: readonly CopyFile[];
  /** Puts a file in `<folder>/files` and returns the link from a page in `folder`. */
  put(folder: string, bucket: Bucket, path: string, title: string): string;
};

/** First free one of name, name-2, name-3. */
export function uniqueNames(): (name: string) => string {
  const taken = new Set<string>();
  return (name) => {
    const dot = name.lastIndexOf('.');
    const [stem, end] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
    let free = name;
    for (let n = 2; taken.has(free); n += 1) free = `${stem}-${n}${end}`;
    taken.add(free);
    return free;
  };
}

export function createShelf(): Shelf {
  const files: CopyFile[] = [];
  const links = new Map<string, string>();
  const unique = uniqueNames();
  return {
    files,
    put(folder, bucket, path, title) {
      const key = `${folder}|${bucket}|${path}`;
      const known = links.get(key);
      if (known) return known;
      const to = unique(`${folder}/files/${downloadName(slugify(title) || 'file', path)}`);
      const link = to.slice(folder.length + 1);
      files.push({ bucket, path, to });
      links.set(key, link);
      return link;
    },
  };
}
