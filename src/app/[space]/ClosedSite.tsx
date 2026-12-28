// What people outside a closed organization see instead of its pages (G50).
import { ButtonLink } from '@/components/ui/links';
import { Text } from '@/components/ui/mds';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { formatDate } from '@/lib/format/date';
import { settingsAccountHref, signInHref } from '@/lib/routes';

type Props = {
  name: string;
  accessUntil: Date;
  now: Date;
  /** Signed-in email; null = visitor. */
  email: string | null;
  member: boolean;
};

export function ClosedSite({ name, accessUntil, now, email, member }: Props) {
  const title = `${name} has closed`;
  const end = formatDate(accessUntil);
  if (now >= accessUntil) {
    return (
      <AuthPanel title={title} intro={`Members had access until ${end}.`}>
        {member ? (
          <div>
            <ButtonLink href={settingsAccountHref}>Get a copy of your data</ButtonLink>
          </div>
        ) : null}
      </AuthPanel>
    );
  }
  return (
    <AuthPanel title={title} intro={`Nothing new can be bought or joined. Members can still sign in until ${end}.`}>
      {email ? (
        <Text>You are signed in as {email}. That login is not a member here.</Text>
      ) : (
        <div>
          <ButtonLink href={signInHref}>Sign in</ButtonLink>
        </div>
      )}
    </AuthPanel>
  );
}
