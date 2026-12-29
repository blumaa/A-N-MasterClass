// Live preview values. brand.css and look aliases resolve at :root, so setting --brand-* on a
// wrapper would not re-derive them; the preview sets every resolved colour instead.
import { toCss } from '@/lib/color/color';
import { lookDeclarations, LOOKS } from '@/tokens/looks';
import { DEFAULT_BRAND, resolveBrand, type BrandColors } from '@/tokens/resolveBrand';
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

/** What the header paints with. Small on purpose: sent with every page. */
const HEADER_VAR = /^--(look-head-|look-line$|mds-font-|mds-radius-control$)/;

/** Look of one site's header, for a page themed by another (menu of the organization inside a space, G54). */
export const headerVars = (theme: Theme): Record<string, string> =>
  Object.fromEntries(Object.entries(previewVars({ ...theme, colors: theme.colors ?? DEFAULT_BRAND })).filter(([name]) => HEADER_VAR.test(name)));
