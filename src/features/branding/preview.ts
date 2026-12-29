// Live preview values. brand.css and look aliases resolve at :root, so setting --brand-* on a
// wrapper would not re-derive them; the preview sets every resolved colour instead.
import { toCss } from '@/lib/color/color';
import { lookDeclarations, LOOKS } from '@/tokens/looks';
import { resolveBrand, type BrandColors } from '@/tokens/resolveBrand';
import { fontDecls, type Theme } from './theme';

/** Only aliases that reference other vars vary with the brand; literal values (fonts, shadow
 * channels, fixed scrims) are already right from brand.css. */
const isDerivedColour = ([token, value]: [string, string]) => !token.startsWith('--br-') && value.includes('var(');

export function previewVars(theme: Theme & { colors: BrandColors }): Record<string, string> {
  const declared = lookDeclarations(theme.look);
  const color = resolveBrand(theme.colors, declared);
  return {
    ...Object.fromEntries(
      Object.entries(declared)
        .filter(isDerivedColour)
        .map(([token]) => [token, toCss(color(token))]),
    ),
    ...LOOKS[theme.look].shape,
    ...fontDecls(theme),
  };
}
