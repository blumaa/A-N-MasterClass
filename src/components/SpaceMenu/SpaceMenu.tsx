'use client';
// Second menu row, only inside a space (G54): its name, then its own pages. The row above belongs to
// the organization and stays the same everywhere. Phones: scrolls sideways.
import { usePathname } from 'next/navigation';
import { surface } from '@/components/Look/surface';
import { AppLink } from '@/components/ui/links';
import { BrandMark, type Brand } from './BrandMark';
import { MenuLinks, type MenuItem } from './MenuLinks';
import styles from './SpaceMenu.module.css';

/** `nameAbove`: the row above has this name already (one address for space and organization, G55). */
type Props = Brand & { links: MenuItem[]; nameAbove?: boolean };

export function SpaceMenu({ links, nameAbove = false, ...brand }: Props) {
  const pathname = usePathname();
  if (nameAbove && links.length === 0) return null;
  return (
    <nav aria-label={brand.name} className={surface('bar', styles.row)}>
      {nameAbove ? null : (
        <span className={styles.name}>
          <AppLink href="/" variant="plain" current={pathname === '/'}>
            <BrandMark {...brand} />
          </AppLink>
        </span>
      )}
      <MenuLinks items={links} className={styles.item} />
    </nav>
  );
}
