// Library cards for one product kind the viewer holds. Goes inside a shared ProductCardGrid.
import { ProductCard } from '@/components/ProductCard/ProductCard';
import type { Product } from '@/lib/data/types';

type Props = {
  kind: string;
  products: Product[];
  href: (slug: string) => string;
  imageSrc: (path: string) => string;
};

export function ProductTiles({ kind, products, href, imageSrc }: Props) {
  return products.map((p) => (
    <ProductCard
      key={p.id}
      title={p.title}
      subtitle={p.subtitle}
      kind={kind}
      coverSrc={p.coverPath ? imageSrc(p.coverPath) : undefined}
      href={href(p.slug)}
      headingLevel={2}
    />
  ));
}
