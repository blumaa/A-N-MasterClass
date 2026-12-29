// Studio > Program > one step. Same editor as in the Content library, with the way back to the program.
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ButtonLink } from '@/components/ui/links';
import { Stack } from '@/components/ui/mds';
import { stepHref } from '@/features/programs/paths';
import { studioProgram } from '@/features/studio/api/curriculum';
import { libraryStep } from '@/features/studio/api/library';
import { ItemHead } from '@/features/studio/components/ItemHead';
import { StepEditor } from '@/features/studio/components/StepEditor';
import { studioHref, studioProgramHref } from '@/features/studio/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

type Props = PageProps<'/[space]/studio/programs/[program]/steps/[step]'>;

async function load(params: Props['params']) {
  const { space, program, step } = await params;
  return loadBy(space, program, step);
}

// cache: generateMetadata and the page both load it (one set of queries per request).
const loadBy = cache(async (space: string, programSlug: string, stepId: string) => {
  const viewer = await currentViewer(space);
  if (!viewer) return null;
  const repo = getRepo();
  const [program, data] = await Promise.all([studioProgram(repo, viewer, programSlug), libraryStep(repo, viewer, stepId)]);
  if (!program || !data) return null;
  // The step must be in this program: the preview and the way back point there.
  return (await repo.programsWithStep(stepId)).includes(program.id) ? { program, data } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load(params);
  return found ? { title: `Edit ${found.data.step.title}` } : {};
}

export default async function StudioStepPage({ params }: Props) {
  const found = await load(params);
  if (!found) notFound();
  const { program, data } = found;
  return (
    <Stack gap="loose">
      <ItemHead
        type="steps"
        item={data.step}
        crumbs={[
          { label: 'Programs', href: studioHref },
          { label: program.title, href: studioProgramHref(program.slug) },
        ]}
        actions={
          <ButtonLink href={stepHref(program.slug, data.step.id)} variant="secondary" size="sm">
            Preview as student
          </ButtonLink>
        }
      />
      <StepEditor data={data} />
    </Stack>
  );
}
