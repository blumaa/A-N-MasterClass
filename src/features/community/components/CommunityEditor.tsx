// Studio > one community: settings, channels, access groups + messaging, staff ticks (G15).
import { ROLE_LABELS } from '@/lib/labels';
import { ProductFields, type ImageSrc } from '@/components/ProductFields/ProductFields';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { ButtonLink } from '@/components/ui/links';
import { Badge, Heading, Stack, Text } from '@/components/ui/mds';
import type { StaffTick, StudioCommunity } from '../api/studio';
import { studioCommunitiesHref, studioEventsHref, studioReportsHref } from '../paths';
import { ChannelEditor } from './ChannelEditor';
import { CommunityForm } from './CommunityForm';
import { GroupEditor } from './GroupEditor';
import { PeoplePicker } from './PeoplePicker';
import { PointsEditor } from './PointsEditor';
import styles from './community.module.css';

function StaffRow({ communityId, tick }: { communityId: string; tick: StaffTick }) {
  return (
    <li className={styles.channelRow}>
      <Text>{tick.name}</Text>
      <Badge tone="neutral">{ROLE_LABELS[tick.role]}</Badge>
      <CommunityForm
        inline
        variant={tick.ticked ? 'secondary' : 'primary'}
        submit={tick.ticked ? 'Remove access' : 'Give access'}
        fields={{ op: 'setStaff', communityId, profileId: tick.profileId, on: String(!tick.ticked) }}
      />
    </li>
  );
}

const APPROVAL = { list: 'Posts need approval', empty: 'No members need approval.', field: 'Pick member', add: 'Require approval' };

export function CommunityEditor({ view, imageSrc }: { view: StudioCommunity; imageSrc: ImageSrc }) {
  const { community, channels, groups, members, channelMembers, channelModerators, staff, canManageStaff, canModerate } = view;
  const communityId = community.id;
  return (
    <Stack gap="loose">
      <PageHeader
        title={community.title}
        crumbs={[{ label: 'Community groups', href: studioCommunitiesHref }]}
        badges={view.canPublish ? <PublishStatusBadge status={community.status} /> : null}
        actions={
          <>
            <ButtonLink href={studioEventsHref(communityId)} variant="secondary" size="sm">
              Challenges and meetups
            </ButtonLink>
            {canModerate ? (
              <ButtonLink href={studioReportsHref(communityId)} variant="secondary" size="sm">
                Reports
              </ButtonLink>
            ) : null}
            <DialogButton label="Edit details" title={`Edit ${community.title}`} variant="secondary">
              <CommunityForm fields={{ op: 'updateCommunity', communityId }} submit="Save community">
                <ProductFields product={community} imageSrc={imageSrc} withStatus={view.canPublish} />
              </CommunityForm>
            </DialogButton>
          </>
        }
      />

      <ChannelEditor
        communityId={communityId}
        channels={channels}
        groups={groups}
        members={members}
        channelMembers={channelMembers}
        channelModerators={canModerate ? channelModerators : null}
      />
      {canModerate ? (
        <Stack gap="base">
          <Heading level={2} variant="subtitle">
            Post approval
          </Heading>
          <Text tone="muted">Posts by these members wait in the review feed until a moderator approves them.</Text>
          <PeoplePicker text={APPROVAL} base={{ op: 'setPostApproval', communityId }} candidates={members} picked={view.approvalMembers} />
        </Stack>
      ) : null}
      <GroupEditor communityId={communityId} groups={groups} settings={view.settings} />
      <PointsEditor communityId={communityId} settings={view.settings} />
      {canManageStaff ? (
        <Stack gap="base">
          <Heading level={2} variant="subtitle">
            Staff access
          </Heading>
          <Text tone="muted">Admins reach every community. Assistants and support only where given access.</Text>
          {staff.length === 0 ? (
            <Text tone="muted">No assistants or support staff yet.</Text>
          ) : (
            <ul aria-label="Staff" className={styles.rows}>
              {staff.map((t) => (
                <StaffRow key={t.profileId} communityId={communityId} tick={t} />
              ))}
            </ul>
          )}
        </Stack>
      ) : null}
    </Stack>
  );
}
