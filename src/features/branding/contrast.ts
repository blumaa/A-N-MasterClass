// Proves a brand against the MDS accessibility contract (the package ships the pairs so
// an app can hold its own brand to them). Shared by the live editor and the save action.
import contract from '@mond-design-system/tokens/contrast-contract.json';
import { composite, contrastRatio, mixOklab, parseColor, toHex, type Rgba } from '@/lib/color/color';
import { BRAND_INPUTS, type BrandInput } from '@/tokens/brandInputs';
import { LOOK_PAIRS, lookDeclarations, type LookId } from '@/tokens/looks';
import { brandVar, resolveBrand, type BrandColors, type Declarations } from '@/tokens/resolveBrand';

export type ContrastFailure = { look: LookId; fg: string; bg: string; ratio: number; min: number };

const TEXT_MIN = 4.5;
const PAIRS: readonly { fg: string; bg: string; min: number }[] = [
  ...contract.contrast.flatMap((rule) => rule.bg.map((bg) => ({ fg: rule.fg, bg, min: rule.ratio }))),
  ...LOOK_PAIRS.map((pair) => ({ ...pair, min: TEXT_MIN })),
];

/** Judged as the space's look paints it: the same colours can pass in one look and fail in another. */
export function contrastFailures(colors: BrandColors, look: LookId): ContrastFailure[] {
  const color = resolveBrand(colors, lookDeclarations(look));
  const page = color('--mds-surface-page');
  return PAIRS.flatMap(({ fg, bg, min }) => {
    // Translucent tokens are judged as painted: bg over the page, fg over that bg.
    const under = composite(color(bg), page);
    const ratio = contrastRatio(composite(color(fg), under), under);
    return ratio < min ? [{ look, fg, bg, ratio, min }] : [];
  });
}

const VAR_REF = /var\((--[a-z0-9-]+)\)/g;
const INPUT_BY_VAR = new Map(BRAND_INPUTS.map((i) => [brandVar(i), i]));

/** Brand inputs a token is derived from (walks var() references). */
function tokenInputs(token: string, declared: Declarations, seen = new Set<string>()): BrandInput[] {
  const input = INPUT_BY_VAR.get(token);
  if (input) return [input];
  if (seen.has(token)) return [];
  seen.add(token);
  const value = declared[token] ?? '';
  return [...value.matchAll(VAR_REF)].flatMap((m) => tokenInputs(m[1]!, declared, seen));
}

/** The brand colours behind the failing pairs, in BRAND_INPUTS order, each once. */
export function failingInputs(failures: readonly ContrastFailure[]): BrandInput[] {
  const hit = new Set(failures.flatMap((f) => [f.fg, f.bg].flatMap((token) => tokenInputs(token, lookDeclarations(f.look)))));
  return BRAND_INPUTS.filter((i) => hit.has(i));
}

const BLACK: Rgba = { r: 0, g: 0, b: 0, alpha: 1 };
const WHITE: Rgba = { r: 1, g: 1, b: 1, alpha: 1 };
const STEPS = 50;

/** Smallest shift of one colour toward black or white that clears every failure, else null. */
function shiftOne(colors: BrandColors, look: LookId, input: BrandInput): { colors: BrandColors; amount: number } | null {
  const from = parseColor(colors[input])!;
  for (let step = 1; step <= STEPS; step++) {
    const amount = step / STEPS;
    for (const target of [BLACK, WHITE]) {
      const next = { ...colors, [input]: toHex(mixOklab(from, target, amount)) };
      if (contrastFailures(next, look).length === 0) return { colors: next, amount };
    }
  }
  return null;
}

/**
 * Auto-fix: nudge one colour just enough to pass the contract. Tries the colour the
 * person just changed first, then the colours named in the failures. null = no single
 * colour fixes it (the person picks by hand).
 */
export function readableColors(colors: BrandColors, look: LookId, changed?: BrandInput): BrandColors | null {
  const failures = contrastFailures(colors, look);
  if (failures.length === 0) return colors;
  if (changed) {
    const own = shiftOne(colors, look, changed);
    if (own) return own.colors;
  }
  const best = failingInputs(failures)
    .map((input) => shiftOne(colors, look, input))
    .filter((r) => r !== null)
    .sort((a, b) => a.amount - b.amount)[0];
  return best?.colors ?? null;
}
