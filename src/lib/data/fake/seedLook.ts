// Look row of a sample space; replaces the one it has.
import type { LookId } from '@/tokens/looks';
import type { BrandColors } from '@/tokens/resolveBrand';
import type { SpaceBranding } from '../types';
import type { Db } from './db';

export function seedLook(db: Db, spaceId: string, look: LookId, colors: BrandColors | null = null): void {
  const row: SpaceBranding = { spaceId, look, colors, fontHeading: null, fontBody: null, logoPath: null, faviconPath: null, headerDisplay: 'title' };
  db.branding = [...db.branding.filter((b) => b.spaceId !== spaceId), row];
}
