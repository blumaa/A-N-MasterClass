// Studio > Space page > Look: look, colours, fonts, header, logo, icon (G15: branding.manage; site title: settings.manage).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Heading, Stack, Text } from '@/components/ui/mds';
import { saveBrandingAction, saveBrandMarksAction } from '@/features/branding/actions';
import { spaceMarks, studioBranding } from '@/features/branding/api/branding';
import { BrandMarksForm } from '@/features/branding/components/BrandMarksForm';
import { BrandingEditor } from '@/features/branding/components/BrandingEditor';
import { currentViewer } from '@/lib/auth/currentViewer';
import { viewerCan } from '@/lib/auth/viewer';
import { getRepo } from '@/lib/data/getRepo';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { DEFAULT_BRAND } from '@/tokens/resolveBrand';
import { SectionHead } from '../SectionHead';

export const metadata: Metadata = { title: 'Look' };

export default async function StudioBrandingPage({ params }: PageProps<'/[space]/studio/branding'>) {
  const viewer = await currentViewer((await params).space);
  const theme = viewer ? await studioBranding(getRepo(), viewer) : null;
  if (!viewer || !theme) notFound();
  const marks = await spaceMarks(getRepo(), viewer.space.id);
  return (
    <Stack gap="loose">
      <SectionHead section="Space page" viewer={viewer} />
      <Text tone="secondary">The look sets letters, corners and layout. Seven colours paint it. Text must stay readable, so hard-to-read combinations cannot be saved.</Text>
      <BrandingEditor
        action={saveBrandingAction}
        look={theme.look}
        colors={theme.colors ?? DEFAULT_BRAND}
        fonts={{ heading: theme.fontHeading, body: theme.fontBody }}
      />
      <Heading level={2} variant="subtitle">
        Header and icon
      </Heading>
      <BrandMarksForm
        action={saveBrandMarksAction}
        marks={marks}
        siteTitle={viewer.space.name}
        canEditTitle={viewerCan(viewer, 'settings.manage')}
        imageSrc={siteImageSrc}
      />
    </Stack>
  );
}
