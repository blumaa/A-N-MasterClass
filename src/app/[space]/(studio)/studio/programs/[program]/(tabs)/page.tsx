// Studio > one program > Outline.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { curriculum } from '@/features/studio/api/curriculum';
import { CurriculumEditor } from '@/features/studio/components/CurriculumEditor';
import { getRepo } from '@/lib/data/getRepo';
import { loadStudioProgram } from './loadStudioProgram';

type Props = PageProps<'/[space]/studio/programs/[program]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { space, program: slug } = await params;
  const { program } = await loadStudioProgram(space, slug);
  return { title: `Edit ${program.title}` };
}

export default async function StudioProgramPage({ params }: Props) {
  const { space, program: slug } = await params;
  const { viewer } = await loadStudioProgram(space, slug);
  const data = await curriculum(getRepo(), viewer, slug);
  if (!data) notFound();
  return <CurriculumEditor curriculum={data} />;
}
