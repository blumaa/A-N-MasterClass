// Studio > Programs > one program: head and tabs (Outline, Settings, Colours) over each page.
import { BehindItem } from '@/components/ListDetail/ListDetail';
import { Stack } from '@/components/ui/mds';
import { programHref } from '@/features/programs/paths';
import { ProgramHead } from '@/features/studio/components/ProgramHead';
import { studioProgramStepsHref } from '@/features/studio/paths';
import { loadStudioProgram } from './loadStudioProgram';

export default async function StudioProgramLayout({ params, children }: LayoutProps<'/[space]/studio/programs/[program]'>) {
  const { space, program: slug } = await params;
  const { program } = await loadStudioProgram(space, slug);
  return (
    <Stack gap="loose">
      <BehindItem itemsUnder={studioProgramStepsHref(program.slug)}>
        <ProgramHead program={program} previewHref={programHref(program.slug)} />
      </BehindItem>
      {children}
    </Stack>
  );
}
