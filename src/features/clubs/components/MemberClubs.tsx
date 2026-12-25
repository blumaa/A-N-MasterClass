// Member side of clubs (G32): cards of a space's clubs, and the head of one club with Join/Leave.
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { ProductCard, ProductCardGrid } from '@/components/ProductCard/ProductCard';
import { ButtonLink } from '@/components/ui/links';
import { Badge, EmptyState, Heading, Inline, Stack, Text } from '@/components/ui/mds';
import { signInFor } from '@/lib/routes';
import { clubMembershipAction } from '../actions';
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

type HeadProps = ClubCard & {
  signedIn: boolean;
  /** Free account, then back to this club. */
  joinHref: string;
  /** Into the club's Discover channel; null when out of reach or deleted. */
  channelHref: string | null;
};

export function ClubHead({ club, joined, signedIn, joinHref, channelHref }: HeadProps) {
  const membership = { clubId: club.id };
  return (
    <Stack gap="base">
      <Stack gap="tight">
        <Inline gap="tight">
          <Heading level={1} variant="title">
            {club.title}
          </Heading>
          {joined ? <Badge tone="success">Joined</Badge> : null}
        </Inline>
        {club.subtitle ? <Text tone="muted">{club.subtitle}</Text> : null}
      </Stack>
      <Inline gap="base">
        {channelHref ? (
          <ButtonLink href={channelHref} variant="secondary">
            Open club group
          </ButtonLink>
        ) : null}
        {signedIn ? null : (
          <>
            <ButtonLink href={joinHref}>Join free</ButtonLink>
            <ButtonLink href={signInFor(clubHref(club.slug))} variant="secondary">
              Sign in
            </ButtonLink>
          </>
        )}
        {signedIn && !joined ? (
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
              description: 'You lose the club group and your coming RSVPs. You can join again any time.',
              tone: 'warning',
            }}
          />
        ) : null}
      </Inline>
    </Stack>
  );
}
