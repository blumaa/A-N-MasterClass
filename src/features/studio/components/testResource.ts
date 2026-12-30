// Test data: one library resource, one row of the Content library.
import type { Resource } from '@/lib/data/types';
import type { LibraryItem } from '../api/library';

export const resource = (over: Partial<Resource> = {}): Resource => ({
  id: 'r1',
  spaceId: 'sp',
  kind: 'text',
  title: 'Safety',
  text: null,
  url: null,
  vimeoId: null,
  aspect: null,
  filePath: null,
  fileSize: null,
  altText: null,
  tags: [],
  inLibrary: false,
  createdAt: new Date('2026-12-01T00:00:00Z'),
  ...over,
});

export const libraryItem = (over: Partial<LibraryItem> = {}): LibraryItem => ({
  type: 'resources',
  id: 'r1',
  kind: 'text',
  title: 'Safety',
  resource: null,
  status: null,
  tags: [],
  uses: 0,
  shown: false,
  words: over.title ?? 'Safety',
  ...over,
});
