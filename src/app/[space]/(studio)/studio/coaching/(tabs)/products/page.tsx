// Studio > Coaching > Products: list + create.
import type { Metadata } from 'next';
import { CoachingProducts } from '@/features/coaching/components/CoachingProducts';
import { coachingData } from '../../data';

export const metadata: Metadata = { title: 'Coaching products' };

export default async function CoachingProductsPage({ params }: PageProps<'/[space]/studio/coaching/products'>) {
  const data = await coachingData(params);
  return <CoachingProducts products={data.products} />;
}
