// Studio > Coaching > one product: details + how its sessions work.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CoachingProductEditor } from '@/features/coaching/components/CoachingProducts';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { coachingData } from '../../data';

export const metadata: Metadata = { title: 'Coaching product' };

export default async function CoachingProductPage({ params }: PageProps<'/[space]/studio/coaching/products/[product]'>) {
  const [data, { product: id }] = await Promise.all([coachingData(params), params]);
  const found = data.products.find((p) => p.product.id === id);
  if (!found) notFound();
  return <CoachingProductEditor product={found.product} program={found.program} imageSrc={siteImageSrc} />;
}
