import { describe, expect, it } from 'vitest';
import { RESOURCE_TITLE_MAX } from '@/lib/data/types';
import { newFile, titleOfFile } from './newFile';

describe('newFile', () => {
  it('knows the kind from the file name', () => {
    const kind = (name: string) => {
      const f = newFile(name);
      return f.ok && f.kind;
    };
    expect(['a.MP3', 'a.m4a', 'a.wav'].map(kind)).toEqual(['audio', 'audio', 'audio']);
    expect(['a.jpg', 'a.JPEG', 'a.png', 'a.webp'].map(kind)).toEqual(['picture', 'picture', 'picture', 'picture']);
    expect(['a.pdf', 'notes.docx', 'README'].map(kind)).toEqual(['document', 'document', 'document']);
  });

  it('says what to do with files that would not play or show', () => {
    expect(newFile('a.mov')).toMatchObject({ ok: false, message: expect.stringContaining('Vimeo') });
    expect(newFile('a.HEIC')).toMatchObject({ ok: false, message: expect.stringContaining('JPG') });
    expect(newFile('a.flac')).toMatchObject({ ok: false, message: expect.stringContaining('MP3') });
  });

  it('makes a readable name', () => {
    expect(titleOfFile('01_Warm-up.mp3')).toBe('01 Warm up');
    expect(titleOfFile('.mp3')).toBe('.mp3');
    expect(titleOfFile(`${'a'.repeat(500)}.pdf`)).toHaveLength(RESOURCE_TITLE_MAX);
  });
});
