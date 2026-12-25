// Catalog cards: price + the way in (buy, get free, join, open). Used by Discover and a space's Library.
import { ProductCard, ProductCardGrid } from '@/components/ProductCard/ProductCard';
import { ButtonLink } from '@/components/ui/links';
import { Text } from '@/components/ui/mds';
import { FREE_LABEL } from '@/lib/commerce/recurring';
import type { CatalogItem, CatalogKind } from '../api/catalog';
import styles from './CatalogCards.module.css';

const KIND_LABELS: Record<CatalogKind, string> = { program: 'Program', coaching: 'Coaching', club: 'Club' };
const FREE_ACTIONS: Record<CatalogKind, string> = { program: 'Get it free', coaching: 'Get it free', club: 'Join free' };

export const actionLabel = ({ kind, price }: Pick<CatalogItem, 'kind' | 'price'>): string =>
  price === null ? 'Open' : price === FREE_LABEL ? FREE_ACTIONS[kind] : 'Buy now';

type Props = {
  label: string;
  items: CatalogItem[];
  /** Links leave this site. */
  newTab?: boolean;
  /** Kinds share the grid: name the kind, and link the program page (outline, preview lessons). */
  mixed?: boolean;
};

export function CatalogCards({ label, items, newTab = false, mixed = false }: Props) {
  return (
    <ProductCardGrid label={label}>
      {items.map((item) => (
        <ProductCard
          key={item.id}
          title={item.title}
          subtitle={item.subtitle}
          kind={mixed ? KIND_LABELS[item.kind] : undefined}
          coverSrc={item.coverSrc ?? undefined}
          headingLevel={3}
        >
          <div className={styles.buy}>
            {item.price ? <Text className={styles.price}>{item.price}</Text> : null}
            <div className={styles.actions}>
              {mixed && item.kind === 'program' ? (
                <ButtonLink href={item.pageHref} variant="ghost">
                  View program
                </ButtonLink>
              ) : null}
              <ButtonLink href={item.href} variant={item.price ? 'primary' : 'secondary'} newTab={newTab}>
                {actionLabel(item)}
              </ButtonLink>
            </div>
          </div>
        </ProductCard>
      ))}
    </ProductCardGrid>
  );
}
