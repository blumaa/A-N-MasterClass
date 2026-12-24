// Studio > Clubs (G32): list + create (same shape as Studio > Coaching > Products), and one club:
// details, meetings and channel (children: community feature, composed by the page), members, delete.
import type { ReactNode } from 'react';
import { ProductFields, type ImageSrc } from '@/components/ProductFields/ProductFields';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { BackLink, LinkRow } from '@/components/ui/links';
import { EmptyState, Field, Heading, Input, ListGroup, ListItem, Stack } from '@/components/ui/mds';
import type { ClubPerson, ClubSummary, StudioClub } from '../api/studio';
import { studioClubHref, studioClubsHref } from '../paths';
import { ClubForm } from './forms';

const memberLabel = (n: number): string => (n === 1 ? '1 member' : `${n} members`);

export function ClubList({ clubs }: { clubs: ClubSummary[] }) {
  return (
    <Stack gap="loose">
      {clubs.length === 0 ? (
        <EmptyState title="No clubs yet" description="Create your first club below." />
      ) : (
        <ListGroup aria-label="Clubs">
          {clubs.map(({ club, memberCount }) => (
            <LinkRow
              key={club.id}
              href={studioClubHref(club.id)}
              title={club.title}
              description={memberLabel(memberCount)}
              trailing={<PublishStatusBadge status={club.status} />}
            />
          ))}
        </ListGroup>
      )}
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          New club
        </Heading>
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

function Members({ clubId, members, locale }: { clubId: string; members: ClubPerson[]; locale: string }) {
  if (members.length === 0) return <EmptyState title="Nobody joined yet" description="People join a published club for free." />;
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
              confirm={{ title: `Remove ${m.name}?`, description: 'They can join again.' }}
              fields={{ op: 'removeMember', productId: clubId, profileId: m.profileId }}
            />
          }
        />
      ))}
    </ListGroup>
  );
}

type EditorProps = StudioClub & { imageSrc: ImageSrc; locale: string; children: ReactNode };

export function ClubEditor({ club, members, imageSrc, locale, children }: EditorProps) {
  return (
    <Stack gap="loose">
      <Stack gap="tight">
        <BackLink href={studioClubsHref}>Clubs</BackLink>
        <Heading level={1} variant="title">
          {club.title}
        </Heading>
      </Stack>
      <ClubForm fields={{ op: 'updateProduct', productId: club.id }} submit="Save details">
        <ProductFields product={club} imageSrc={imageSrc} />
      </ClubForm>
      {children}
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          Members
        </Heading>
        <Members clubId={club.id} members={members} locale={locale} />
      </Stack>
      <ClubForm
        inline
        variant="danger"
        submit="Delete club"
        done="Deleted"
        confirm={{ title: `Delete "${club.title}"?`, description: 'Its members, meetings and Discover channel with all posts are deleted too.' }}
        fields={{ op: 'deleteClub', productId: club.id }}
      />
    </Stack>
  );
}
