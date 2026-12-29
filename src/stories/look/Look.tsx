// Shared parts of the two sample screens of the new look. Sample only: no app screen uses this folder.
import { Poppins } from 'next/font/google';
import type { ReactNode } from 'react';
import css from './look.module.css';

const poppins = Poppins({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-poppins', preload: false });

export type LookLink = { label: string; href: string; current?: boolean };

export function LookLinks({ label, links }: { label: string; links: LookLink[] }) {
  return (
    <nav aria-label={label} className={css.links}>
      {links.map((l) => (
        <a key={l.label} href={l.href} aria-current={l.current ? 'page' : undefined}>
          {l.label}
        </a>
      ))}
    </nav>
  );
}

export function Look({ name, links, children }: { name: string; links: LookLink[]; children: ReactNode }) {
  return (
    <div className={`${poppins.variable} ${css.look}`}>
      <header className={css.header}>
        <div className={`${css.width} ${css.headerRow}`}>
          <span className={css.name}>{name}</span>
          <LookLinks label="Main" links={links} />
        </div>
      </header>
      <main>{children}</main>
      <footer className={css.footer}>
        <div className={`${css.width} ${css.headerRow}`}>
          <span>© {name}</span>
          <LookLinks label="Legal" links={['Legal notice', 'Privacy policy', 'Terms'].map((label) => ({ label, href: '#' }))} />
        </div>
      </footer>
    </div>
  );
}

type TileProps = {
  size?: 'big' | 'wide' | 'third' | 'full';
  tone?: 'light' | 'soft' | 'clay' | 'deep';
  children: ReactNode;
};

/** Filled round tile. No size = a quarter of the row; no tone = sand. */
export function Tile({ size, tone, children }: TileProps) {
  return (
    <div className={css.tile} data-size={size} data-tone={tone}>
      {children}
    </div>
  );
}

/** Coloured drawing where a real photo goes later. */
export function Rope() {
  const strands = ['M-1200 420 L-40 420 C120 420 170 300 250 210 S430 60 500 160', 'M500 160 C570 270 400 380 290 330 S130 150 250 90', 'M250 90 C360 40 420 220 470 300 S600 410 700 410 L1900 410'];
  return (
    <svg className={css.rope} viewBox="0 0 640 480" aria-hidden="true" fill="none" strokeLinecap="round">
      {strands.map((d) => (
        <g key={d}>
          <path d={d} stroke="var(--look-deep)" strokeWidth="62" />
          <path d={d} stroke="var(--look-clay)" strokeWidth="50" />
          <path d={d} stroke="var(--mds-accent-soft)" strokeWidth="50" strokeLinecap="butt" strokeDasharray="9 7" opacity="0.55" />
        </g>
      ))}
    </svg>
  );
}
