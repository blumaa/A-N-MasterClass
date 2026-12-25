// Member library of a space (G39): the resources its editors marked "Show in library", searchable, for
// people who belong to the space. SQL can_read_library checks the same; the mark is checked here because
// members may also read resources of program steps.
import { belongsToSpace } from '@/lib/auth/belongs';
import type { Viewer } from '@/lib/auth/viewer';
import { tagsOf, wordMatcher, wordsOfResource, type ContentFilter } from '@/lib/content/search';
import type { Repo } from '@/lib/data/repo';
import type { Resource, ResourceKind } from '@/lib/data/types';

export type MemberFilter = ContentFilter<ResourceKind>;
export type MemberLibrary =
  /** The space has no library. */
  | { state: 'off' }
  /** Visitor, or a person with nothing in this space yet. */
  | { state: 'closed' }
  | { state: 'open'; items: Resource[]; tags: string[]; empty: boolean };

export async function memberLibrary(repo: Repo, viewer: Viewer, filter: MemberFilter, now: Date): Promise<MemberLibrary> {
  if (!viewer.space.libraryOn) return { state: 'off' };
  if (!(await belongsToSpace(repo, viewer, now))) return { state: 'closed' };
  const shown = (await repo.resources(viewer.space.id)).filter((r) => r.inLibrary);
  const hasWords = wordMatcher(filter.query);
  return {
    state: 'open',
    items: shown.filter(
      (r) => (!filter.kind || r.kind === filter.kind) && (!filter.tag || r.tags.includes(filter.tag)) && hasWords(wordsOfResource(r)),
    ),
    tags: tagsOf(shown),
    empty: shown.length === 0,
  };
}

/** One shown resource, or null unless this person may open it. */
export async function memberResource(repo: Repo, viewer: Viewer, id: string, now: Date): Promise<Resource | null> {
  if (!viewer.space.libraryOn || !(await belongsToSpace(repo, viewer, now))) return null;
  const resource = await repo.resource(id);
  return resource?.inLibrary && resource.spaceId === viewer.space.id ? resource : null;
}
