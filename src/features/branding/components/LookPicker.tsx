'use client';
// Studio > Look: pick one of the five looks. Each card paints itself with the colours being edited.
import type { CSSProperties } from 'react';
import { LOOK_IDS, LOOKS, type LookId } from '@/tokens/looks';
import type { BrandColors } from '@/tokens/resolveBrand';
import { previewVars } from '../preview';
import type { Theme } from '../theme';
import styles from './LookPicker.module.css';

type Props = { value: LookId; onChange: (look: LookId) => void; colors: BrandColors; fonts: Pick<Theme, 'fontHeading' | 'fontBody'> };

export function LookPicker({ value, onChange, colors, fonts }: Props) {
  return (
    <fieldset className={styles.picker}>
      <legend className={styles.legend}>Look</legend>
      {LOOK_IDS.map((look) => (
        <label key={look} className={styles.option}>
          <LookThumb style={previewVars({ look, colors, ...fonts }) as CSSProperties} look={look} />
          <span className={styles.name}>
            <input type="radio" name="look" value={look} checked={look === value} onChange={() => onChange(look)} aria-label={LOOKS[look].label} aria-describedby={`look-${look}`} />
            {LOOKS[look].label}
          </span>
          <span id={`look-${look}`} className={styles.hint}>
            {LOOKS[look].hint}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** Small drawing of a page in one look. */
function LookThumb({ look, style }: { look: LookId; style: CSSProperties }) {
  return (
    <span className={styles.thumb} data-thumb={look} style={style} aria-hidden="true">
      <span className={styles.head} />
      <span className={styles.hero}>
        <span className={styles.title}>Aa</span>
        <span className={styles.button} />
      </span>
      <span className={styles.tiles}>
        <span className={styles.tile} data-tone="strong" />
        <span className={styles.tile} data-tone="feature" />
        <span className={styles.tile} />
      </span>
    </span>
  );
}
