// Shared parts of the sample screens. Five looks = same page, other styles (`data-look`). Sample only: no app screen uses this folder.
import { Archivo, Poppins, Zilla_Slab } from 'next/font/google';
import type { ReactNode } from 'react';
import { fontVariables } from '@/lib/fonts/nextFonts';
import css from './look.module.css';

const poppins = Poppins({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-poppins', preload: false });
const archivo = Archivo({ subsets: ['latin'], variable: '--font-archivo', preload: false });
const zilla = Zilla_Slab({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-zilla-slab', preload: false });
const fonts = [fontVariables, poppins.variable, archivo.variable, zilla.variable].join(' ');

export const LOOKS = ['tiles', 'calm', 'personal', 'stage', 'poster'] as const;
export type LookId = (typeof LOOKS)[number];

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

type LookProps = { look: LookId; name: string; links: LookLink[]; children: ReactNode };

export function Look({ look, name, links, children }: LookProps) {
  const page = (
    <div className={`${fonts} ${css.look}`} data-look={look}>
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
  return look === 'stage' ? <div data-theme="dark">{page}</div> : page;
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
          <path d={d} stroke="var(--look-rope)" strokeWidth="50" />
          <path d={d} stroke="var(--look-rope-light)" strokeWidth="50" strokeLinecap="butt" strokeDasharray="9 7" opacity="0.55" />
        </g>
      ))}
    </svg>
  );
}

/** Fiddle and bow, same use as Rope. */
export function Fiddle() {
  const body = 'M60 240 C60 150 130 120 190 150 C215 163 235 163 255 145 C300 105 370 150 370 240 C370 330 300 375 255 335 C235 317 215 317 190 330 C130 360 60 330 60 240Z';
  return (
    <svg className={css.rope} viewBox="0 0 640 480" aria-hidden="true" fill="none" strokeLinecap="round">
      <path d={body} fill="var(--look-rope)" stroke="var(--look-rope-light)" strokeWidth="8" />
      <path d="M330 226 H570 V254 H330Z" fill="var(--look-deep)" stroke="var(--look-rope-light)" strokeWidth="4" />
      <path d="M570 222 H600 C640 222 640 270 606 266" stroke="var(--look-rope-light)" strokeWidth="14" />
      <path d="M585 205 V275 M605 205 V275" stroke="var(--look-rope)" strokeWidth="9" />
      <path d="M190 196 C205 178 212 200 226 190 M190 284 C205 302 212 280 226 290" stroke="var(--look-deep)" strokeWidth="8" />
      <path d="M84 222 H140 V258 H84Z" fill="var(--look-deep)" />
      <path d="M208 208 V272" stroke="var(--look-rope-light)" strokeWidth="9" />
      <path d="M140 230 H585 M140 237 H605 M140 244 H605 M140 251 H585" stroke="var(--look-rope-light)" strokeWidth="2" />
      <path d="M150 440 L520 60" stroke="var(--look-deep)" strokeWidth="20" />
      <path d="M150 440 L520 60" stroke="var(--look-rope)" strokeWidth="10" />
      <path d="M166 446 L530 74" stroke="var(--look-rope-light)" strokeWidth="4" />
    </svg>
  );
}
