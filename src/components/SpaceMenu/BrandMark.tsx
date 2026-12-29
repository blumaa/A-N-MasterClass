// Name of a site as its logo, its name, or both (Studio > Look).
import Image from 'next/image';
import type { HeaderDisplay } from '@/lib/data/types';
import styles from './BrandMark.module.css';

export type Brand = {
  name: string;
  /** Uploaded logo. */
  logoSrc?: string | null;
  /** logo: logo alone (name as alt); title: name alone; both: logo then name. No logo = name. */
  headerDisplay?: HeaderDisplay;
};

export function BrandMark({ name, logoSrc, headerDisplay = 'logo' }: Brand) {
  if (!logoSrc || headerDisplay === 'title') return name;
  if (headerDisplay === 'logo') return <Image src={logoSrc} alt={name} width={160} height={40} className={styles.logo} />;
  return (
    <span className={styles.mark}>
      <Image src={logoSrc} alt="" width={160} height={40} className={styles.logo} />
      {name}
    </span>
  );
}
