// Proves a brand against the MDS accessibility contract (the package ships the pairs so
// an app can hold its own brand to them). Shared by the live editor and the save action.
import contract from '@mond-design-system/tokens/contrast-contract.json';
import { composite, contrastRatio, mixOklab, parseColor, toHex, type Rgba } from '@/lib/color/color';
import { BRAND_GRAPH } from '@/tokens/brandGraph.generated';
import { BRAND_INPUTS, type BrandInput } from '@/tokens/brandInputs';
import { brandVar, resolveBrand, type BrandColors, type Scheme } from '@/tokens/resolveBrand';

export type ContrastFailure = { scheme: Scheme; fg: string; bg: string; ratio: number; min: number };

/** Schemes the product ships. Dark exists in brand.css but no UI turns it on yet. */
export const SHIPPED_SCHEMES: readonly Scheme[] = ['light'];

export function contrastFailures(colors: BrandColors, schemes: readonly Scheme[] = SHIPPED_SCHEMES): ContrastFailure[] {
  const failures: ContrastFailure[] = [];
  for (const scheme of schemes) {
    const color = resolveBrand(colors, scheme);
    const page = color('--mds-surface-page');
    for (const rule of contract.contrast) {
      for (const bgToken of rule.bg) {
        // Translucent tokens are judged as painted: bg over the page, fg over that bg.
        const bg = composite(color(bgToken), page);
        const fg = composite(color(rule.fg), bg);
        const ratio = contrastRatio(fg, bg);
        if (ratio < rule.ratio) failures.push({ scheme, fg: rule.fg, bg: bgToken, ratio, min: rule.ratio });
      }
    }
  }
  return failures;
}

const VAR_REF = /var\((--[a-z0-9-]+)\)/g;
const INPUT_BY_VAR = new Map(BRAND_INPUTS.map((i) => [brandVar(i), i]));

/** Brand inputs a token is derived from (walks brand.css var() references). */
function tokenInputs(token: string, scheme: Scheme, seen = new Set<string>()): BrandInput[] {
  const input = INPUT_BY_VAR.get(token);
  if (input) return [input];
  if (seen.has(token)) return [];
  seen.add(token);
  const value = (scheme === 'dark' ? BRAND_GRAPH.dark[token] : undefined) ?? BRAND_GRAPH.light[token] ?? '';
  return [...value.matchAll(VAR_REF)].flatMap((m) => tokenInputs(m[1]!, scheme, seen));
}

/** The brand colours behind the failing pairs, in BRAND_INPUTS order, each once. */
export function failingInputs(failures: readonly ContrastFailure[]): BrandInput[] {
  const hit = new Set(failures.flatMap((f) => [...tokenInputs(f.fg, f.scheme), ...tokenInputs(f.bg, f.scheme)]));
  return BRAND_INPUTS.filter((i) => hit.has(i));
}

const BLACK: Rgba = { r: 0, g: 0, b: 0, alpha: 1 };
const WHITE: Rgba = { r: 1, g: 1, b: 1, alpha: 1 };
const STEPS = 50;

/** Smallest shift of one colour toward black or white that clears every failure, else null. */
function shiftOne(colors: BrandColors, input: BrandInput): { colors: BrandColors; amount: number } | null {
  const from = parseColor(colors[input])!;
  for (let step = 1; step <= STEPS; step++) {
    const amount = step / STEPS;
    for (const target of [BLACK, WHITE]) {
      const next = { ...colors, [input]: toHex(mixOklab(from, target, amount)) };
      if (contrastFailures(next).length === 0) return { colors: next, amount };
    }
  }
  return null;
}

/**
 * Auto-fix: nudge one colour just enough to pass the contract. Tries the colour the
 * person just changed first, then the colours named in the failures. null = no single
 * colour fixes it (the person picks by hand).
 */
export function readableColors(colors: BrandColors, changed?: BrandInput): BrandColors | null {
  const failures = contrastFailures(colors);
  if (failures.length === 0) return colors;
  if (changed) {
    const own = shiftOne(colors, changed);
    if (own) return own.colors;
  }
  const best = failingInputs(failures)
    .map((input) => shiftOne(colors, input))
    .filter((r) => r !== null)
    .sort((a, b) => a.amount - b.amount)[0];
  return best?.colors ?? null;
}
