// Studio > Coaching > Products: list on the left, the open product on the right (G61).
import { ListArea } from '@/components/ListDetail/ListArea';
import { CoachingProducts } from '@/features/coaching/components/CoachingProducts';
import { studioCoachingProductsHref } from '@/features/coaching/paths';
import { CoachingHead } from '../CoachingPage';
import { coachingData } from '../data';

export default async function CoachingProductsLayout({ params, children }: LayoutProps<'/[space]/studio/coaching/products'>) {
  const { products } = await coachingData(params);
  return (
    <ListArea
      head={<CoachingHead />}
      label="Open coaching product"
      back={{ href: studioCoachingProductsHref, name: 'Products' }}
      empty={products.length === 0}
      list={<CoachingProducts products={products} />}
    >
      {children}
    </ListArea>
  );
}
