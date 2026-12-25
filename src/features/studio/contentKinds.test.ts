import { describe, expect, it } from 'vitest';
import { isLibraryKind, LIBRARY_KIND_LABELS, LIBRARY_KINDS } from './contentKinds';

describe('library kinds', () => {
  it('are the six atoms plus step and lesson, each with a capitalised label', () => {
    expect(LIBRARY_KINDS).toEqual(['text', 'video', 'picture', 'document', 'audio', 'link', 'step', 'lesson']);
    for (const k of LIBRARY_KINDS) expect(LIBRARY_KIND_LABELS[k]).toMatch(/^[A-Z]/);
  });

  it('refuses unknown filter values', () => {
    expect(isLibraryKind('video')).toBe(true);
    expect(isLibraryKind('embed')).toBe(false);
  });
});
