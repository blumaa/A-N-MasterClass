// Studio > Clubs (G32): list + create (same shape as Studio > Coaching > Products), and one club in
// tabs: ClubHead (title, draft notice, link to its automatic group) over Meetings (community feature,
// composed by the page), ClubMembers, Email (ClubEmailForm) and ClubSettings.
import { ProductFields, type ImageSrc } from '@/components/ProductFields/ProductFields';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { SectionTabs } from '@/components/SectionTabs/SectionTabs';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { ButtonLink, LinkRow } from '@/components/ui/links';
import { EmptyState, Field, Heading, Input, ListGroup, ListItem, Stack, Text } from '@/components/ui/mds';
import type { Product } from '@/lib/data/types';
import type { ClubPerson, ClubSummary } from '../api/studio';
import { studioClubEmailHref, studioClubHref, studioClubMembersHref, studioClubsHref, studioClubSettingsHref } from '../paths';
import { ClubForm } from './forms';

const memberLabel = (n: number): string => (n === 1 ? '1 member' : `${n} members`);

export function ClubList({ clubs }: { clubs: ClubSummary[] }) {
  return (
    <Stack gap="loose">
      {clubs.length === 0 ? (
        <EmptyState title="No clubs yet" description="Create your first club below." />
      ) : (
        <ListGroup aria-label="Clubs">
          {clubs.map(({ club, memberCount, price }) => (
            <LinkRow
              key={club.id}
              href={studioClubHref(club.id)}
              title={club.title}
              description={`${price} · ${memberLabel(memberCount)}`}
              trailing={<PublishStatusBadge status={club.status} />}
            />
          ))}
        </ListGroup>
      )}
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          New club
        </Heading>
        <Text variant="note" tone="muted">
          A club is free to join. To charge for it, put it in an offer under Sales.
        </Text>
        <ClubForm fields={{ op: 'createClub' }} submit="Create club" done="Created">
          <Field label="Title">
            <Input name="title" required />
          </Field>
          <Field label="URL slug" hint="Leave blank to use the title.">
            <Input name="slug" pattern="[a-z0-9-]*" />
          </Field>
        </ClubForm>
      </Stack>
    </Stack>
  );
}

export function ClubMembers({ clubId, members, locale }: { clubId: string; members: ClubPerson[]; locale: string }) {
  if (members.length === 0) return <EmptyState title="Nobody joined yet" description="People join a published club on its page. If it is in an offer, they buy it first." />;
  return (
    <ListGroup aria-label="Members">
      {members.map((m) => (
        <ListItem
          key={m.profileId}
          title={m.name}
          description={`Joined ${m.joinedAt.toLocaleDateString(locale)}`}
          trailing={
            <ClubForm
              inline
              variant="ghost"
              submit={`Remove ${m.name}`}
              done="Removed"
              confirm={{ title: `Remove ${m.name}?`, description: 'They can join again. A paid subscription goes on until they cancel it in Settings, Billing.' }}
              fields={{ op: 'removeMember', productId: clubId, profileId: m.profileId }}
            />
          }
        />
      ))}
    </ListGroup>
  );
}

/** `channelHref`: the club's group; null once staff deleted it. */
export function ClubHead({ club, channelHref }: { club: Product; channelHref: string | null }) {
  return (
    <Stack gap="base">
      <PageHeader
        title={club.title}
        crumbs={[{ label: 'Clubs', href: studioClubsHref }]}
        badges={<PublishStatusBadge status={club.status} />}
        actions={
          channelHref ? (
            <ButtonLink href={channelHref} variant="secondary" size="sm">
              Open club group
            </ButtonLink>
          ) : null
        }
      />
      {club.status === 'draft' ? (
        <Stack gap="tight">
          <Text>Only staff see this club. Publish it to show it on your site and on Discover, so people can join.</Text>
          <ClubForm
            inline
            variant="primary"
            fields={{ op: 'updateProduct', productId: club.id, status: 'published' }}
            submit="Publish club"
            done="Published"
          />
        </Stack>
      ) : null}
      <SectionTabs
        label="Club"
        tabs={[
          { href: studioClubHref(club.id), label: 'Meetings' },
          { href: studioClubMembersHref(club.id), label: 'Members' },
          { href: studioClubEmailHref(club.id), label: 'Email' },
          { href: studioClubSettingsHref(club.id), label: 'Settings' },
        ]}
      />
    </Stack>
  );
}

export function ClubSettings({ club, imageSrc }: { club: Product; imageSrc: ImageSrc }) {
  return (
    <Stack gap="loose">
      <ClubForm fields={{ op: 'updateProduct', productId: club.id }} submit="Save details">
        <ProductFields product={club} imageSrc={imageSrc} />
      </ClubForm>
      <ClubForm
        inline
        variant="danger"
        submit="Delete club"
        done="Deleted"
        confirm={{ title: `Delete "${club.title}"?`, description: 'Its members, meetings and Discover group with all posts are deleted too.' }}
        fields={{ op: 'deleteClub', productId: club.id }}
      />
    </Stack>
  );
}
