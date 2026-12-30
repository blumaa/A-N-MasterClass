// Studio > one program > Outline, no step open. The outline itself is in the layout.
import type { Metadata } from 'next';
import { PickOne } from '@/components/ListDetail/PaneNote';
import { loadStudioProgram } from '../loadStudioProgram';

export async function generateMetadata({ params }: PageProps<'/[space]/studio/programs/[program]'>): Promise<Metadata> {
  const { space, program: slug } = await params;
  const { program } = await loadStudioProgram(space, slug);
  return { title: `Edit ${program.title}` };
}

export default function StudioProgramPage() {
  return <PickOne what="a step" />;
}
