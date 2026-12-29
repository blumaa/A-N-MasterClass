// The five looks a space can pick (Studio > Look). SSOT: letters, corners, colour use.
// Layout per look lives in CSS modules under `[data-look='<id>']`. Colours stay the space's own seven:
// a look only says where each one goes, as var() expressions on :root next to brand.css.
import type { FontId } from '@/lib/fonts/catalog';
import { BRAND_GRAPH } from './brandGraph.generated';
import { SCHEMES, type Declarations, type Scheme } from './resolveBrand';

export const LOOK_IDS = ['tiles', 'calm', 'personal', 'stage', 'poster'] as const;
export type LookId = (typeof LOOK_IDS)[number];
export const DEFAULT_LOOK: LookId = 'personal';

export const isLookId = (value: unknown): value is LookId => (LOOK_IDS as readonly unknown[]).includes(value);

/** Areas a look paints. Each gets a fill, a text colour and a main-button colour. */
export const SURFACES = ['head', 'foot', 'bar', 'hero', 'strong', 'feature', 'end'] as const;
export type Surface = (typeof SURFACES)[number];

const v = (token: string) => `var(--${token})`;
const PAGE = v('mds-surface-page');
const CARD = v('mds-surface-card');
const INK = v('mds-text-primary');
const INVERSE = v('mds-text-inverse');
const SOFT = v('mds-accent-soft');
const SAND = v('look-sand');
const CLAY = v('look-clay');
const DEEP = v('look-deep');

type Action = readonly [bg: string, fg: string, hover: string];
const ACCENT: Action = [v('mds-accent'), v('mds-accent-contrast'), v('mds-accent-hover')];
/** Accent on a dark fill is hard to see: the button turns light. */
const LIGHT: Action = [SOFT, INK, CARD];
const DARK: Action = [INK, INVERSE, v('mds-accent-hover')];

type Paint = { bg: string; fg: string; action: Action };
const paint = (bg: string, fg: string, action: Action = ACCENT): Paint => ({ bg, fg, action });
const deep = paint(DEEP, INVERSE, LIGHT);
/** Stage only: whole block in the accent colour. */
const loud = paint(v('mds-accent'), v('mds-accent-contrast'), [v('mds-accent-contrast'), INK, PAGE]);

type Look = {
  label: string;
  hint: string;
  scheme: Scheme;
  heading: FontId;
  body: FontId;
  surfaces: Record<Surface, Paint>;
  /** Extra colour tokens; win over SHARED. */
  colors?: Declarations;
  /** Corners, gaps, lines, shadows. */
  shape: Declarations;
};

/** Colour tokens every look has. */
const SHARED: Declarations = {
  '--look-sand': 'color-mix(in oklab, var(--mds-border-subtle), var(--mds-border-strong) 18%)',
  '--look-clay': 'color-mix(in oklab, var(--mds-border-subtle), var(--mds-accent) 38%)',
  '--look-deep': 'color-mix(in oklab, var(--mds-surface-inverse), var(--mds-accent) 22%)',
  '--mds-action-bg': ACCENT[0],
  '--mds-action-fg': ACCENT[1],
  '--mds-action-bg-hover': ACCENT[2],
};

const shape = (s: { corner: string; gap: string; control: string; card: string; line?: string; shadow?: string }): Declarations => ({
  '--look-corner': s.corner,
  '--look-gap': s.gap,
  '--look-line': s.line ?? '0 solid transparent',
  '--look-shadow': s.shadow ?? 'none',
  '--mds-radius-control': s.control,
  '--mds-radius-card': s.card,
});

const SUNKEN_PAGE: Declarations = { '--mds-surface-page': 'color-mix(in oklab, var(--brand-page), var(--brand-hairline) 15%)' };

