// Platform > one person (G1).
import { notFound } from 'next/navigation';
import { platformPerson } from '@/features/platform/api/people';
import { PersonDetail } from '@/features/platform/components/PersonDetail';
import { getRepo } from '@/lib/data/getRepo';
import { requirePlatformAdmin } from '../../../guard';

export default async function PlatformPersonPage({ params }: PageProps<'/platform/admin/people/[id]'>) {
  const { profile } = await requirePlatformAdmin();
  const person = await platformPerson(getRepo(), (await params).id, new Date());
  if (!person) notFound();
  return <PersonDetail person={person} isYou={person.profile.id === profile.id} />;
}
