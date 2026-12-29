import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateSection } from '@/lib/site/sections';
import { isSiteImagePath } from '@/lib/storage/siteImages';
import { FIDDLE_IDS, seedFiddle } from './seedFiddle';
import { seedDb, SEED_IDS } from './seed';
import { seedPhotos } from './seedPhotos';
import { seedSite } from './seedSite';

const db = seedPhotos(seedFiddle(seedSite(seedDb())));
const file = (path: string) => join(import.meta.dirname, 'photos', path.split('/').at(-1)!);

describe('seedPhotos', () => {
  it('every program has a cover, in its own space folder, with a file behind it', () => {
    const programs = db.products.filter((p) => p.kind === 'program' && p.spaceId !== SEED_IDS.hub);
    expect(programs.map((p) => p.id)).toEqual(expect.arrayContaining([SEED_IDS.program, SEED_IDS.patterns, FIDDLE_IDS.program]));
    for (const p of programs) {
      expect(isSiteImagePath(p.coverPath!, p.spaceId), p.slug).toBe(true);
      expect(existsSync(file(p.coverPath!)), p.slug).toBe(true);
    }
  });

  it('front page heroes show a photo, before and after publishing', () => {
    for (const spaceId of [SEED_IDS.alexander, SEED_IDS.natasha]) {
      const home = db.pages.find((p) => p.spaceId === spaceId && p.isHome)!;
      for (const sections of [home.draft, home.published!]) {
        const hero = sections.find((s) => s.kind === 'hero')!;
        expect(existsSync(file(hero.fields.image))).toBe(true);
        expect(validateSection(hero, hero.fields, hero.items, spaceId)).toMatchObject({ ok: true });
      }
    }
  });
});
