// Studio > Clubs > one club > Email: write to the members, and what was sent.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Heading, Stack } from '@/components/ui/mds';
import { clubEmailing } from '@/features/clubs/api/emailClub';
import { ClubEmailForm } from '@/features/clubs/components/ClubEmailForm';
import { SentClubEmails } from '@/features/clubs/components/SentClubEmails';
import { getRepo } from '@/lib/data/getRepo';
import { emailSetup } from '@/lib/email/emailSetup';
import { loadStudioClub } from '../loadStudioClub';

export const metadata: Metadata = { title: 'Email members' };
/** Sending runs in this page's action, one email per member. */
export const maxDuration = 300;

export default async function StudioClubEmailPage({ params }: PageProps<'/[space]/studio/clubs/[club]/email'>) {
  const { space, club: id } = await params;
  const { club, viewer } = await loadStudioClub(space, id);
  const emailing = await clubEmailing(getRepo(), viewer, club.id);
  if (!emailing) notFound();
  return (
    <Stack gap="loose">
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          Email your members
        </Heading>
        <ClubEmailForm clubId={club.id} recipients={emailing.recipients} published={club.status === 'published'} ready={emailSetup() !== null} />
      </Stack>
      <SentClubEmails emails={emailing.sent} locale={viewer.space.locale} />
    </Stack>
  );
}
