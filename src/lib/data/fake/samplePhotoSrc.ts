// Address of a sample photo (seedPhotos.ts), served by the app itself.
import type { StaticImageData } from 'next/image';
import ropeFloor from './photos/rope-floor.jpg';
import ropeKnots from './photos/rope-knots.jpg';
import ropeStrand from './photos/rope-strand.jpg';
import violinTable from './photos/violin-table.jpg';
import violin from './photos/violin.jpg';

const PHOTOS: Record<string, StaticImageData> = {
  'rope-floor.jpg': ropeFloor,
  'rope-knots.jpg': ropeKnots,
  'rope-strand.jpg': ropeStrand,
  'violin-table.jpg': violinTable,
  'violin.jpg': violin,
};

/** null = not a sample photo. */
export const samplePhotoSrc = (path: string): string | null => PHOTOS[path.split('/').at(-1) ?? '']?.src ?? null;
