// Tiles of a look: a mosaic of filled blocks. Fill, corners and lines come from the space's look.
import Image from 'next/image';
import type { ReactNode } from 'react';
import { SiteLink } from '@/components/ui/SiteLink';
import { ProgressBar } from '@/components/ui/mds';
import { surface } from './surface';
import styles from './Tile.module.css';

export function Mosaic({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className={styles.mosaic}>
      {children}
    </ul>
  );
}

export type TileTone = 'sand' | 'light' | 'soft' | 'clay' | 'deep';
const FILL: Record<TileTone, string> = {
  sand: styles.sand,
  light: styles.light,
  soft: styles.soft,
  clay: surface('feature'),
  deep: surface('strong'),
};

type TileProps = {
  /** Of 12 columns: big 6 on two rows, wide 6, third 4, none 3. */
  size?: 'big' | 'wide' | 'third';
  tone?: TileTone;
  children: ReactNode;
};

/** Goes inside a Mosaic. */
export function Tile({ size, tone = 'sand', children }: TileProps) {
  return (
    <li className={`${FILL[tone]} ${styles.tile}`} data-size={size} data-tone={tone}>
      {children}
    </li>
  );
}

/** With href the whole tile opens it. */
export function TileTitle({ level, href, children }: { level: 2 | 3; href?: string; children: ReactNode }) {
  const Tag = `h${level}` as const;
  return <Tag className={styles.title}>{href ? <TileLink href={href}>{children}</TileLink> : children}</Tag>;
}

export function TileLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <SiteLink href={href} className={styles.link}>
      {children}
    </SiteLink>
  );
}

export function TileNumber({ children }: { children: ReactNode }) {
  return <span className={styles.number}>{children}</span>;
}

export function TileNote({ children }: { children: ReactNode }) {
  return <p className={styles.note}>{children}</p>;
}

/** Decorative: the title beside it names the thing. No picture = nothing drawn. */
export function TilePicture({ src }: { src: string | null }) {
  return src ? (
    <div className={styles.picture}>
      <Image src={src} alt="" fill sizes="(width < 48rem) 100vw, 33rem" className={styles.image} />
    </div>
  ) : null;
}

export function TileProgress({ value, label, valueText }: { value: number; label: string; valueText: string }) {
  return (
    <div className={styles.track}>
      <ProgressBar value={value} label={label} valueText={valueText} />
    </div>
  );
}

/** Button on top of a tile link. */
export function TileAction({ children }: { children: ReactNode }) {
  return <div className={styles.action}>{children}</div>;
}