export const LOOKS: Record<LookId, Look> = {
  tiles: {
    label: 'Tiles',
    hint: 'Filled round tiles, bold simple letters.',
    scheme: 'light',
    heading: 'poppins',
    body: 'poppins',
    surfaces: { head: deep, foot: deep, bar: paint(SAND, INK), hero: deep, strong: deep, feature: paint(CLAY, INK), end: deep },
    colors: SUNKEN_PAGE,
    shape: shape({ corner: 'clamp(22px, 4vw, 30px)', gap: 'clamp(10px, 2vw, 14px)', control: '26px', card: '22px' }),
  },
  calm: {
    label: 'Calm',
    hint: 'Thin lines, light letters, much empty space.',
    scheme: 'light',
    heading: 'fraunces',
    body: 'dm-sans',
    surfaces: {
      head: paint(PAGE, INK),
      foot: paint(PAGE, INK),
      bar: paint(PAGE, INK),
      hero: deep,
      strong: deep,
      feature: paint(PAGE, INK),
      end: paint(SOFT, INK),
    },
    colors: SUNKEN_PAGE,
    shape: shape({ corner: '0', gap: 'clamp(20px, 4vw, 40px)', control: '0', card: '0', line: '1px solid var(--mds-border-strong)' }),
  },
  personal: {
    label: 'Personal',
    hint: 'Framed photo beside the words, white cards.',
    scheme: 'light',
    heading: 'lora',
    body: 'source-sans-3',
    surfaces: {
      head: paint(CARD, INK),
      foot: paint(SOFT, INK),
      bar: paint(CARD, INK),
      hero: paint(SOFT, INK),
      strong: paint(SOFT, INK),
      feature: paint(CARD, INK),
      end: paint(SOFT, INK),
    },
    shape: shape({
      corner: '18px',
      gap: 'clamp(10px, 2vw, 14px)',
      control: '10px',
      card: '14px',
      line: '1px solid var(--mds-border-subtle)',
    }),
  },
  stage: {
    label: 'Stage',
    hint: 'Dark, very large capitals. Good for video.',
    scheme: 'dark',
    heading: 'archivo',
    body: 'archivo',
    surfaces: {
      head: paint(DEEP, INK),
      foot: paint(DEEP, INK),
      bar: paint(SAND, INK),
      hero: paint(DEEP, INK),
      strong: paint(DEEP, INK),
      feature: loud,
      end: loud,
    },
    colors: { '--look-deep': 'var(--mds-surface-sunken)', '--look-sand': 'var(--mds-surface-raised)' },
    shape: shape({ corner: '4px', gap: '6px', control: '4px', card: '4px' }),
  },
  poster: {
    label: 'Poster',
    hint: 'Printed bill: thick lines, hard shadows.',
    scheme: 'light',
    heading: 'zilla-slab',
    body: 'zilla-slab',
    surfaces: {
      head: paint(PAGE, INK),
      foot: deep,
      bar: paint(PAGE, INK),
      hero: paint(CLAY, INK, DARK),
      strong: paint(SOFT, INK),
      feature: paint(CLAY, INK, DARK),
      end: paint(SOFT, INK),
    },
    colors: { '--look-deep': INK },
    shape: shape({
      corner: '0',
      gap: 'clamp(16px, 3vw, 22px)',
      control: '0',
      card: '0',
      line: '3px solid var(--mds-text-primary)',
      shadow: '6px 6px 0 var(--mds-text-primary)',
    }),
  },
};

const surfaceVars = ([name, { bg, fg, action }]: [string, Paint]): [string, string][] => [
  [`--look-${name}-bg`, bg],
  [`--look-${name}-fg`, fg],
  [`--look-${name}-action-bg`, action[0]],
  [`--look-${name}-action-fg`, action[1]],
  [`--look-${name}-action-hover`, action[2]],
];

/** Colour declarations a look adds on top of brand.css (stage: the whole dark set too). */
export function lookColors(id: LookId): Declarations {
  const look = LOOKS[id];
  return {
    ...(look.scheme === 'dark' ? BRAND_GRAPH.dark : {}),
    ...SHARED,
    ...look.colors,
    ...Object.fromEntries(Object.entries(look.surfaces).flatMap(surfaceVars)),
  };
}

/** Every colour declaration in force under a look: input for resolveBrand. */
export const lookDeclarations = (id: LookId): Declarations => ({ ...SCHEMES[LOOKS[id].scheme], ...lookColors(id) });

/** The space's own font choice wins; without one the look brings its letters. */
export const lookFonts = (id: LookId, own: { fontHeading: FontId | null; fontBody: FontId | null }): { heading: FontId; body: FontId } => ({
  heading: own.fontHeading ?? LOOKS[id].heading,
  body: own.fontBody ?? LOOKS[id].body,
});

/** Text/fill pairs the look paints itself, on top of the MDS contrast contract. */
export const LOOK_PAIRS: readonly { fg: string; bg: string }[] = [
  { fg: '--mds-text-primary', bg: '--look-sand' },
  { fg: '--mds-text-primary', bg: '--mds-accent-soft' },
  ...SURFACES.flatMap((s) => [
    { fg: `--look-${s}-fg`, bg: `--look-${s}-bg` },
    { fg: `--look-${s}-action-fg`, bg: `--look-${s}-action-bg` },
    { fg: `--look-${s}-action-fg`, bg: `--look-${s}-action-hover` },
  ]),
];
