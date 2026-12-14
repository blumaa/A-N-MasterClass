import { describe, expect, it } from 'vitest';
import { PART_KINDS } from '@/lib/data/types';
import { ADDABLE_PART_KINDS, PART_KIND_LABELS } from './partKinds';

describe('PART_KIND_LABELS', () => {
  it('has a capitalised label for every kind', () => {
    for (const k of PART_KINDS) expect(PART_KIND_LABELS[k]).toMatch(/^[A-Z]/);
  });
});

describe('ADDABLE_PART_KINDS', () => {
  it('offers only block kinds that have an editor and a player view (no embed yet)', () => {
    expect(ADDABLE_PART_KINDS).toEqual(['video', 'text', 'image', 'download', 'quiz']);
  });
});
