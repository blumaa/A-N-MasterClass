import { describe, expect, it } from 'vitest';
import { landingOf } from './landing';

describe('landingOf', () => {
  it('opens what was just made on its own page', () => {
    expect(landingOf({ op: 'createProgram', title: 'A', slug: 'a' }, 'p1', null)).toBe('/studio/programs/a');
    expect(landingOf({ op: 'copyContent', type: 'steps', id: 's1' }, 's2', null)).toBe('/studio/library/steps/s2');
    expect(landingOf({ op: 'createResource', kind: 'text', title: 'A', stepId: null }, 'r1', null)).toBe('/studio/library/resources/r1');
  });

  it('stays in the builder when the new item was added to something', () => {
    expect(landingOf({ op: 'createResource', kind: 'text', title: 'A', stepId: 's1' }, 'r1', null)).toBeNull();
    expect(landingOf({ op: 'createLesson', title: 'A', programId: 'p1' }, 'l1', null)).toBeNull();
  });

  it('stays in the list after an upload', () => {
    expect(landingOf({ op: 'createResource', kind: 'audio', title: 'A', stepId: null, content: { filePath: 'x' } }, 'r1', null)).toBeNull();
  });

  it('follows a Studio path only', () => {
    const del = { op: 'deleteContent', type: 'steps', id: 's1' } as const;
    expect(landingOf(del, undefined, '/studio/library')).toBe('/studio/library');
    expect(landingOf(del, undefined, 'https://evil.example')).toBeNull();
  });
});
