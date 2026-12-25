// Program overview: progress, outline, Continue, certificate share link.
import { cache } from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { ButtonLink } from '@/components/ui/links';
import { Heading, Stack, Text } from '@/components/ui/mds';
import { OfferPanel } from '@/features/platform/components/OfferPanel';
import { certificateShareToken } from '@/features/programs/api/certificateShare';
import { programOutline } from '@/features/programs/api/outline';
import { CertificateShare } from '@/features/programs/components/CertificateShare';
import { ProgramOutline } from '@/features/programs/components/ProgramOutline';
import { certificateShareHref, stepHref } from '@/features/programs/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { offerOf } from '@/app/[space]/offerOf';
import { headersOrigin } from '@/lib/tenancy/origin';

type Props = PageProps<'/[space]/programs/[program]'>;

async function load(params: Props['params']) {
  const { space, program } = await params;
  return loadBy(space, program);
}

// cache: generateMetadata and the page both load it (one set of queries per request).
const loadBy = cache(async (space: string, program: string) => {
  const viewer = await currentViewer(space);
  if (!viewer) return null;
  const now = new Date();
  const outline = await programOutline(getRepo(), viewer, program, now);
  return outline ? { viewer, outline, now } : null;
});

async function shareUrl(data: NonNullable<Awaited<ReturnType<typeof load>>>): Promise<string | null> {
  const [token, h] = await Promise.all([certificateShareToken(getRepo(), data.viewer, data.outline), headers()]);
  return token ? `${headersOrigin(h)}${certificateShareHref(token)}` : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  return data ? { title: data.outline.program.title } : {};
}

export default async function ProgramPage({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  const { viewer, outline, now } = data;
  const share = outline.certificateReady ? await shareUrl(data) : null;
  const { program, hasAccess, continueStepId, completed } = outline;
  const offer = hasAccess ? null : await offerOf(viewer, program.id, now);
  return (
    <Stack gap="loose">
      <Stack gap="tight">
        <Heading level={1} variant="title">
          {program.title}
        </Heading>
        {program.subtitle ? <Text tone="secondary">{program.subtitle}</Text> : null}
      </Stack>
      {hasAccess && continueStepId ? (
        <div>
          <ButtonLink href={stepHref(program.slug, continueStepId)}>{completed > 0 ? 'Continue' : 'Start'}</ButtonLink>
        </div>
      ) : null}
      {hasAccess ? null : <OfferPanel offer={offer} gain="Opens every lesson below." />}
      <ProgramOutline outline={outline} now={now} />
      {outline.certificateReady ? <CertificateShare program={program.slug} url={share} /> : null}
    </Stack>
  );
}
