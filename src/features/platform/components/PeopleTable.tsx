'use client';
// Platform > People (G1): everyone with a platform role, how far they got signing in, spaces owned.
// Row menu: copy a fresh sign-in link, open the person, remove from the platform. Nobody removes
// themselves (one super admin always stays).
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppLink } from '@/components/ui/links';
import { Badge, Button, ConfirmDialog, DataTable, Icon, Inline, Menu, MenuItem, useToast, VisuallyHidden } from '@/components/ui/mds';
import { platformPersonHref } from '@/lib/platformPaths';
import { platformAction } from '../actions';
import { accountStatusLabel } from '../accountStatus';
import type { PlatformPersonRow } from '../api/people';
import { PLATFORM_ROLE_LABELS } from '../platformRoles';
import { AccountStatusBadge } from './AccountStatusBadge';
import { formOf } from '@/lib/forms/formOf';
import { useSignInLink } from './SignInLink';

/** Runs a remove from a confirm dialog: a returned message is a failure the dialog shows. */
export async function removeFromPlatform(email: string): Promise<void> {
  const failed = await platformAction(null, formOf({ op: 'setRole', email, role: '' }));
  if (failed) throw new Error(failed.message);
}

function RowActions({ person, isYou }: { person: PlatformPersonRow; isYou: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const { email, id } = person.profile;
  const link = useSignInLink(email);
  const [removing, setRemoving] = useState(false);
  return (
    <>
      <Menu
        label={`Actions for ${email}`}
        trigger={
          <Button variant="ghost" size="sm" iconOnly aria-label={`Actions for ${email}`} loading={link.pending}>
            <Icon name="more" />
          </Button>
        }
      >
        <MenuItem onSelect={() => router.push(platformPersonHref(id))}>View details</MenuItem>
        {isYou ? null : <MenuItem onSelect={() => link.request({ op: 'personLink', profileId: id })}>Copy sign-in link</MenuItem>}
        {isYou ? null : (
          <MenuItem tone="danger" onSelect={() => setRemoving(true)}>
            Remove from platform
          </MenuItem>
        )}
      </Menu>
      {link.dialog}
      <ConfirmDialog
        open={removing}
        onClose={() => setRemoving(false)}
        onConfirm={async () => {
          await removeFromPlatform(email);
          toast({ title: 'Removed', tone: 'success' });
        }}
        title={`Remove ${email} from the platform?`}
        description="They lose platform access. Their account and the spaces they own stay."
        confirmLabel="Remove"
        cancelLabel="Cancel"
        tone="danger"
      />
    </>
  );
}

export function PeopleTable({ people, viewerId }: { people: PlatformPersonRow[]; viewerId: string }) {
  return (
    <DataTable<PlatformPersonRow>
      label="People"
      rows={people}
      rowKey={(p) => p.profile.id}
      empty="Nobody yet."
      columns={[
        {
          key: 'email',
          header: 'Email',
          cell: (p) => (
            <Inline gap="tight">
              <AppLink href={platformPersonHref(p.profile.id)}>{p.profile.email}</AppLink>
              {p.profile.id === viewerId ? <Badge>You</Badge> : null}
            </Inline>
          ),
          sortValue: (p) => p.profile.email,
        },
        { key: 'role', header: 'Role', cell: (p) => PLATFORM_ROLE_LABELS[p.role], sortValue: (p) => p.role },
        { key: 'status', header: 'Sign-in', cell: (p) => <AccountStatusBadge status={p.status} />, sortValue: (p) => accountStatusLabel(p.status) },
        { key: 'spaces', header: 'Spaces owned', cell: (p) => p.spaces.length, sortValue: (p) => p.spaces.length },
        { key: 'actions', header: <VisuallyHidden>Actions</VisuallyHidden>, cell: (p) => <RowActions person={p} isYou={p.profile.id === viewerId} /> },
      ]}
    />
  );
}
