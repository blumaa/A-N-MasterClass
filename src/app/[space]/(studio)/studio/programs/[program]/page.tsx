// Studio > one program: outline, settings, colours.
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { ButtonLink } from '@/components/ui/links';
import { Heading, Stack, Text } from '@/components/ui/mds';
import { saveProgramThemeAction } from '@/features/branding/actions';
import { spaceTheme } from '@/features/branding/api/branding';
import { BrandingEditor } from '@/features/branding/components/BrandingEditor';
import { programHref } from '@/features/programs/paths';
import { curriculum } from '@/features/studio/api/curriculum';
import { CurriculumEditor } from '@/features/studio/components/CurriculumEditor';
import { studioHref } from '@/features/studio/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { DEFAULT_BRAND } from '@/tokens/resolveBrand';

type Props = PageProps<'/[space]/studio/programs/[program]'>;

async function load(params: Props['params']) {
  const { space, program } = await params;
  return loadBy(space, program);
}

// cache: generateMetadata and the page both load it (one set of queries per request).
const loadBy = cache(async (space: string, program: string) => {
  const viewer = await currentViewer(space);
  if (!viewer) return null;
  const [data, theme] = await Promise.all([curriculum(getRepo(), viewer, program), spaceTheme(getRepo(), viewer.space.id)]);
  return data && { ...data, look: theme.look, spaceColors: theme.colors ?? DEFAULT_BRAND };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  return data ? { title: `Edit ${data.program.title}` } : {};
}

export default async function StudioProgramPage({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  return (
    <Stack gap="loose">
      <PageHeader
        title={data.program.title}
        crumbs={[{ label: 'Programs', href: studioHref }]}
        badges={<PublishStatusBadge status={data.program.status} />}
        actions={
          <ButtonLink href={programHref(data.program.slug)} variant="secondary">
            Preview as student
          </ButtonLink>
        }
      />
      <CurriculumEditor curriculum={data} imageSrc={siteImageSrc} />
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          Program colours
        </Heading>
        <Text tone="secondary">Override the space colours on this program&apos;s pages only.</Text>
        <BrandingEditor
          action={saveProgramThemeAction}
          look={data.look}
          colors={data.program.themeOverride ?? data.spaceColors}
          productId={data.program.id}
        />
      </Stack>
    </Stack>
  );
}
