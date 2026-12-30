// Member side of clubs (G32): cards of a space's clubs, the head of one club with Join/Leave,
// and the email choices of a member.
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { ProductCard, ProductCardGrid } from '@/components/ProductCard/ProductCard';
import { ButtonLink } from '@/components/ui/links';
import { Badge, EmptyState, Heading, Inline, Stack, Switch, Text } from '@/components/ui/mds';
import type { ClubEmailChoices } from '@/lib/data/types';
import { signInFor } from '@/lib/routes';
import { clubMembershipAction } from '../actions';
import { CLUB_EMAIL_KINDS } from '../api/clubMail';
import type { ClubCard } from '../api/member';
import { clubHref } from '../paths';

export function ClubCards({ clubs, imageSrc }: { clubs: ClubCard[]; imageSrc: (path: string) => string }) {
  if (clubs.length === 0) return <EmptyState title="No clubs yet" />;
  return (
    <ProductCardGrid label="Clubs">
      {clubs.map(({ club, joined }) => (
        <ProductCard
          key={club.id}
          title={club.title}
          subtitle={club.subtitle}
          kind={joined ? 'Joined' : undefined}
          coverSrc={club.coverPath ? imageSrc(club.coverPath) : undefined}
          href={clubHref(club.slug)}
          headingLevel={2}
        />
      ))}
    </ProductCardGrid>
  );
}

export function ClubEmailSettings({ clubId, emails }: { clubId: string; emails: ClubEmailChoices }) {
  return (
    <Stack gap="tight">
      <Heading level={2} variant="subtitle">
        Emails from this club
      </Heading>
      <Text variant="note" tone="muted">
        Reminders come up to a day before a meeting. Messages are written by the club&apos;s hosts.
      </Text>
      <ActionForm action={clubMembershipAction} fields={{ op: 'emails', clubId }} submit="Save email settings" done="Email settings saved">
        {Object.entries(CLUB_EMAIL_KINDS).map(([kind, { choice, label }]) => (
          <Switch key={kind} name="on" value={kind} defaultChecked={emails[choice]} label={label} />
        ))}
      </ActionForm>
    </Stack>
  );
}

type HeadProps = ClubCard & {
  signedIn: boolean;
  /** Still to be bought: the page shows the Buy button (G44). */
  paid: boolean;
  /** Free account, then back to this club. */
  joinHref: string;
  /** Into the club's Discover channel; null when out of reach or deleted. */
  channelHref: string | null;
};

export function ClubHead({ club, joined, signedIn, paid, joinHref, channelHref }: HeadProps) {
  const membership = { clubId: club.id };
  return (
    <Stack gap="base">
      <Stack gap="tight">
        <Inline gap="tight" wrap>
          <Heading level={1} variant="title">
            {club.title}
          </Heading>
          {joined ? <Badge tone="success">Joined</Badge> : null}
        </Inline>
        {club.subtitle ? <Text tone="muted">{club.subtitle}</Text> : null}
      </Stack>
      <Inline gap="base" wrap>
        {channelHref ? (
          <ButtonLink href={channelHref} variant="secondary">
            Open club group
          </ButtonLink>
        ) : null}
        {signedIn ? null : (
          <>
            {paid ? null : <ButtonLink href={joinHref}>Join free</ButtonLink>}
            <ButtonLink href={signInFor(clubHref(club.slug))} variant="secondary">
              Sign in
            </ButtonLink>
          </>
        )}
        {signedIn && !joined && !paid ? (
          <ActionForm action={clubMembershipAction} inline fields={{ op: 'join', ...membership }} submit="Join club" variant="primary" done="You joined" />
        ) : null}
        {signedIn && joined ? (
          <ActionForm
            action={clubMembershipAction}
            inline
            fields={{ op: 'leave', ...membership }}
            submit="Leave club"
            variant="ghost"
            done="You left"
            confirm={{
              title: `Leave ${club.title}?`,
              description: 'You lose the club group and your coming RSVPs. You can join again. A paid subscription goes on until you cancel it in Settings, Billing.',
              tone: 'warning',
            }}
          />
        ) : null}
      </Inline>
    </Stack>
  );
}
