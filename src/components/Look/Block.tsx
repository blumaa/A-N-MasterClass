// Page blocks of a look: hero, titled section, rows, closing band. Layout per look lives in the CSS.
import Image from 'next/image';
import type { ReactNode } from 'react';
import { SiteLink } from '@/components/ui/SiteLink';
import { surface } from './surface';
import styles from './Block.module.css';

type HeroProps = {
  title: string;
  lead?: string | null;
  /** No picture = words alone. */
  picture: string | null;
  /** Main button. */
  children?: ReactNode;
};

export function Hero({ title, lead, picture, children }: HeroProps) {
  return (
    <div className={surface('hero', styles.bleed, styles.hero)}>
      <div className={styles.heroRow} data-picture={picture ? true : undefined}>
        <div className={styles.heroText}>
          <h1 className={styles.heroTitle}>{title}</h1>
          {lead ? <p className={styles.lead}>{lead}</p> : null}
          {children}
        </div>
        {picture ? (
          <div className={styles.heroPicture}>
            <Image src={picture} alt="" fill preload sizes="(width < 48rem) 100vw, 60vw" className={styles.image} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Region named by its title. `id`: target of an "On this page" link. */
export function Section({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={title} className={styles.section}>
      <h2 className={styles.heading}>{title}</h2>
      {children}
    </section>
  );
}

export function Rows({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className={styles.rows}>
      {children}
    </ul>
  );
}

/** Goes inside Rows. The whole row opens `href`. */
export function Row({ href, title, children }: { href: string; title: string; children?: ReactNode }) {
  return (
    <li className={styles.row}>
      <SiteLink href={href} className={styles.rowLink}>
        {title}
      </SiteLink>
      {children ? <span>{children}</span> : null}
    </li>
  );
}

export function Band({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <div className={surface('end', styles.band)}>
      <div>
        <h2 className={styles.bandTitle}>{title}</h2>
        {text ? <p>{text}</p> : null}
      </div>
      {children}
    </div>
  );
}
