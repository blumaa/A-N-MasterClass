// Program page: what it is, progress or price, lessons, certificate share link.
import { cache } from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { actionLabel } from '@/features/platform/components/CatalogCards';
import { certificateShareToken } from '@/features/programs/api/certificateShare';
import { programOutline } from '@/features/programs/api/outline';
import { CertificateShare } from '@/features/programs/components/CertificateShare';
import { ProgramOverview } from '@/features/programs/components/ProgramOverview';
import { certificateShareHref } from '@/features/programs/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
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
  const { program } = outline;
  const offer = outline.hasAccess ? null : await offerOf(viewer, program.id, now);
  return (
    <ProgramOverview
      outline={outline}
      now={now}
      coverSrc={program.coverPath ? siteImageSrc(program.coverPath) : null}
      offer={offer ? { price: offer.price, href: offer.buyHref, label: actionLabel(offer) } : null}
      share={<CertificateShare program={program.slug} url={share} />}
    />
  );
}
