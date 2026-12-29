'use client';
// Second menu row, only inside a space (G54): its name, then its own pages. The row above belongs to
// the organization and stays the same everywhere. Phones: scrolls sideways.
import { usePathname } from 'next/navigation';
import { surface } from '@/components/Look/surface';
import { AppLink } from '@/components/ui/links';
import { BrandMark, type Brand } from './BrandMark';
import { MenuLinks, type MenuItem } from './MenuLinks';
import styles from './SpaceMenu.module.css';

export function SpaceMenu({ links, ...brand }: Brand & { links: MenuItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label={brand.name} className={surface('bar', styles.row)}>
      <span className={styles.name}>
        <AppLink href="/" variant="plain" current={pathname === '/'}>
          <BrandMark {...brand} />
        </AppLink>
      </span>
      <MenuLinks items={links} className={styles.item} />
    </nav>
  );
}
