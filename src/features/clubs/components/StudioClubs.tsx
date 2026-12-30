// Studio > Clubs (G32): list + create (same shape as Studio > Coaching > Products), and one club in
// tabs: ClubHead (title, draft notice, link to its automatic group) over Meetings (community feature,
// composed by the page), ClubMembers, Email (ClubEmailForm) and ClubSettings.
import { ActionMenu } from '@/components/ActionMenu/ActionMenu';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { ProductFields, type ImageSrc } from '@/components/ProductFields/ProductFields';
import { ListBrowser } from '@/components/ListBrowser/ListBrowser';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { SectionTabs } from '@/components/SectionTabs/SectionTabs';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { ButtonLink } from '@/components/ui/links';
import { EmptyState, Field, Input, ListGroup, ListItem, Stack, Text } from '@/components/ui/mds';
import type { Product } from '@/lib/data/types';
import type { ClubPerson, ClubSummary } from '../api/studio';
import { studioClubEmailHref, studioClubHref, studioClubMembersHref, studioClubSettingsHref } from '../paths';
import { editClubsAction } from '../actions';
import { ClubForm } from './forms';

const memberLabel = (n: number): string => (n === 1 ? '1 member' : `${n} members`);

function NewClub() {
  return (
    <DialogButton label="New club">
      <ClubForm fields={{ op: 'createClub' }} submit="Create club" done="Created">
        <Field label="Title" hint="A club is free to join. To charge for it, put it in an offer under Sales.">
          <Input name="title" required />
        </Field>
      </ClubForm>
    </DialogButton>
  );
}

export function ClubList({ clubs }: { clubs: ClubSummary[] }) {
  const rows = clubs.map(({ club, memberCount, price }) => ({
    href: studioClubHref(club.id),
    title: club.title,
    description: `${price} · ${memberLabel(memberCount)}`,
    trailing: <PublishStatusBadge status={club.status} />,
  }));
  const empty = { title: 'No clubs yet', description: 'A club has members, meetings and its own community group.' };
  return <ListBrowser label="Search your clubs" sections={[{ value: 'clubs', label: 'Clubs', action: <NewClub />, rows, empty }]} />;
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
        level={2}
        badges={<PublishStatusBadge status={club.status} />}
        actions={
          <>
            {channelHref ? (
              <ButtonLink href={channelHref} variant="secondary" size="sm">
                Open club group
              </ButtonLink>
            ) : null}
            <ActionMenu
              label={`More for ${club.title}`}
              action={editClubsAction}
              items={[
                {
                  label: 'Delete club',
                  fields: { op: 'deleteClub', productId: club.id },
                  confirm: { title: `Delete "${club.title}"?`, description: 'Its members, meetings and group with all posts are deleted too.' },
                  done: 'Deleted',
                },
              ]}
            />
          </>
        }
      />
      {club.status === 'draft' ? (
        <Stack gap="tight">
          <Text>Only staff see this club. Publish it to show it on your site, so people can join.</Text>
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
    <ClubForm fields={{ op: 'updateProduct', productId: club.id }} submit="Save details">
      <ProductFields product={club} imageSrc={imageSrc} />
    </ClubForm>
  );
}
