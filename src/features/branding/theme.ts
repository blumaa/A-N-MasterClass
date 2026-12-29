// Runtime theme: look, the 7 brand inputs and fonts set on :root per request. brand.css stays
// static and derives every --mds-* alias from them at :root (plan: Branding).
import { fontStack, type FontId } from '@/lib/fonts/catalog';
import { BRAND_INPUTS } from '@/tokens/brandInputs';
import { lookColors, lookFonts, LOOKS, type LookId } from '@/tokens/looks';
import { brandVar, type BrandColors, type Declarations } from '@/tokens/resolveBrand';

export const HEX = /^#[0-9a-f]{6}$/i;

export type Theme = { look: LookId; colors: BrandColors | null; fontHeading: FontId | null; fontBody: FontId | null };

/** Exactly the 7 inputs, each #rrggbb. Anything else = null. */
export function parseBrandColors(value: unknown): BrandColors | null {
  if (typeof value !== 'object' || value === null) return null;
  const entries = Object.entries(value);
  if (entries.length !== BRAND_INPUTS.length) return null;
  const record = value as Record<string, unknown>;
  for (const input of BRAND_INPUTS) {
    const v = record[input];
    if (typeof v !== 'string' || !HEX.test(v)) return null;
  }
  return value as BrandColors;
}

/** Values reach a <style> tag; only validated hex may pass. */
function inputDecls(colors: BrandColors): string {
  return BRAND_INPUTS.map((input) => {
    const value = colors[input];
    if (!HEX.test(value)) throw new Error(`brand ${input} is not #rrggbb: ${JSON.stringify(value)}`);
    return `${brandVar(input)}:${value};`;
  }).join('');
}

const decls = (values: Declarations): string =>
  Object.entries(values)
    .map(([token, value]) => `${token}:${value};`)
    .join('');

export function fontDecls(theme: Omit<Theme, 'colors'>): Declarations {
  const { heading, body } = lookFonts(theme.look, theme);
  return { '--mds-font-display': fontStack(heading), '--mds-font-body': fontStack(body) };
}

/** Whole space: look + own colours + letters. Specificity above brand.css (:root). */
export function spaceCss(theme: Theme): string {
  const look = LOOKS[theme.look];
  return `:root:root{color-scheme:${look.scheme};${theme.colors ? inputDecls(theme.colors) : ''}${decls({
    ...lookColors(theme.look),
    ...look.shape,
    ...fontDecls(theme),
  })}}`;
}

/** One program's own colours, above the space. The look stays: its var()s re-derive on the same element. */
export const programCss = (colors: BrandColors | null): string => (colors ? `:root:root:root{${inputDecls(colors)}}` : '');
