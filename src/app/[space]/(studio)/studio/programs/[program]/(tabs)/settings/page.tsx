// Studio > one program > Settings.
import type { Metadata } from 'next';
import { ProgramSettings } from '@/features/studio/components/ProgramSettings';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { loadStudioProgram } from '../loadStudioProgram';

export const metadata: Metadata = { title: 'Program settings' };

export default async function StudioProgramSettingsPage({ params }: PageProps<'/[space]/studio/programs/[program]/settings'>) {
  const { space, program: slug } = await params;
  const { program } = await loadStudioProgram(space, slug);
  return <ProgramSettings program={program} imageSrc={siteImageSrc} />;
}
