// Behind "stop" in every club email, on the organization's address. No sign-in: the signed link is the proof.
// Turning off needs a press: mail scanners open links on their own.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { AppLink } from '@/components/ui/links';
import { Text } from '@/components/ui/mds';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { stopClubEmailAction } from '@/features/clubs/actions';
import { clubEmailChoice } from '@/features/clubs/api/unsubscribe';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getServiceRepo } from '@/lib/data/getRepo';
import { emailLinkSecret } from '@/lib/email/mailers';
import { frontPageHref } from '@/lib/organizationPaths';

export const metadata: Metadata = { title: 'Stop emails', robots: { index: false }, referrer: 'no-referrer' };

export default async function UnsubscribePage({ params, searchParams }: PageProps<'/[space]/unsubscribe'>) {
  const [{ space }, { token }] = await Promise.all([params, searchParams]);
  const viewer = await currentViewer(space);
  if (!viewer) notFound();
  const home = <AppLink href={frontPageHref}>{`Go to ${viewer.space.name}`}</AppLink>;
  const secret = emailLinkSecret();
  const choice = secret && typeof token === 'string' ? await clubEmailChoice(getServiceRepo(), token, secret) : null;
  if (!choice || typeof token !== 'string') {
    return (
      <AuthPanel title="This link does not work">
        <Text>Open the link in your newest email, or change your emails on the club&apos;s page.</Text>
        {home}
      </AuthPanel>
    );
  }
  const what = `${choice.label} from ${choice.club}`;
  return choice.on ? (
    <AuthPanel title="Stop these emails?">
      <Text>{what}</Text>
      <ActionForm action={stopClubEmailAction} fields={{ token }} submit="Stop these emails" variant="primary" done="Turned off" />
    </AuthPanel>
  ) : (
    <AuthPanel title="These emails are off">
      <Text>{`${what} are off. You can turn them on again on the club's page.`}</Text>
      {home}
    </AuthPanel>
  );
}
