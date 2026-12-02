// Names a person sees for the seven brand colours (editor fields + contrast messages).
import type { BrandInput } from '@/tokens/brandInputs';
import type { ContrastFailure } from './contrast';
import { failingInputs } from './contrast';

export const BRAND_LABELS: Record<BrandInput, string> = {
  accent: 'Accent',
  'accent-soft': 'Accent fill',
  page: 'Page background',
  card: 'Cards',
  hairline: 'Borders',
  mid: 'Muted',
  ink: 'Text',
};

/** "Text and Page background": the colours to change, never token names. When the colour just
 * changed is one of them, name only it: the person knows what they touched. */
export function failureColours(failures: readonly ContrastFailure[], changed?: BrandInput): string {
  const inputs = failingInputs(failures);
  if (changed && inputs.includes(changed)) return BRAND_LABELS[changed];
  const names = inputs.map((i) => BRAND_LABELS[i]);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : (names[0] ?? '');
}
