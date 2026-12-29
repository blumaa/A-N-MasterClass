// Content library of a space (G35): list with search, plus one page per item. Editors only; null = no access
// or not in this space.
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import { tagsOf, wordMatcher, wordsOfResource, type ContentFilter } from '@/lib/content/search';
import type { Repo } from '@/lib/data/repo';
import type { ContentType, ContentUse, Lesson, LessonStep, Part, PublishStatus, Resource, Step } from '@/lib/data/types';
import type { LibraryKind } from '../contentKinds';
import { studioContentHref, studioProgramHref } from '../paths';
import { quizEditor, type EditorQuestion } from './curriculum';
import { countUses } from './uses';

export type LibraryItem = {
  type: ContentType;
  id: string;
  kind: LibraryKind;
  title: string;
  /** The content itself, to look at or play from the list. Null: a step or lesson. */
  resource: Resource | null;
  /** Steps and lessons only. */
  status: PublishStatus | null;
  tags: string[];
  /** In how many steps, lessons or programs. */
  uses: number;
  /** Members see it in their library: marked, and the library is on. */
  shown: boolean;
};
export type LibraryFilter = ContentFilter<LibraryKind>;
/** Member library switch (G39): owner and admins only. */
export type MemberSwitch = { on: boolean };
export type Library = { items: LibraryItem[]; tags: string[]; empty: boolean; memberSwitch: MemberSwitch | null };

/** A step, lesson or program that holds the item. */
export type Place = { kind: 'Step' | 'Lesson' | 'Program'; title: string; href: string };

const HOLDER = { resources: 'Step', steps: 'Lesson', lessons: 'Program' } as const satisfies Record<ContentType, Place['kind']>;

type Entry = { item: LibraryItem; words: string };

const wordsOfStep = (s: Step): string => [s.title, s.description].join(' ');

export async function contentLibrary(repo: Repo, viewer: Viewer, filter: LibraryFilter): Promise<Library | null> {
  if (!viewerCan(viewer, 'products.edit')) return null;
  const spaceId = viewer.space.id;
  const [resources, steps, lessons, uses] = await Promise.all([
    repo.resources(spaceId),
    repo.spaceSteps(spaceId),
    repo.spaceLessons(spaceId),
    repo.contentUses(spaceId),
  ]);
  const used = countUses(uses);
  const count = (id: string) => used[id] ?? 0;
  const built = (type: 'steps' | 'lessons', kind: 'step' | 'lesson') => (s: Step): Entry => ({
    item: { type, id: s.id, kind, title: s.title, resource: null, status: s.status, tags: [], uses: count(s.id), shown: false },
    words: wordsOfStep(s),
  });
  const entries: Entry[] = [
    ...resources.map((r) => ({
      item: {
        type: 'resources' as const,
        id: r.id,
        kind: r.kind,
        title: r.title,
        resource: r,
        status: null,
        tags: r.tags,
        uses: count(r.id),
        shown: viewer.space.libraryOn && r.inLibrary,
      },
      words: wordsOfResource(r),
    })),
    ...steps.map(built('steps', 'step')),
    ...lessons.map(built('lessons', 'lesson')),
  ];
  const hasWords = wordMatcher(filter.query);
  const matches = ({ item, words }: Entry) =>
    (!filter.kind || item.kind === filter.kind) && (!filter.tag || item.tags.includes(filter.tag)) && hasWords(words);
  return {
    items: entries.filter(matches).map((e) => e.item),
    tags: tagsOf(resources),
    empty: entries.length === 0,
    memberSwitch: viewerCan(viewer, 'settings.manage') ? { on: viewer.space.libraryOn } : null,
  };
}

/** Where an item is used, with links to edit there. */
async function placesOf(repo: Repo, viewer: Viewer, type: ContentType, id: string, uses: ContentUse[]): Promise<Place[]> {
  const found = new Map(uses.filter((u) => u.type === type && u.itemId === id).map((u) => [u.holderId, u.holderTitle]));
  if (found.size === 0) return [];
  const slugs = type === 'lessons' ? new Map((await repo.products(viewer.space.id)).map((p) => [p.id, p.slug])) : null;
  const hrefOf = (holderId: string) =>
    slugs ? studioProgramHref(slugs.get(holderId) ?? '') : studioContentHref(type === 'resources' ? 'steps' : 'lessons', holderId);
  return [...found].map(([holderId, title]) => ({ kind: HOLDER[type], title, href: hrefOf(holderId) }));
}

export type LibraryResource = { resource: Resource; places: Place[]; memberLibraryOn: boolean };

export async function libraryResource(repo: Repo, viewer: Viewer, id: string): Promise<LibraryResource | null> {
  if (!viewerCan(viewer, 'products.edit')) return null;
  const resource = await repo.resource(id);
  if (resource?.spaceId !== viewer.space.id) return null;
  const places = await placesOf(repo, viewer, 'resources', id, await repo.contentUses(viewer.space.id));
  return { resource, places, memberLibraryOn: viewer.space.libraryOn };
}

export type LibraryStep = {
  step: Step;
  parts: Part[];
  places: Place[];
  quizzes: Record<string, EditorQuestion[]>;
  /** Everything "Pick from library" offers. */
  resources: Resource[];
  /** How many steps hold each used resource, by resource id. */
  resourceUses: Record<string, number>;
};

export async function libraryStep(repo: Repo, viewer: Viewer, id: string): Promise<LibraryStep | null> {
  if (!viewerCan(viewer, 'products.edit')) return null;
  const step = await repo.step(id);
  if (step?.spaceId !== viewer.space.id) return null;
  const [parts, resources, uses] = await Promise.all([
    repo.parts(id),
    repo.resources(viewer.space.id),
    repo.contentUses(viewer.space.id),
  ]);
  const [places, quizzes] = await Promise.all([placesOf(repo, viewer, 'steps', id, uses), quizEditor(repo, viewer, parts)]);
  return {
    step,
    parts,
    places,
    quizzes: quizzes ?? {},
    resources,
    resourceUses: countUses(uses.filter((u) => u.type === 'resources')),
  };
}

export type LibraryLesson = { lesson: Lesson; steps: LessonStep[]; places: Place[]; librarySteps: Step[] };

export async function libraryLesson(repo: Repo, viewer: Viewer, id: string): Promise<LibraryLesson | null> {
  if (!viewerCan(viewer, 'products.edit')) return null;
  const lesson = await repo.lesson(id);
  if (lesson?.spaceId !== viewer.space.id) return null;
  const [steps, librarySteps, uses] = await Promise.all([
    repo.lessonSteps([id]),
    repo.spaceSteps(viewer.space.id),
    repo.contentUses(viewer.space.id),
  ]);
  return { lesson, steps, librarySteps, places: await placesOf(repo, viewer, 'lessons', id, uses) };
}
