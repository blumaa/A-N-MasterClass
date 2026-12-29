// Temporary photos of the sample spaces, until the teachers send their own. Sample data only.
// Files: ./photos (sources in ./photos/SOURCES.md), addresses: samplePhotoSrc.ts.
import type { Db } from './db';
import { SEED_IDS } from './seed';
import { FIDDLE_IDS } from './seedFiddle';

const COVERS: Record<string, string> = {
  [SEED_IDS.program]: 'rope-strand.jpg',
  [SEED_IDS.patterns]: 'rope-knots.jpg',
  'prod-floor-work': 'rope-floor.jpg',
  [FIDDLE_IDS.program]: 'violin.jpg',
  [FIDDLE_IDS.club]: 'violin-table.jpg',
};

const HEROES: Record<string, string> = {
  [SEED_IDS.alexander]: 'rope-strand.jpg',
  [SEED_IDS.natasha]: 'rope-floor.jpg',
};

export function seedPhotos(db: Db): Db {
  const path = (spaceId: string, file: string) => `${spaceId}/site/${file}`;
  for (const product of db.products) {
    const file = COVERS[product.id];
    if (file) product.coverPath = path(product.spaceId, file);
  }
  // Draft, published page and its version share the section, so one write reaches all three.
  for (const home of db.pages.filter((p) => p.isHome)) {
    const hero = home.draft.find((s) => s.kind === 'hero');
    const file = HEROES[home.spaceId];
    if (hero && file) hero.fields.image = path(home.spaceId, file);
  }
  return db;
}
