// Member data rights (G25, G46): JSON export of this space's data, leave the organization, delete the login.
// An admin can do neither: the space needs one.
import { ActionForm, type FormAction } from '@/components/ActionForm/ActionForm';
import { ButtonLink } from '@/components/ui/links';
import { Heading, Stack, Text } from '@/components/ui/mds';
import { ADMIN_CANNOT_LEAVE } from '../api/memberData';

type Props = {
  exportHref: string;
  spaceName: string;
  organizationName: string;
  leaveAction: FormAction;
  deleteAction: FormAction;
  canLeave: boolean;
};

const GONE = 'Your profile, posts, messages and progress are removed for good. Purchases stay on record without your name.';

export function YourData({ exportHref, spaceName, organizationName, leaveAction, deleteAction, canLeave }: Props) {
  return (
    <Stack gap="loose">
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          Your data
        </Heading>
        <Text variant="note">Download everything you added to {spaceName}.</Text>
        <div>
          <ButtonLink href={exportHref} variant="secondary" size="sm" download>
            Download my data
          </ButtonLink>
        </div>
      </Stack>
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          Leave
        </Heading>
        {canLeave ? (
          <>
            <Text variant="note">Leave {organizationName}: removes everything you have here. Your login stays, so you can join again.</Text>
            <ActionForm
              action={leaveAction}
              fields={{}}
              submit={`Leave ${organizationName}`}
              variant="secondary"
              confirm={{ title: `Leave ${organizationName}?`, description: GONE }}
            />
            <Text variant="note">Delete your login: also removes everything you have on any other site where you use it.</Text>
            <ActionForm
              action={deleteAction}
              fields={{}}
              submit="Delete my login"
              variant="danger"
              confirm={{ title: 'Delete your login everywhere?', description: `${GONE} This counts for every site where you use this login.` }}
            />
          </>
        ) : (
          <Text variant="note">{ADMIN_CANNOT_LEAVE}</Text>
        )}
      </Stack>
    </Stack>
  );
}
