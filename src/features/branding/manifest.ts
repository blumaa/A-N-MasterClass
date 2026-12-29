// Per-space web app manifest (G20): installs as the instructor's own app.
// Icon = the uploaded browser icon (square, at least 512 px); without one, browsers fall back
// to a page screenshot.
import type { MetadataRoute } from 'next';
import { toHex } from '@/lib/color/color';
import { lookDeclarations } from '@/tokens/looks';
import { DEFAULT_BRAND, resolveBrand } from '@/tokens/resolveBrand';
import type { Theme } from './theme';

export function spaceManifest(name: string, theme: Pick<Theme, 'look' | 'colors'>, iconSrc?: string | null): MetadataRoute.Manifest {
  const color = resolveBrand(theme.colors ?? DEFAULT_BRAND, lookDeclarations(theme.look));
  return {
    name,
    short_name: name,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    theme_color: toHex(color('--mds-accent')),
    background_color: toHex(color('--mds-surface-page')),
    ...(iconSrc ? { icons: [{ src: iconSrc, sizes: '512x512', purpose: 'any' as const }] } : {}),
  };
}
