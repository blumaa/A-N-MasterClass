// Catalog cards (Discover, Home, space page): the whole card opens the item's own page, where the one
// Buy / Join button is (G36). The card only says what it is and what it costs.
import { ProductCard, ProductCardGrid } from '@/components/ProductCard/ProductCard';
import { Text } from '@/components/ui/mds';
import { FREE_LABEL } from '@/lib/commerce/recurring';
import type { CatalogItem, CatalogKind } from '../api/catalog';
import styles from './CatalogCards.module.css';

const KIND_LABELS: Record<CatalogKind, string> = { program: 'Program', coaching: 'Coaching', club: 'Club' };
const FREE_ACTIONS: Record<CatalogKind, string> = { program: 'Get it free', coaching: 'Get it free', club: 'Join free' };

/** Text of the Buy / Join button on the item's own page. */
export const actionLabel = ({ kind, price }: Pick<CatalogItem, 'kind' | 'price'>): string => (price === FREE_LABEL ? FREE_ACTIONS[kind] : 'Buy now');

type Props = {
  label: string;
  items: CatalogItem[];
  /** Kinds share the grid: name the kind. */
  mixed?: boolean;
};

export function CatalogCards({ label, items, mixed = false }: Props) {
  return (
    <ProductCardGrid label={label}>
      {items.map((item) => (
        <ProductCard
          key={item.id}
          title={item.title}
          subtitle={item.subtitle}
          kind={mixed ? KIND_LABELS[item.kind] : undefined}
          coverSrc={item.coverSrc ?? undefined}
          href={item.pageHref}
          headingLevel={3}
        >
          <Text className={styles.price}>{item.price}</Text>
        </ProductCard>
      ))}
    </ProductCardGrid>
  );
}
