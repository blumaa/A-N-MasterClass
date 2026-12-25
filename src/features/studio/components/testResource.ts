// Test data: one library resource.
import type { Resource } from '@/lib/data/types';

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
